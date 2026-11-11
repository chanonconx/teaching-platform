import { Injectable, NotFoundException } from '@nestjs/common';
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
}
