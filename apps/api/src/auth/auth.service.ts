import { ConflictException, ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role, User } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { createHash, randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './dto/auth.dto';

export const BCRYPT_COST = 10;

function sha256(s: string) {
  return createHash('sha256').update(s).digest('hex');
}

function parseTtlToMs(ttl: string): number {
  const m = /^(\d+)([smhd])$/.exec(ttl.trim());
  if (!m) return 7 * 24 * 3600 * 1000;
  const n = Number(m[1]);
  const mult = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 }[m[2]]!;
  return n * mult;
}

export function publicUser(u: User) {
  return {
    id: u.id,
    email: u.email,
    firstName: u.firstName,
    lastName: u.lastName,
    studentId: u.studentId,
    role: u.role,
    isActive: u.isActive,
  };
}

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwt: JwtService,
    private cfg: ConfigService,
  ) {}

  async register(dto: RegisterDto) {
    const role = dto.role ?? Role.STUDENT;
    if (role !== Role.STUDENT) {
      throw new ForbiddenException('เฉพาะนิสิตเท่านั้นที่สามารถสมัครสมาชิกด้วยตนเองได้ กรุณาติดต่อผู้ดูแลระบบเพื่อสร้างบัญชีอาจารย์');
    }
    const exists = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (exists) throw new ConflictException('อีเมลนี้ถูกใช้แล้ว');
    if (dto.studentId) {
      const sid = await this.prisma.user.findUnique({ where: { studentId: dto.studentId } });
      if (sid) throw new ConflictException('รหัสนิสิตนี้ถูกใช้แล้ว');
    }
    const user = await this.prisma.user.create({
      data: {
        email: dto.email.toLowerCase(),
        passwordHash: await bcrypt.hash(dto.password, BCRYPT_COST),
        firstName: dto.firstName,
        lastName: dto.lastName,
        role: Role.STUDENT,
        studentId: dto.studentId || null,
      },
    });
    return this.issueTokens(user);
  }

  async login(dto: LoginDto) {
    const user = await this.prisma.user.findUnique({ where: { email: dto.email.toLowerCase() } });
    if (!user || !(await bcrypt.compare(dto.password, user.passwordHash))) {
      throw new UnauthorizedException('อีเมลหรือรหัสผ่านไม่ถูกต้อง');
    }
    if (!user.isActive) {
      throw new ForbiddenException('บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');
    }
    return this.issueTokens(user);
  }

  async refresh(refreshToken: string) {
    const hash = sha256(refreshToken);
    const stored = await this.prisma.refreshToken.findFirst({
      where: { tokenHash: hash },
      include: { user: true },
    });
    if (!stored || stored.expiresAt < new Date())
      throw new UnauthorizedException('refresh token ไม่ถูกต้อง');
    if (!stored.user.isActive) {
      throw new ForbiddenException('บัญชีของคุณถูกระงับการใช้งาน กรุณาติดต่อผู้ดูแลระบบ');
    }
    await this.prisma.refreshToken.delete({ where: { id: stored.id } });
    return this.issueTokens(stored.user);
  }

  async logout(refreshToken?: string) {
    if (!refreshToken) return { ok: true };
    await this.prisma.refreshToken.deleteMany({ where: { tokenHash: sha256(refreshToken) } });
    return { ok: true };
  }

  async me(userId: string) {
    const user = await this.prisma.user.findUniqueOrThrow({ where: { id: userId } });
    return publicUser(user);
  }

  private async issueTokens(user: User) {
    const accessToken = await this.jwt.signAsync({
      sub: user.id,
      email: user.email,
      role: user.role,
    });
    const refreshToken = randomBytes(48).toString('base64url');
    const ttlMs = parseTtlToMs(this.cfg.get<string>('JWT_REFRESH_TTL') ?? '7d');
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        tokenHash: sha256(refreshToken),
        expiresAt: new Date(Date.now() + ttlMs),
      },
    });
    // ล้าง token หมดอายุของผู้ใช้นี้
    await this.prisma.refreshToken.deleteMany({
      where: { userId: user.id, expiresAt: { lt: new Date() } },
    });
    return { accessToken, refreshToken, user: publicUser(user) };
  }
}
