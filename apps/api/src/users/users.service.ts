import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { BCRYPT_COST } from '../auth/auth.service';
import { PrismaService } from '../prisma/prisma.service';

export interface ImportedStudent {
  studentId?: string;
  email?: string;
  firstName?: string;
  lastName?: string;
}

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const u = await this.prisma.user.findUnique({ where: { id } });
    if (!u) throw new NotFoundException('ไม่พบผู้ใช้');
    return u;
  }

  /**
   * หา user นิสิตจาก studentId หรือ email ถ้าไม่มีให้สร้างใหม่
   * password เริ่มต้น = studentId (ถ้าไม่มี studentId ใช้ส่วนหน้าของ email)
   */
  async findOrCreateStudent(row: ImportedStudent): Promise<{ user: any; created: boolean }> {
    const studentId = row.studentId?.trim() || undefined;
    const email = row.email?.trim().toLowerCase() || undefined;
    if (!studentId && !email) throw new Error('ต้องมีรหัสนิสิตหรืออีเมล');

    const existing = await this.prisma.user.findFirst({
      where: { OR: [...(studentId ? [{ studentId }] : []), ...(email ? [{ email }] : [])] },
    });
    if (existing) return { user: existing, created: false };

    const finalEmail = email ?? `${studentId}@student.local`;
    const defaultPassword = studentId ?? finalEmail.split('@')[0];
    const user = await this.prisma.user.create({
      data: {
        email: finalEmail,
        studentId: studentId ?? null,
        firstName: row.firstName?.trim() || (studentId ?? 'นิสิต'),
        lastName: row.lastName?.trim() || '',
        role: Role.STUDENT,
        passwordHash: await bcrypt.hash(defaultPassword, BCRYPT_COST),
      },
    });
    return { user, created: true };
  }

  async updateProfile(id: string, data: { firstName?: string; lastName?: string }) {
    return this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        studentId: true,
        role: true,
      },
    });
  }

  async changePassword(id: string, oldPassword: string, newPassword: string) {
    const u = await this.findById(id);
    if (!(await bcrypt.compare(oldPassword, u.passwordHash))) {
      throw new NotFoundException('รหัสผ่านเดิมไม่ถูกต้อง');
    }
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await bcrypt.hash(newPassword, BCRYPT_COST) },
    });
    return { ok: true };
  }

  async listTeachers() {
    return this.prisma.user.findMany({
      where: { role: Role.TEACHER },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { ownedClasses: true } },
      },
    });
  }

  async createTeacher(dto: { email: string; password: string; firstName: string; lastName: string }) {
    const email = dto.email.trim().toLowerCase();
    const exists = await this.prisma.user.findUnique({ where: { email } });
    if (exists) throw new ConflictException('อีเมลนี้ถูกใช้แล้ว');
    return this.prisma.user.create({
      data: {
        email,
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_COST),
        firstName: dto.firstName.trim(),
        lastName: dto.lastName.trim(),
        role: Role.TEACHER,
        isActive: true,
      },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { ownedClasses: true } },
      },
    });
  }

  async setTeacherStatus(id: string, isActive: boolean) {
    const teacher = await this.prisma.user.findFirst({
      where: { id, role: Role.TEACHER },
    });
    if (!teacher) throw new NotFoundException('ไม่พบบัญชีอาจารย์');
    const updated = await this.prisma.user.update({
      where: { id },
      data: { isActive },
      select: {
        id: true,
        email: true,
        firstName: true,
        lastName: true,
        role: true,
        isActive: true,
        createdAt: true,
        _count: { select: { ownedClasses: true } },
      },
    });
    if (!isActive) {
      await this.prisma.refreshToken.deleteMany({ where: { userId: id } });
    }
    return updated;
  }

  async resetTeacherPassword(id: string, newPassword: string) {
    const teacher = await this.prisma.user.findFirst({
      where: { id, role: Role.TEACHER },
    });
    if (!teacher) throw new NotFoundException('ไม่พบบัญชีอาจารย์');
    await this.prisma.user.update({
      where: { id },
      data: { passwordHash: await bcrypt.hash(newPassword, BCRYPT_COST) },
    });
    return { ok: true };
  }
}
