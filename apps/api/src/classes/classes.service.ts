import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { MemberStatus, Role } from '@prisma/client';
import * as ExcelJS from 'exceljs';
import * as Papa from 'papaparse';
import * as QRCode from 'qrcode';
import { JwtUser } from '../common/decorators/current-user.decorator';
import { generateJoinCode, normalizeJoinCode } from '../common/utils/join-code';
import { NotificationsService } from '../notifications/notifications.service';
import { PrismaService } from '../prisma/prisma.service';
import { RealtimeGateway } from '../realtime/realtime.gateway';
import { ImportedStudent, UsersService } from '../users/users.service';
import { AddMemberDto, CreateClassDto, JoinClassDto, UpdateClassDto } from './dto/classes.dto';

const memberSelect = {
  id: true,
  status: true,
  joinedAt: true,
  user: { select: { id: true, email: true, firstName: true, lastName: true, studentId: true } },
};

@Injectable()
export class ClassesService {
  constructor(
    private prisma: PrismaService,
    private users: UsersService,
    private notifications: NotificationsService,
    private rt: RealtimeGateway,
    private cfg: ConfigService,
  ) {}

  // ---------- access helpers (ใช้ร่วมกับ module อื่น) ----------
  async getClassOrThrow(classId: string) {
    const c = await this.prisma.class.findUnique({ where: { id: classId } });
    if (!c) throw new NotFoundException('ไม่พบชั้นเรียน');
    return c;
  }

  async assertOwner(classId: string, user: JwtUser) {
    const c = await this.getClassOrThrow(classId);
    if (c.ownerId !== user.id) throw new ForbiddenException('ต้องเป็นอาจารย์เจ้าของชั้นเรียน');
    return c;
  }

  /** owner หรือ สมาชิก ACTIVE */
  async assertMember(classId: string, user: JwtUser) {
    const c = await this.getClassOrThrow(classId);
    if (c.ownerId === user.id) return { class: c, isOwner: true };
    const m = await this.prisma.classMember.findUnique({
      where: { classId_userId: { classId, userId: user.id } },
    });
    if (!m || m.status !== MemberStatus.ACTIVE)
      throw new ForbiddenException('ไม่ได้เป็นสมาชิกชั้นเรียนนี้');
    return { class: c, isOwner: false };
  }

  async activeStudentIds(classId: string): Promise<string[]> {
    const ms = await this.prisma.classMember.findMany({
      where: { classId, status: MemberStatus.ACTIVE },
      select: { userId: true },
    });
    return ms.map((m) => m.userId);
  }

  // ---------- CRUD ----------
  private async uniqueJoinCode(): Promise<string> {
    for (let i = 0; i < 20; i++) {
      const code = generateJoinCode();
      const exists = await this.prisma.class.findUnique({ where: { joinCode: code } });
      if (!exists) return code;
    }
    throw new Error('cannot generate unique join code');
  }

  async create(owner: JwtUser, dto: CreateClassDto) {
    const c = await this.prisma.class.create({
      data: { ...dto, ownerId: owner.id, joinCode: await this.uniqueJoinCode() },
    });
    await this.rt.joinTeacherToClass(owner.id, c.id);
    return c;
  }

  async listForUser(user: JwtUser) {
    if (user.role === Role.TEACHER) {
      return this.prisma.class.findMany({
        where: { ownerId: user.id },
        orderBy: { createdAt: 'desc' },
        include: { _count: { select: { members: { where: { status: MemberStatus.ACTIVE } } } } },
      });
    }
    const ms = await this.prisma.classMember.findMany({
      where: { userId: user.id, status: { in: [MemberStatus.ACTIVE, MemberStatus.PENDING] } },
      include: {
        class: { include: { owner: { select: { firstName: true, lastName: true } } } },
      },
      orderBy: { joinedAt: 'desc' },
    });
    return ms.map((m) => ({ ...m.class, joinCode: undefined, memberStatus: m.status }));
  }

