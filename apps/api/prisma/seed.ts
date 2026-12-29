/* eslint-disable no-console */
import { MemberStatus, PrismaClient, QuestionType, Role } from '@prisma/client';
import * as bcrypt from 'bcryptjs';

const prisma = new PrismaClient();

async function main() {
  const password = await bcrypt.hash('password', 10);

  const admin = await prisma.user.upsert({
    where: { email: 'admin@test.com' },
    update: {},
    create: { email: 'admin@test.com', passwordHash: password, firstName: 'ผู้ดูแล', lastName: 'ระบบ', role: Role.ADMIN },
  });

  const teacher = await prisma.user.upsert({
    where: { email: 'teacher@test.com' },
    update: {},
    create: { email: 'teacher@test.com', passwordHash: password, firstName: 'สมชาย', lastName: 'ใจดี', role: Role.TEACHER },
  });

  const students: { id: string }[] = [];
  const names = [['กานต์', 'ขยัน'], ['ขวัญ', 'ตั้งใจ'], ['คิม', 'เรียนดี'], ['งาม', 'มานะ'], ['จิรา', 'พากเพียร']];
  for (let i = 1; i <= 5; i++) {
    const s = await prisma.user.upsert({
      where: { email: `s${i}@test.com` },
      update: {},
      create: { email: `s${i}@test.com`, passwordHash: password, firstName: names[i - 1][0], lastName: names[i - 1][1], studentId: `650000${i}`, role: Role.STUDENT },
    });
    students.push(s);
  }

  const cls = await prisma.class.upsert({
    where: { joinCode: 'DEMO42' },
    update: {},
    create: { name: 'การเขียนโปรแกรมคอมพิวเตอร์', courseCode: 'CS101', semester: '2', academicYear: '2568', joinCode: 'DEMO42', ownerId: teacher.id },
  });
  for (const s of students) {
    await prisma.classMember.upsert({
      where: { classId_userId: { classId: cls.id, userId: s.id } },
      update: {},
      create: { classId: cls.id, userId: s.id, status: MemberStatus.ACTIVE },
    });
  }

  // ---------- ข้อมูลสาธิต (สร้างครั้งเดียว ถ้ายังไม่มี) ----------
  const demoTag = '[demo]';
  const hasDemo = await prisma.assignment.findFirst({ where: { classId: cls.id, title: { startsWith: demoTag } } });
  if (!hasDemo) {
    const inWeek = new Date(Date.now() + 7 * 86_400_000);
    await prisma.assignment.create({
      data: { classId: cls.id, title: `${demoTag} งานที่ 1 สรุปบทเรียน`, description: 'ส่งไฟล์ PDF สรุปบทที่ 1-2 ความยาวไม่เกิน 2 หน้า', maxScore: 10, dueAt: inWeek, allowLate: true, latePenaltyPct: 20 },
    });
    await prisma.assignment.create({
      data: {
        classId: cls.id,
        type: 'CODE',
        title: `${demoTag} งานที่ 2 ผลบวกสองจำนวน`,
        description: 'เขียนโปรแกรมรับจำนวนเต็ม 2 ตัว แล้วพิมพ์ผลบวก',
        maxScore: 10,
        dueAt: inWeek,
        codeProblem: {
          create: {
            statement: 'รับจำนวนเต็ม a และ b (คั่นด้วยช่องว่าง) จาก stdin แล้วพิมพ์ a+b\n\nตัวอย่าง input: `1 2` → output: `3`',
            languages: ['PYTHON', 'C', 'CPP', 'JAVA', 'JAVASCRIPT'],
            timeLimitSec: 1,
            memoryLimitMb: 64,
            testCases: {
              create: [
                { input: '1 2', expectedOutput: '3', isSample: true, weight: 1, order: 0 },
                { input: '10 20', expectedOutput: '30', isSample: false, weight: 1, order: 1 },
                { input: '-5 5', expectedOutput: '0', isSample: false, weight: 1, order: 2 },
                { input: '1000000 1000000', expectedOutput: '2000000', isSample: false, weight: 2, order: 3 },
              ],
            },
          },
        },
      },
    });
    await prisma.exam.create({
      data: {
        classId: cls.id,
        title: `${demoTag} แบบทดสอบท้ายบท 1`,
        description: 'ทำได้ 1 ครั้ง มีระบบป้องกันการออกจากหน้าสอบ',
        durationMin: 20,
        antiCheat: true,
        shuffleQuestions: true,
        shuffleOptions: true,
        published: true,
        questions: {
          create: [
            { type: QuestionType.MULTIPLE_CHOICE, order: 0, prompt: 'ภาษาใดไม่ใช่ภาษาโปรแกรม', points: 2, options: { create: [{ text: 'Python', order: 0 }, { text: 'HTML', isCorrect: true, order: 1 }, { text: 'Java', order: 2 }, { text: 'C', order: 3 }] } },
            { type: QuestionType.TRUE_FALSE, order: 1, prompt: 'ตัวแปรชนิด int เก็บทศนิยมได้', points: 1, options: { create: [{ text: 'ถูก', order: 0 }, { text: 'ผิด', isCorrect: true, order: 1 }] } },
            { type: QuestionType.FILL_BLANK, order: 2, prompt: 'คำสั่งใน Python ที่ใช้แสดงผลทางหน้าจอคือ ____()', points: 2, acceptedAnswers: ['print'] },
            { type: QuestionType.ESSAY, order: 3, prompt: 'อธิบายความแตกต่างระหว่าง while และ for', points: 5 },
          ],
        },
      },
    });
    console.log('demo assignments + exam created');
  }

  console.log('seeded: admin@test.com / password, teacher@test.com / password, s1..s5@test.com / password, class code DEMO42', { adminId: admin.id });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
