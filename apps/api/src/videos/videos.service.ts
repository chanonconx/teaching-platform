import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { MemberStatus, Role, VideoResumePolicy } from '@prisma/client';
import { ClassesService } from '../classes/classes.service';
import { JwtUser } from '../common/decorators/current-user.decorator';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';
import { CreateVideoDto, ProgressDto, UpdateVideoDto } from './dto/videos.dto';
import { computeProgress } from './progress.util';

const studentSelect = { id: true, firstName: true, lastName: true, studentId: true, email: true };

@Injectable()
export class VideosService {
  constructor(
    private prisma: PrismaService,
    private classes: ClassesService,
    private storage: StorageService,
    private notifications: NotificationsService,
  ) {}

  private async getVideoOrThrow(id: string) {
    const v = await this.prisma.video.findUnique({ where: { id } });
    if (!v) throw new NotFoundException('ไม่พบคลิป');
    return v;
  }

  private async assertVideoFile(fileId: string, userId: string) {
    const f = await this.prisma.storedFile.findUnique({ where: { id: fileId } });
    if (!f) throw new BadRequestException('ไม่พบไฟล์');
    if (f.uploadedById !== userId) throw new ForbiddenException('ไฟล์นี้ไม่ใช่ของคุณ');
    if (!f.mimeType.startsWith('video/')) throw new BadRequestException('ไฟล์ต้องเป็นวิดีโอ');
    return f;
  }

  // ---------- CRUD ----------
  async create(classId: string, user: JwtUser, dto: CreateVideoDto) {
    const c = await this.classes.assertOwner(classId, user);
    if (!dto.fileId && !dto.youtubeUrl) {
      throw new BadRequestException('กรุณาระบุไฟล์วิดีโอหรือลิงก์ YouTube');
    }
    if (dto.fileId) {
      await this.assertVideoFile(dto.fileId, user.id);
    }
    const count = await this.prisma.video.count({ where: { classId } });
    const v = await this.prisma.video.create({
      data: {
        classId,
        title: dto.title,
        description: dto.description ?? '',
        fileId: dto.fileId ?? null,
        youtubeUrl: dto.youtubeUrl ?? null,
        durationSec: dto.durationSec ?? null,
        forceComplete: dto.forceComplete ?? false,
        resumePolicy: dto.resumePolicy ?? VideoResumePolicy.RESUME,
        order: dto.order ?? count,
      },
    });
    const ids = await this.classes.activeStudentIds(classId);
    await this.notifications.notifyMany(
      ids,
      'NEW_VIDEO',
      'คลิปการสอนใหม่',
      `${c.name}: ${v.title}`,
      { classId, videoId: v.id },
    );
    return v;
  }

  async list(classId: string, user: JwtUser) {
    const { isOwner } = await this.classes.assertMember(classId, user);
    if (isOwner) {
      const rows = await this.prisma.video.findMany({
        where: { classId },
        orderBy: { order: 'asc' },
        include: { progress: { select: { completed: true, watchedPct: true } } },
      });
      return rows.map(({ progress, ...v }) => ({
        ...v,
        stats: {
          viewers: progress.length,
          completed: progress.filter((p) => p.completed).length,
          avgPct: progress.length
            ? Math.round((progress.reduce((s, p) => s + p.watchedPct, 0) / progress.length) * 10) /
              10
            : 0,
        },
      }));
    }
    const rows = await this.prisma.video.findMany({
      where: { classId },
      orderBy: { order: 'asc' },
      include: { progress: { where: { studentId: user.id } } },
    });
    return rows.map(({ progress, ...v }) => ({ ...v, myProgress: progress[0] ?? null }));
  }

  async update(id: string, user: JwtUser, dto: UpdateVideoDto) {
    const v = await this.getVideoOrThrow(id);
    await this.classes.assertOwner(v.classId, user);
    if (dto.fileId && dto.fileId !== v.fileId) await this.assertVideoFile(dto.fileId, user.id);
    return this.prisma.video.update({ where: { id }, data: dto });
  }

  async remove(id: string, user: JwtUser) {
    const v = await this.getVideoOrThrow(id);
    await this.classes.assertOwner(v.classId, user);
    await this.prisma.video.delete({ where: { id } });
    return { ok: true };
  }

  // ---------- playback ----------
  async streamUrl(id: string, user: JwtUser) {
    const v = await this.getVideoOrThrow(id);
    await this.classes.assertMember(v.classId, user);
    let url: string;
    let mimeType = 'video/mp4';
    let sourceType: 'YOUTUBE' | 'FILE' = 'FILE';

    if (v.youtubeUrl) {
      url = v.youtubeUrl;
      mimeType = 'video/youtube';
      sourceType = 'YOUTUBE';
    } else if (v.fileId) {
      const f = await this.prisma.storedFile.findUnique({ where: { id: v.fileId } });
      if (!f) throw new NotFoundException('ไม่พบไฟล์วิดีโอ');
      url = `/api/videos/${v.id}/stream`;
      mimeType = f.mimeType === 'video/quicktime' ? 'video/mp4' : f.mimeType;
      sourceType = 'FILE';
    } else {
      throw new NotFoundException('ไม่พบแหล่งที่มาของวิดีโอ');
    }

    const progress =
      user.role === Role.STUDENT
        ? await this.prisma.videoProgress.findUnique({
            where: { videoId_studentId: { videoId: id, studentId: user.id } },
          })
        : null;
    return { url, mimeType, sourceType, youtubeUrl: v.youtubeUrl, video: v, progress };
  }