  async getOne(classId: string, user: JwtUser) {
    const { class: c, isOwner } = await this.assertMember(classId, user);
    const full = await this.prisma.class.findUniqueOrThrow({
      where: { id: c.id },
      include: {
        owner: { select: { id: true, firstName: true, lastName: true, email: true } },
        _count: {
          select: {
            members: { where: { status: MemberStatus.ACTIVE } },
            assignments: true,
            exams: true,
            videos: true,
          },
        },
      },
    });
    return isOwner ? full : { ...full, joinCode: undefined };
  }

  async update(classId: string, user: JwtUser, dto: UpdateClassDto) {
    await this.assertOwner(classId, user);
    return this.prisma.class.update({ where: { id: classId }, data: dto });
  }

  async remove(classId: string, user: JwtUser) {
    await this.assertOwner(classId, user);
    await this.prisma.class.delete({ where: { id: classId } });
    return { ok: true };
  }

  async resetCode(classId: string, user: JwtUser) {
    await this.assertOwner(classId, user);
    return this.prisma.class.update({
      where: { id: classId },
      data: { joinCode: await this.uniqueJoinCode() },
    });
  }

  async qr(classId: string, user: JwtUser) {
    const c = await this.assertOwner(classId, user);
    const joinUrl = `${this.cfg.get('WEB_URL')}/join/${c.id}`;
    const dataUrl = await QRCode.toDataURL(joinUrl, { width: 512, margin: 2 });
    return { joinUrl, dataUrl, joinCode: c.joinCode };
  }

  // ---------- members ----------
  async listMembers(classId: string, user: JwtUser) {
    await this.assertOwner(classId, user);
    return this.prisma.classMember.findMany({
      where: { classId, status: { not: MemberStatus.REMOVED } },
      select: memberSelect,
      orderBy: [{ status: 'asc' }, { user: { studentId: 'asc' } }],
    });
  }

  private async upsertMember(classId: string, userId: string, status: MemberStatus) {
    return this.prisma.classMember.upsert({
      where: { classId_userId: { classId, userId } },
      create: { classId, userId, status },
      update: { status, joinedAt: new Date() },
      select: memberSelect,
    });
  }

  async addMember(classId: string, user: JwtUser, dto: AddMemberDto) {
    await this.assertOwner(classId, user);
    const { user: student, created } = await this.users.findOrCreateStudent(dto);
    if (student.role !== Role.STUDENT) throw new BadRequestException('ผู้ใช้นี้ไม่ใช่นิสิต');
    const member = await this.upsertMember(classId, student.id, MemberStatus.ACTIVE);
    return { member, created };
  }

