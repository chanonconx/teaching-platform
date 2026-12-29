import { ConflictException, NotFoundException } from '@nestjs/common';
import { Role } from '@prisma/client';
import { UsersService } from './users.service';

describe('UsersService (Admin teacher management)', () => {
  const makePrisma = () => ({
    user: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
    },
    refreshToken: {
      deleteMany: jest.fn(),
    },
  });

  it('creates a teacher account with normalized email', async () => {
    const prisma = makePrisma();
    prisma.user.findUnique.mockResolvedValue(null);
    prisma.user.create.mockResolvedValue({
      id: 't1',
      email: 'teacher1@test.com',
      firstName: 'สมศรี',
      lastName: 'มีสุข',
      role: Role.TEACHER,
      isActive: true,
      createdAt: new Date(),
      _count: { ownedClasses: 0 },
    });
    const service = new UsersService(prisma as any);

    const res = await service.createTeacher({
      email: 'Teacher1@Test.com',
      password: 'password123',
      firstName: 'สมศรี',
      lastName: 'มีสุข',
    });

    expect(res.email).toBe('teacher1@test.com');
    expect(res.role).toBe(Role.TEACHER);
    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ email: 'teacher1@test.com', role: Role.TEACHER, isActive: true }),
      }),
    );
  });

  it('throws ConflictException when creating teacher with duplicate email', async () => {
    const prisma = makePrisma();
    prisma.user.findUnique.mockResolvedValue({ id: 'existing' });
    const service = new UsersService(prisma as any);

    await expect(
      service.createTeacher({
        email: 'dup@test.com',
        password: 'password123',
        firstName: 'A',
        lastName: 'B',
      }),
    ).rejects.toThrow(ConflictException);
  });

  it('suspends a teacher and revokes refresh tokens', async () => {
    const prisma = makePrisma();
    prisma.user.findFirst.mockResolvedValue({ id: 't1', role: Role.TEACHER });
    prisma.user.update.mockResolvedValue({ id: 't1', isActive: false, role: Role.TEACHER });
    const service = new UsersService(prisma as any);

    const updated = await service.setTeacherStatus('t1', false);
    expect(updated.isActive).toBe(false);
    expect(prisma.refreshToken.deleteMany).toHaveBeenCalledWith({ where: { userId: 't1' } });
  });

  it('throws NotFoundException when teacher does not exist on status update', async () => {
    const prisma = makePrisma();
    prisma.user.findFirst.mockResolvedValue(null);
    const service = new UsersService(prisma as any);

    await expect(service.setTeacherStatus('missing', false)).rejects.toThrow(NotFoundException);
  });
});

