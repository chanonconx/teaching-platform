import { QuestionType } from '@prisma/client';
import { round2 } from '../common/utils/score';

/** trim + lowercase + ยุบช่องว่างซ้ำ */
export function normalizeAnswer(s: string | null | undefined): string {
  return (s ?? '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export interface GradableQuestion {
  id: string;
  type: QuestionType;
  points: number;
  acceptedAnswers: string[];
  options: { id: string; isCorrect: boolean }[];
}

export interface GradableAnswer {
  questionId: string;
  optionId: string | null;
  text: string | null;
  /** คะแนนที่มีอยู่แล้ว (เช่น CODE ที่ worker ใส่ไว้ หรือ ESSAY ที่อาจารย์ตรวจ) */
  score: number | null;
}

export interface GradedAnswer {
  questionId: string;
  isCorrect: boolean | null;
  score: number | null; // null = รอตรวจเอง
}

/** ตรวจ 1 ข้อ คืน score (null ถ้าต้องตรวจเอง) */
export function gradeQuestion(q: GradableQuestion, a: GradableAnswer | undefined): GradedAnswer {
  switch (q.type) {
    case QuestionType.MULTIPLE_CHOICE:
    case QuestionType.TRUE_FALSE: {
      const correct = q.options.find((o) => o.isCorrect);
      const ok = !!a?.optionId && !!correct && a.optionId === correct.id;
      return { questionId: q.id, isCorrect: ok, score: ok ? q.points : 0 };
    }
    case QuestionType.FILL_BLANK: {
      const given = normalizeAnswer(a?.text);
      const ok = given.length > 0 && q.acceptedAnswers.map(normalizeAnswer).includes(given);
      return { questionId: q.id, isCorrect: ok, score: ok ? q.points : 0 };
    }
    case QuestionType.CODE: {
      // worker ใส่ score ไว้แล้ว (0..points) ถ้าไม่เคย submit = 0
      const s = a?.score ?? 0;
      return { questionId: q.id, isCorrect: s >= q.points, score: round2(Math.min(s, q.points)) };
    }
    case QuestionType.ESSAY:
    default:
      // ถ้าอาจารย์ตรวจแล้วคงคะแนนไว้ ไม่งั้นรอตรวจ
      return { questionId: q.id, isCorrect: null, score: a?.score ?? null };
  }
}

export function gradeAll(questions: GradableQuestion[], answers: GradableAnswer[]) {
  const byQ = new Map(answers.map((a) => [a.questionId, a]));
  const graded = questions.map((q) => gradeQuestion(q, byQ.get(q.id)));
  const autoTypes = new Set<QuestionType>([
    QuestionType.MULTIPLE_CHOICE,
    QuestionType.TRUE_FALSE,
    QuestionType.FILL_BLANK,
    QuestionType.CODE,
  ]);
  const autoScore = round2(
    graded
      .filter((g) => autoTypes.has(questions.find((q) => q.id === g.questionId)!.type))
      .reduce((s, g) => s + (g.score ?? 0), 0),
  );
  const manual = graded.filter(
    (g) => !autoTypes.has(questions.find((q) => q.id === g.questionId)!.type),
  );
  const manualScore = manual.length ? round2(manual.reduce((s, g) => s + (g.score ?? 0), 0)) : 0;
  const pending = manual.some((g) => g.score == null);
  return { graded, autoScore, manualScore, totalScore: round2(autoScore + manualScore), pending };
}
