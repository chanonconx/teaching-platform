import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Role } from '@prisma/client';
import { JwtUser } from '../common/decorators/current-user.decorator';
import { PrismaService } from '../prisma/prisma.service';
import { StorageService } from '../storage/storage.service';

export const ALLOWED_MIME_PREFIXES = ['image/', 'video/', 'text/', 'audio/'];
export const ALLOWED_MIME = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.ms-powerpoint',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/vnd.ms-excel',
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/zip',
  'application/x-zip-compressed',
  'application/x-rar-compressed',
  'application/json',
  'application/octet-stream',
  'application/javascript',
  'application/x-python-code',
]);

export function isAllowedMime(mime: string): boolean {
  return ALLOWED_MIME.has(mime) || ALLOWED_MIME_PREFIXES.some((p) => mime.startsWith(p));
}

@Injectable()
export class FilesService {
  constructor(
    private prisma: PrismaService,
    private storage: StorageService,
  ) {}

  async upload(user: JwtUser, file: Express.Multer.File, prefix = 'uploads') {
    if (!file) throw new BadRequestException('ไม่มีไฟล์');
    const mime = file.mimetype || 'application/octet-stream';
    if (!isAllowedMime(mime)) throw new BadRequestException(`ไม่รองรับไฟล์ประเภท ${mime}`);
    const key = this.storage.buildKey(`${prefix}/${user.id}`, file.originalname);
    await this.storage.upload(key, file.buffer, mime);
    return this.prisma.storedFile.create({
      data: {
        key,
        originalName: file.originalname,
        mimeType: mime,
        size: file.size,
        uploadedById: user.id,
      },
    });
  }

  async getMany(ids: string[]) {
    if (ids.length === 0) return [];
    return this.prisma.storedFile.findMany({
      where: { id: { in: ids } },
      select: { id: true, originalName: true, mimeType: true, size: true, createdAt: true },
    });
  }

  /**
   * สิทธิ์: ผู้อัปโหลดเอง, อาจารย์ (ทุกไฟล์ในระบบที่เกี่ยวกับชั้นเรียนของตน — ตรวจแบบง่าย: role TEACHER),
   * หรือ นิสิตที่เป็นสมาชิกชั้นเรียนที่ไฟล์ถูกใช้เป็น attachment/video
   */
  async presignedUrl(user: JwtUser, fileId: string) {
    const f = await this.prisma.storedFile.findUnique({ where: { id: fileId } });
    if (!f) throw new NotFoundException('ไม่พบไฟล์');
    if (f.uploadedById !== user.id && user.role !== Role.TEACHER) {
      const ok = await this.studentCanAccess(user.id, fileId);
      if (!ok) throw new ForbiddenException('ไม่มีสิทธิ์เข้าถึงไฟล์นี้');
    }
    const url = await this.storage.presignedGetUrl(f.key, f.originalName);
    return {
      url,
      file: { id: f.id, originalName: f.originalName, mimeType: f.mimeType, size: f.size },
    };
  }

  private async studentCanAccess(userId: string, fileId: string): Promise<boolean> {
    const memberClassIds = (
      await this.prisma.classMember.findMany({
        where: { userId, status: 'ACTIVE' },
        select: { classId: true },
      })
    ).map((m) => m.classId);
    if (memberClassIds.length === 0) return false;
    const [asg, vid] = await Promise.all([
      this.prisma.assignment.count({
        where: { classId: { in: memberClassIds }, attachmentIds: { has: fileId } },
      }),
      this.prisma.video.count({ where: { classId: { in: memberClassIds }, fileId } }),
    ]);
    return asg > 0 || vid > 0;
  }
}
