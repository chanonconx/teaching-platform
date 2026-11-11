import { QuestionType } from '@prisma/client';
import { gradeAll, gradeQuestion, normalizeAnswer } from './grading.util';

const mc = {
  id: 'q1',
  type: QuestionType.MULTIPLE_CHOICE,
  points: 2,
  acceptedAnswers: [],
  options: [
    { id: 'o1', isCorrect: false },
    { id: 'o2', isCorrect: true },
  ],
};
const tf = {
  id: 'q2',
  type: QuestionType.TRUE_FALSE,
  points: 1,
  acceptedAnswers: [],
  options: [
    { id: 't', isCorrect: true },
    { id: 'f', isCorrect: false },
  ],
};
const fill = {
  id: 'q3',
  type: QuestionType.FILL_BLANK,
  points: 3,
  acceptedAnswers: ['Bangkok', 'กรุงเทพ  มหานคร'],
  options: [],
};
const essay = { id: 'q4', type: QuestionType.ESSAY, points: 5, acceptedAnswers: [], options: [] };
const code = { id: 'q5', type: QuestionType.CODE, points: 10, acceptedAnswers: [], options: [] };

describe('grading.util', () => {
  it('normalizes fill-in answers', () => {
    expect(normalizeAnswer('  Bang  KOK ')).toBe('bang kok');
    expect(normalizeAnswer(null)).toBe('');
  });

  it('grades multiple choice / true-false', () => {
    expect(
      gradeQuestion(mc, { questionId: 'q1', optionId: 'o2', text: null, score: null }),
    ).toEqual({ questionId: 'q1', isCorrect: true, score: 2 });
    expect(
      gradeQuestion(mc, { questionId: 'q1', optionId: 'o1', text: null, score: null }).score,
    ).toBe(0);
    expect(gradeQuestion(mc, undefined).score).toBe(0);
    expect(
      gradeQuestion(tf, { questionId: 'q2', optionId: 't', text: null, score: null }).score,
    ).toBe(1);
  });

  it('grades fill blank case/space-insensitively', () => {
    expect(
      gradeQuestion(fill, { questionId: 'q3', optionId: null, text: ' bangkok', score: null })
        .score,
    ).toBe(3);
    expect(
      gradeQuestion(fill, { questionId: 'q3', optionId: null, text: 'กรุงเทพ มหานคร', score: null })
        .score,
    ).toBe(3);
    expect(
      gradeQuestion(fill, { questionId: 'q3', optionId: null, text: 'Chiang Mai', score: null })
        .score,
    ).toBe(0);
    expect(
      gradeQuestion(fill, { questionId: 'q3', optionId: null, text: '', score: null }).score,
    ).toBe(0);
  });

  it('leaves essay pending unless already scored', () => {
    expect(
      gradeQuestion(essay, { questionId: 'q4', optionId: null, text: 'blah', score: null }).score,
    ).toBeNull();
    expect(
      gradeQuestion(essay, { questionId: 'q4', optionId: null, text: 'blah', score: 4 }).score,
    ).toBe(4);
  });

  it('uses worker score for code, capped at points', () => {
    expect(
      gradeQuestion(code, { questionId: 'q5', optionId: null, text: null, score: 7.5 }).score,
    ).toBe(7.5);
    expect(
      gradeQuestion(code, { questionId: 'q5', optionId: null, text: null, score: 12 }).score,
    ).toBe(10);
    expect(gradeQuestion(code, undefined).score).toBe(0);
  });

  it('aggregates auto/manual totals and pending flag', () => {
    const r = gradeAll(
      [mc, tf, fill, essay, code],
      [
        { questionId: 'q1', optionId: 'o2', text: null, score: null },
        { questionId: 'q3', optionId: null, text: 'BANGKOK', score: null },
        { questionId: 'q5', optionId: null, text: null, score: 5 },
      ],
    );
    expect(r.autoScore).toBe(10); // 2 + 0 + 3 + 5
    expect(r.manualScore).toBe(0);
    expect(r.totalScore).toBe(10);
    expect(r.pending).toBe(true);

    const r2 = gradeAll(
      [mc, essay],
      [
        { questionId: 'q1', optionId: 'o2', text: null, score: null },
        { questionId: 'q4', optionId: null, text: 'x', score: 4 },
      ],
    );
    expect(r2.pending).toBe(false);
    expect(r2.totalScore).toBe(6);
  });
});
