import { BadRequestException, ForbiddenException } from '@nestjs/common';
import { ClassesService } from './classes.service';
import { Role, MemberStatus } from '@prisma/client';

describe('ClassesService - join flow', () => {
  let service: ClassesService;
  let prismaMock: any;
  let notifMock: any;
  let usersMock: any;
  let rtMock: any;
  let cfgMock: any;

  beforeEach(() => {
    prismaMock = {
      class: {
        findUnique: jest.fn(),
      },
      classMember: {
        findUnique: jest.fn(),
        upsert: jest.fn(),
      },
    };
    notifMock = {
      notify: jest.fn().mockResolvedValue({}),
    };
    usersMock = {
      findById: jest.fn().mockResolvedValue({ id: 'u1', firstName: 'Somchai', lastName: 'Dee' }),
      findOrCreateStudent: jest.fn(),
    };
    rtMock = {
      joinTeacherToClass: jest.fn(),
    };
    cfgMock = {
      get: jest.fn(),
    };

    service = new ClassesService(prismaMock, usersMock, notifMock, rtMock, cfgMock);
  });

  const studentUser = {
    id: 'u1',
    email: 's1@test.com',
    role: Role.STUDENT,
  };

  it('rejects non-student users', async () => {
    await expect(
      service.join(
        { id: 't1', email: 't@test.com', role: Role.TEACHER },
        {
          classId: 'c1',
          code: 'ABCDEF',
        },
      ),
    ).rejects.toThrow(ForbiddenException);
  });

  it('rejects incorrect join code', async () => {
    prismaMock.class.findUnique.mockResolvedValue({
      id: 'c1',
      name: 'Intro to CS',
      joinCode: 'ABCDEF',
      requireApproval: false,
    });

    await expect(service.join(studentUser, { classId: 'c1', code: 'WRONG1' })).rejects.toThrow(
      BadRequestException,
    );
  });

  it('joins directly as ACTIVE when requireApproval is false', async () => {
    prismaMock.class.findUnique.mockResolvedValue({
      id: 'c1',
      name: 'Intro to CS',
      joinCode: 'ABCDEF',
      requireApproval: false,
      ownerId: 't1',
    });
    prismaMock.classMember.findUnique.mockResolvedValue(null);
    prismaMock.classMember.upsert.mockResolvedValue({ status: MemberStatus.ACTIVE });

    const result = await service.join(studentUser, { classId: 'c1', code: 'abcdef' }); // test case-insensitivity
    expect(result).toEqual({
      status: MemberStatus.ACTIVE,
      class: { id: 'c1', name: 'Intro to CS' },
    });
    expect(prismaMock.classMember.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ status: MemberStatus.ACTIVE }),
      }),
    );
    expect(notifMock.notify).not.toHaveBeenCalled();
  });

  it('joins as PENDING and sends notification to owner when requireApproval is true', async () => {
    prismaMock.class.findUnique.mockResolvedValue({
      id: 'c1',
      name: 'Intro to CS',
      joinCode: 'ABCDEF',
      requireApproval: true,
      ownerId: 't1',
    });
    prismaMock.classMember.findUnique.mockResolvedValue(null);
    prismaMock.classMember.upsert.mockResolvedValue({ status: MemberStatus.PENDING });

    const result = await service.join(studentUser, { classId: 'c1', code: 'ABCDEF' });
    expect(result).toEqual({
      status: MemberStatus.PENDING,
      class: { id: 'c1', name: 'Intro to CS' },
    });
    expect(prismaMock.classMember.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        create: expect.objectContaining({ status: MemberStatus.PENDING }),
      }),
    );
    expect(notifMock.notify).toHaveBeenCalledWith(
      't1',
      'JOIN_REQUEST',
      'คำขอเข้าชั้นเรียน',
      expect.stringContaining('Somchai Dee'),
      { classId: 'c1', userId: 'u1' },
    );
  });

  it('returns existing status if already joined and not REMOVED', async () => {
    prismaMock.class.findUnique.mockResolvedValue({
      id: 'c1',
      name: 'Intro to CS',
      joinCode: 'ABCDEF',
      requireApproval: true,
      ownerId: 't1',
    });
    prismaMock.classMember.findUnique.mockResolvedValue({ status: MemberStatus.PENDING });

    const result = await service.join(studentUser, { classId: 'c1', code: 'ABCDEF' });
    expect(result).toEqual({
      status: MemberStatus.PENDING,
      class: { id: 'c1', name: 'Intro to CS' },
    });
    expect(prismaMock.classMember.upsert).not.toHaveBeenCalled();
  });

  it('generates CSV import template with BOM and expected headers', async () => {
    const res = await service.getStudentImportTemplate('csv');
    expect(res.filename).toBe('student_import_template.csv');
    expect(res.mime).toBe('text/csv; charset=utf-8');
    const text = res.buffer.toString('utf8');
    expect(text.startsWith('\uFEFFstudentId,firstName,lastName,email')).toBe(true);
    expect(text).toContain('65010001');
  });

  it('generates Excel (.xlsx) import template as non-empty buffer', async () => {
    const res = await service.getStudentImportTemplate('xlsx');
    expect(res.filename).toBe('student_import_template.xlsx');
    expect(res.mime).toBe('application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    expect(Buffer.isBuffer(res.buffer)).toBe(true);
    expect(res.buffer.length).toBeGreaterThan(1000);
  });
});