  async streamMedia(id: string, user: JwtUser, req: any, res: any) {
    const v = await this.getVideoOrThrow(id);
    await this.classes.assertMember(v.classId, user);
    if (!v.fileId) {
      throw new NotFoundException('วิดีโอนี้ไม่มีไฟล์ให้สตรีม');
    }
    const f = await this.prisma.storedFile.findUnique({ where: { id: v.fileId } });
    if (!f) throw new NotFoundException('ไม่พบไฟล์วิดีโอ');

    const range = req.headers.range as string | undefined;
    const s3Obj = await this.storage.getObjectStream(f.key, range);

    const mime = f.mimeType === 'video/quicktime' ? 'video/mp4' : (f.mimeType || 'video/mp4');
    const headers: Record<string, any> = {
      'Content-Type': mime,
      'Accept-Ranges': 'bytes',
      'Cross-Origin-Resource-Policy': 'cross-origin',
    };
    if (s3Obj.ContentLength != null) {
      headers['Content-Length'] = s3Obj.ContentLength;
    }
    if (s3Obj.ContentRange) {
      headers['Content-Range'] = s3Obj.ContentRange;
      res.writeHead(206, headers);
    } else {
      res.writeHead(200, headers);
    }

    if (s3Obj.Body && typeof (s3Obj.Body as any).pipe === 'function') {
      (s3Obj.Body as any).pipe(res);
    } else {
      res.end();
    }
  }

  async myProgress(id: string, user: JwtUser) {
    const v = await this.getVideoOrThrow(id);
    await this.classes.assertMember(v.classId, user);
    return this.prisma.videoProgress.findUnique({
      where: { videoId_studentId: { videoId: id, studentId: user.id } },
    });
  }

  async saveProgress(id: string, user: JwtUser, dto: ProgressDto) {
    if (user.role !== Role.STUDENT) throw new ForbiddenException('เฉพาะนิสิต');
    const v = await this.getVideoOrThrow(id);
    await this.classes.assertMember(v.classId, user);
    const duration = dto.duration > 0 ? dto.duration : (v.durationSec ?? 0);
    if (!v.durationSec && dto.duration > 0) {
      await this.prisma.video.update({ where: { id }, data: { durationSec: dto.duration } });
    }
    const prev = await this.prisma.videoProgress.findUnique({
      where: { videoId_studentId: { videoId: id, studentId: user.id } },
    });
    const { next, rejected } = computeProgress(prev, dto.position, duration, v.forceComplete);
    if (rejected) throw new BadRequestException('ไม่สามารถกรอข้ามส่วนที่ยังไม่ได้ดู');
    const saved = await this.prisma.videoProgress.upsert({
      where: { videoId_studentId: { videoId: id, studentId: user.id } },
      create: {
        videoId: id,
        studentId: user.id,
        ...next,
        completedAt: next.completed ? new Date() : null,
      },
      update: {
        ...next,
        ...(next.completed && !prev?.completed ? { completedAt: new Date() } : {}),
      },
    });
    return saved;
  }

  /** เรียกตอนออกจากหน้า: ถ้า policy = RESTART_ON_EXIT และยังดูไม่จบ → รีเซ็ต */
  async onExit(id: string, user: JwtUser) {
    if (user.role !== Role.STUDENT) throw new ForbiddenException('เฉพาะนิสิต');
    const v = await this.getVideoOrThrow(id);
    const prev = await this.prisma.videoProgress.findUnique({
      where: { videoId_studentId: { videoId: id, studentId: user.id } },
    });
    if (!prev) return null;
    if (v.resumePolicy === VideoResumePolicy.RESTART_ON_EXIT && !prev.completed) {
      return this.prisma.videoProgress.update({
        where: { id: prev.id },
        data: { lastPosition: 0, maxPosition: 0, watchedPct: 0 },
      });
    }
    return prev;
  }

  async allProgress(id: string, user: JwtUser) {
    const v = await this.getVideoOrThrow(id);
    await this.classes.assertOwner(v.classId, user);
    const [members, progress] = await Promise.all([
      this.prisma.classMember.findMany({
        where: { classId: v.classId, status: MemberStatus.ACTIVE },
        include: { user: { select: studentSelect } },
        orderBy: { user: { studentId: 'asc' } },
      }),
      this.prisma.videoProgress.findMany({ where: { videoId: id } }),
    ]);
    const byStudent = new Map(progress.map((p) => [p.studentId, p]));
    return {
      video: v,
      rows: members.map((m) => ({ student: m.user, progress: byStudent.get(m.userId) ?? null })),
    };
  }
}
