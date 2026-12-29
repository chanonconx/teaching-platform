import { ConflictException, ForbiddenException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  const makePrisma = () => ({
    user: {
      findUnique: jest.fn(),
      create: jest.fn(),
    },
    refreshToken: {
      create: jest.fn(),
      deleteMany: jest.fn(),
      findFirst: jest.fn(),
      delete: jest.fn(),
    },
  });

  const makeService = (prisma: any) =>
    new AuthService(
      prisma,
      { signAsync: jest.fn().mockResolvedValue('access-jwt') } as unknown as JwtService,
      { get: jest.fn().mockReturnValue('7d') } as unknown as ConfigService,
    );

  it('rejects self-registration for TEACHER role', async () => {
    const prisma = makePrisma();
    const service = makeService(prisma);

    await expect(
      service.register({
        email: 't@test.com',
        password: 'password',
        firstName: 'สมชาย',
        lastName: 'ใจดี',
        role: Role.TEACHER,
      }),
    ).rejects.toThrow(ForbiddenException);
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it('allows self-registration for STUDENT role', async () => {
    const prisma = makePrisma();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 's1',
      email: 's@test.com',
      firstName: 'กานต์',
      lastName: 'ขยัน',
      studentId: '6500001',
      role: Role.STUDENT,
      isActive: true,
    });
    const service = makeService(prisma);

    const res = await service.register({
      email: 's@test.com',
      password: 'password',
      firstName: 'กานต์',
      lastName: 'ขยัน',
      role: Role.STUDENT,
      studentId: '6500001',
    });
    expect(res.user.role).toBe(Role.STUDENT);
    expect(prisma.user.create).toHaveBeenCalledTimes(1);
  });

  it('blocks login for suspended user', async () => {
    const prisma = makePrisma();
    const hash = await bcrypt.hash('password', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 't1',
      email: 't@test.com',
      passwordHash: hash,
      role: Role.TEACHER,
      isActive: false,
    });
    const service = makeService(prisma);

    await expect(service.login({ email: 't@test.com', password: 'password' })).rejects.toThrow(ForbiddenException);
  });
});

