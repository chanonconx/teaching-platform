/**
 * e2e smoke: register → create class → join → assignment → submit → grade → dashboard
 * ต้องมี postgres/redis/s3 รันอยู่ (docker compose up -d) และ apps/api/.env
 */
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { AppModule } from '../src/app.module';
import { HttpExceptionFilter } from '../src/common/filters/http-exception.filter';

jest.setTimeout(60_000);

describe('smoke flow (e2e)', () => {
  let app: INestApplication;
  let http: ReturnType<typeof request>;
  const suffix = Date.now();
  const teacher = { email: `t${suffix}@e2e.test`, password: 'password', firstName: 'T', lastName: 'E2E', role: 'TEACHER' };
  const student = { email: `s${suffix}@e2e.test`, password: 'password', firstName: 'S', lastName: 'E2E', role: 'STUDENT', studentId: `e2e${suffix}` };
  let tt = '';
  let st = '';
  let classId = '';
  let joinCode = '';
  let assignmentId = '';
  let submissionId = '';

  beforeAll(async () => {
    process.env.JUDGE0_MOCK = 'true';
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication();
    app.setGlobalPrefix('api');
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, transform: true }));
    app.useGlobalFilters(new HttpExceptionFilter());
    await app.init();
    http = request(app.getHttpServer());
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers teacher and student', async () => {
    const t = await http.post('/api/auth/register').send(teacher).expect(201);
    tt = t.body.accessToken;
    const s = await http.post('/api/auth/register').send(student).expect(201);
    st = s.body.accessToken;
    expect(t.body.user.role).toBe('TEACHER');
    await http.post('/api/auth/register').send(teacher).expect(409);
  });

  it('teacher creates a class with a 6-char join code and QR', async () => {
    const r = await http
      .post('/api/classes')
      .set('authorization', `Bearer ${tt}`)
      .send({ name: 'E2E', courseCode: 'E2E101', semester: '1', academicYear: '2568' })
      .expect(201);
    classId = r.body.id;
    joinCode = r.body.joinCode;
    expect(joinCode).toMatch(/^[A-Z2-9]{6}$/);
    const qr = await http.get(`/api/classes/${classId}/qr`).set('authorization', `Bearer ${tt}`).expect(200);
    expect(qr.body.dataUrl).toMatch(/^data:image\/png/);
    expect(qr.body.joinUrl).toContain(`/join/${classId}`);
    await http.post('/api/classes').set('authorization', `Bearer ${st}`).send({ name: 'x', courseCode: 'x', semester: '1', academicYear: '1' }).expect(403);
  });

  it('student joins with wrong then right code', async () => {
    await http.post('/api/classes/join').set('authorization', `Bearer ${st}`).send({ classId, code: 'ZZZZZZ' }).expect(400);
    const r = await http.post('/api/classes/join').set('authorization', `Bearer ${st}`).send({ classId, code: joinCode.toLowerCase() }).expect(201);
    expect(r.body.status).toBe('ACTIVE');
    const members = await http.get(`/api/classes/${classId}/members`).set('authorization', `Bearer ${tt}`).expect(200);
    expect(members.body).toHaveLength(1);
  });

  it('assignment: create, submit, grade with late penalty, dashboard', async () => {
    const a = await http
      .post(`/api/classes/${classId}/assignments`)
      .set('authorization', `Bearer ${tt}`)
      .send({ title: 'HW1', maxScore: 10, dueAt: '2020-01-01T00:00:00Z', allowLate: true, latePenaltyPct: 50 })
      .expect(201);
    assignmentId = a.body.id;

    const s = await http.put(`/api/assignments/${assignmentId}/submission`).set('authorization', `Bearer ${st}`).send({ text: 'done' }).expect(200);
    expect(s.body.status).toBe('LATE');
    submissionId = s.body.id;

    const g = await http.patch(`/api/submissions/${submissionId}/grade`).set('authorization', `Bearer ${tt}`).send({ score: 8, feedback: 'ok' }).expect(200);
    expect(g.body.status).toBe('GRADED');
    expect(g.body.finalScore).toBe(4);

    await http.put(`/api/assignments/${assignmentId}/submission`).set('authorization', `Bearer ${st}`).send({ text: 'again' }).expect(403);

    const d = await http.get(`/api/classes/${classId}/dashboard`).set('authorization', `Bearer ${tt}`).expect(200);
    expect(d.body.students).toHaveLength(1);
    expect(d.body.matrix[d.body.students[0].id][assignmentId]).toMatchObject({ status: 'GRADED', finalScore: 4 });
    expect(d.body.stats.submitRate).toBe(100);

    const x = await http.get(`/api/classes/${classId}/dashboard/export`).set('authorization', `Bearer ${tt}`).expect(200);
    expect(x.headers['content-type']).toContain('spreadsheetml');
  });

  it('exam: start, violation locks, resume, submit auto-graded', async () => {
    const e = await http
      .post(`/api/classes/${classId}/exams`)
      .set('authorization', `Bearer ${tt}`)
      .send({ title: 'Quiz', published: true, antiCheat: true })
      .expect(201);
    await http
      .put(`/api/exams/${e.body.id}/questions`)
      .set('authorization', `Bearer ${tt}`)
      .send({ questions: [{ type: 'MULTIPLE_CHOICE', prompt: '1+1', points: 2, options: [{ text: '2', isCorrect: true }, { text: '3' }] }, { type: 'FILL_BLANK', prompt: 'capital', points: 1, acceptedAnswers: ['Bangkok'] }] })
      .expect(200);
    const at = await http.post(`/api/exams/${e.body.id}/attempts`).set('authorization', `Bearer ${st}`).expect(201);
    const view = await http.get(`/api/attempts/${at.body.id}`).set('authorization', `Bearer ${st}`).expect(200);
    const mc = view.body.questions.find((q: any) => q.type === 'MULTIPLE_CHOICE');
    const fb = view.body.questions.find((q: any) => q.type === 'FILL_BLANK');
    expect(mc.options[0].isCorrect).toBeUndefined();
    await http.put(`/api/attempts/${at.body.id}/answers/${mc.id}`).set('authorization', `Bearer ${st}`).send({ optionId: mc.options.find((o: any) => o.text === '2').id }).expect(200);
    await http.put(`/api/attempts/${at.body.id}/answers/${fb.id}`).set('authorization', `Bearer ${st}`).send({ text: ' bangkok ' }).expect(200);

    const v = await http.post(`/api/attempts/${at.body.id}/violations`).set('authorization', `Bearer ${st}`).send({ type: 'TAB_HIDDEN' }).expect(201);
    expect(v.body.locked).toBe(true);
    await http.post(`/api/attempts/${at.body.id}/submit`).set('authorization', `Bearer ${st}`).expect(403);
    const dec = await http.post(`/api/attempts/${at.body.id}/decision`).set('authorization', `Bearer ${tt}`).send({ decision: 'RESUME' }).expect(201);
    expect(dec.body.attempt.status).toBe('IN_PROGRESS');
    const sub = await http.post(`/api/attempts/${at.body.id}/submit`).set('authorization', `Bearer ${st}`).expect(201);
    expect(sub.body.status).toBe('GRADED');
    expect(sub.body.totalScore).toBe(3);
  });
});
