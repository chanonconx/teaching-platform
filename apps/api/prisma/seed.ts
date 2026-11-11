/* eslint-disable no-console */
import { MemberStatus, PrismaClient, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password', 10);

  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@test.com' },
    update: {},
    create: {
      email: 'teacher@test.com',
      passwordHash: password,
      firstName: 'สมชาย',
      lastName: 'ใจดี',
      role: Role.TEACHER,
    },
  });

  const students: { id: string }[] = [];
  const names = [
    ['กานต์', 'ขยัน'],
    ['ขวัญ', 'ตั้งใจ'],
    ['คิม', 'เรียนดี'],
    ['งาม', 'มานะ'],
    ['จิรา', 'พากเพียร'],
  ];
  for (let i = 1; i <= 5; i++) {
    const s = await prisma.user.upsert({
      where: { email: `s${i}@test.com` },
      update: {},
      create: {
        email: `s${i}@test.com`,
        passwordHash: password,
        firstName: names[i - 1][0],
        lastName: names[i - 1][1],
        studentId: `650000${i}`,
        role: Role.STUDENT,
      },
    });
    students.push(s);
  }

  const cls = await prisma.class.upsert({
    where: { joinCode: 'DEMO42' },
    update: {},
    create: {
      name: 'การเขียนโปรแกรมคอมพิวเตอร์',
      courseCode: 'CS101',
      semester: '2',
      academicYear: '2568',
      joinCode: 'DEMO42',
      ownerId: teacher.id,
    },
  });

  for (const s of students) {
    await prisma.classMember.upsert({
      where: { classId_userId: { classId: cls.id, userId: s.id } },
      update: {},
      create: { classId: cls.id, userId: s.id, status: MemberStatus.ACTIVE },
    });
  }

  console.log('seeded: teacher@test.com / password, s1..s5@test.com / password, class code DEMO42');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