  async importMembers(classId: string, user: JwtUser, file: Express.Multer.File) {
    await this.assertOwner(classId, user);
    const rows = await this.parseImportFile(file);
    const result = { created: 0, added: 0, skipped: [] as { row: number; reason: string }[] };
    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row.studentId && !row.email) {
        result.skipped.push({ row: i + 2, reason: 'ไม่มีรหัสนิสิตและอีเมล' });
        continue;
      }
      try {
        const { user: student, created } = await this.users.findOrCreateStudent(row);
        if (student.role !== Role.STUDENT) {
          result.skipped.push({ row: i + 2, reason: 'ผู้ใช้นี้ไม่ใช่นิสิต' });
          continue;
        }
        await this.upsertMember(classId, student.id, MemberStatus.ACTIVE);
        if (created) result.created++;
        result.added++;
      } catch (e: any) {
        result.skipped.push({ row: i + 2, reason: e?.message ?? 'error' });
      }
    }
    return result;
  }

  private normalizeHeader(h: string): keyof ImportedStudent | null {
    const k = h
      .trim()
      .toLowerCase()
      .replace(/[\s_-]/g, '');
    if (['studentid', 'รหัสนิสิต', 'รหัสนักศึกษา', 'id'].includes(k)) return 'studentId';
    if (['email', 'อีเมล'].includes(k)) return 'email';
    if (['firstname', 'ชื่อ', 'name'].includes(k)) return 'firstName';
    if (['lastname', 'นามสกุล', 'surname'].includes(k)) return 'lastName';
    return null;
  }

  private async parseImportFile(file: Express.Multer.File): Promise<ImportedStudent[]> {
    const name = file.originalname.toLowerCase();
    let table: string[][] = [];
    if (name.endsWith('.xlsx') || name.endsWith('.xls')) {
      const wb = new ExcelJS.Workbook();
      await wb.xlsx.load(file.buffer as any);
      const ws = wb.worksheets[0];
      ws.eachRow((row) => {
        const vals = (row.values as any[])
          .slice(1)
          .map((v) => (v == null ? '' : String(v?.text ?? v)));
        table.push(vals);
      });
    } else {
      const parsed = Papa.parse<string[]>(file.buffer.toString('utf8').replace(/^\uFEFF/, ''), {
        skipEmptyLines: true,
      });
      table = parsed.data;
    }
    if (table.length < 2) throw new BadRequestException('ไฟล์ว่างหรือไม่มีหัวตาราง');
    const headers = table[0].map((h) => this.normalizeHeader(h));
    if (!headers.includes('studentId') && !headers.includes('email')) {
      throw new BadRequestException('ต้องมีคอลัมน์ studentId หรือ email');
    }
    return table.slice(1).map((cells) => {
      const r: ImportedStudent = {};
      headers.forEach((h, i) => {
        if (h) r[h] = (cells[i] ?? '').toString().trim();
      });
      return r;
    });
  }

  async removeMember(classId: string, user: JwtUser, userId: string) {
    await this.assertOwner(classId, user);
    await this.prisma.classMember.update({
      where: { classId_userId: { classId, userId } },
      data: { status: MemberStatus.REMOVED },
    });
    return { ok: true };
  }

  async approveMember(classId: string, user: JwtUser, userId: string) {
    const c = await this.assertOwner(classId, user);
    const m = await this.prisma.classMember.update({
      where: { classId_userId: { classId, userId } },
      data: { status: MemberStatus.ACTIVE },
      select: memberSelect,
    });
    await this.notifications.notify(
      userId,
      'JOIN_APPROVED',
      'อนุมัติเข้าชั้นเรียน',
      `คุณเข้าชั้นเรียน ${c.name} แล้ว`,
      {
        classId,
      },
    );
    return m;
  }

  // ---------- join ----------
  async joinInfo(classId: string) {
    const c = await this.prisma.class.findUnique({
      where: { id: classId },
      select: {
        id: true,
        name: true,
        courseCode: true,
        semester: true,
        academicYear: true,
        requireApproval: true,
        owner: { select: { firstName: true, lastName: true } },
      },
    });
    if (!c) throw new NotFoundException('ไม่พบชั้นเรียน');
    return c;
  }

  async join(user: JwtUser, dto: JoinClassDto) {
    if (user.role !== Role.STUDENT) throw new ForbiddenException('เฉพาะนิสิตเท่านั้น');
    const c = await this.getClassOrThrow(dto.classId);
    if (normalizeJoinCode(dto.code) !== c.joinCode)
      throw new BadRequestException('รหัสชั้นเรียนไม่ถูกต้อง');

    const existing = await this.prisma.classMember.findUnique({
      where: { classId_userId: { classId: c.id, userId: user.id } },
    });
    if (existing && existing.status !== MemberStatus.REMOVED) {
      return { status: existing.status, class: { id: c.id, name: c.name } };
    }
    const status = c.requireApproval ? MemberStatus.PENDING : MemberStatus.ACTIVE;
    await this.upsertMember(c.id, user.id, status);
    if (status === MemberStatus.PENDING) {
      const student = await this.users.findById(user.id);
      await this.notifications.notify(
        c.ownerId,
        'JOIN_REQUEST',
        'คำขอเข้าชั้นเรียน',
        `${student.firstName} ${student.lastName} ขอเข้าชั้นเรียน ${c.name}`,
        { classId: c.id, userId: user.id },
      );
    }
    return { status, class: { id: c.id, name: c.name } };
  }
}
