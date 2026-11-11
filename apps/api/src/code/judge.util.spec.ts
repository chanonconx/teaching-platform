import { JudgeStatus } from '@prisma/client';
import { mapJudge0Status, normalizeOutput, outputsMatch, overallStatus } from './judge.util';

describe('judge.util', () => {
  describe('normalizeOutput / outputsMatch', () => {
    it('ignores trailing whitespace per line and trailing blank lines', () => {
      expect(normalizeOutput('1 2  \n3\t\n\n\n')).toBe('1 2\n3');
      expect(outputsMatch('hello \n', 'hello')).toBe(true);
      expect(outputsMatch('hello\n\n', 'hello\n')).toBe(true);
    });
    it('handles CRLF', () => {
      expect(outputsMatch('a\r\nb\r\n', 'a\nb')).toBe(true);
    });
    it('does not ignore leading whitespace or inner differences', () => {
      expect(outputsMatch(' a', 'a')).toBe(false);
      expect(outputsMatch('a b', 'a  b')).toBe(false);
      expect(outputsMatch('1\n2', '1\n3')).toBe(false);
    });
    it('treats null stdout as empty', () => {
      expect(outputsMatch(null, '')).toBe(true);
      expect(outputsMatch(undefined, 'x')).toBe(false);
    });
  });

  describe('mapJudge0Status', () => {
    const base = { stdout: '42', expectedOutput: '42', memoryKb: 1000, memoryLimitMb: 128 };
    it('maps accepted vs wrong answer by comparing output', () => {
      expect(mapJudge0Status({ ...base, statusId: 3 })).toBe(JudgeStatus.ACCEPTED);
      expect(mapJudge0Status({ ...base, statusId: 3, stdout: '41' })).toBe(
        JudgeStatus.WRONG_ANSWER,
      );
      expect(mapJudge0Status({ ...base, statusId: 4 })).toBe(JudgeStatus.ACCEPTED);
    });
    it('maps TLE / compile / runtime', () => {
      expect(mapJudge0Status({ ...base, statusId: 5 })).toBe(JudgeStatus.TIME_LIMIT);
      expect(mapJudge0Status({ ...base, statusId: 6 })).toBe(JudgeStatus.COMPILE_ERROR);
      expect(mapJudge0Status({ ...base, statusId: 11 })).toBe(JudgeStatus.RUNTIME_ERROR);
    });
    it('detects memory limit', () => {
      expect(mapJudge0Status({ ...base, statusId: 3, memoryKb: 200 * 1024 })).toBe(
        JudgeStatus.MEMORY_LIMIT,
      );
      expect(mapJudge0Status({ ...base, statusId: 7, memoryKb: 128 * 1024 })).toBe(
        JudgeStatus.MEMORY_LIMIT,
      );
    });
    it('maps unknown to internal error', () => {
      expect(mapJudge0Status({ ...base, statusId: 13 })).toBe(JudgeStatus.INTERNAL_ERROR);
    });
  });

  describe('overallStatus', () => {
    it('is ACCEPTED only when all pass, else first failure', () => {
      expect(
        overallStatus([{ status: JudgeStatus.ACCEPTED }, { status: JudgeStatus.ACCEPTED }]),
      ).toBe(JudgeStatus.ACCEPTED);
      expect(
        overallStatus([
          { status: JudgeStatus.ACCEPTED },
          { status: JudgeStatus.TIME_LIMIT },
          { status: JudgeStatus.WRONG_ANSWER },
        ]),
      ).toBe(JudgeStatus.TIME_LIMIT);
      expect(overallStatus([])).toBe(JudgeStatus.INTERNAL_ERROR);
    });
  });
});
