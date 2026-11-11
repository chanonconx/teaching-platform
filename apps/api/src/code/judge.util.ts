import { CodeLanguage, JudgeStatus } from '@prisma/client';

/** Judge0 CE 1.13.1 language ids */
export const JUDGE0_LANGUAGE_IDS: Record<CodeLanguage, number> = {
  PYTHON: 71, // Python 3.8.1
  C: 50, // C (GCC 9.2.0)
  CPP: 54, // C++ (GCC 9.2.0)
  JAVA: 62, // Java (OpenJDK 13.0.1)
  JAVASCRIPT: 63, // JavaScript (Node.js 12.14.0)
};

/**
 * ทำให้ผลลัพธ์เทียบกันได้: แยกบรรทัด (รองรับ CRLF), trimEnd ทุกบรรทัด, ตัดบรรทัดว่างท้ายสุด
 */
export function normalizeOutput(s: string | null | undefined): string {
  const lines = (s ?? '')
    .replace(/\r\n?/g, '\n')
    .split('\n')
    .map((l) => l.replace(/[ \t]+$/g, ''));
  while (lines.length && lines[lines.length - 1] === '') lines.pop();
  return lines.join('\n');
}

export function outputsMatch(actual: string | null | undefined, expected: string): boolean {
  return normalizeOutput(actual) === normalizeOutput(expected);
}

/**
 * แปลงสถานะ Judge0 (status.id) + ข้อมูลประกอบ → JudgeStatus ของระบบ
 * Judge0: 1 In Queue, 2 Processing, 3 Accepted, 4 Wrong Answer, 5 TLE, 6 Compilation Error,
 *         7-12 Runtime Error (SIGSEGV, SIGXFSZ, SIGFPE, SIGABRT, NZEC, Other), 13 Internal Error, 14 Exec Format Error
 */
export function mapJudge0Status(params: {
  statusId: number;
  stdout: string | null | undefined;
  expectedOutput: string;
  memoryKb: number | null | undefined;
  memoryLimitMb: number;
}): JudgeStatus {
  const { statusId, stdout, expectedOutput, memoryKb, memoryLimitMb } = params;
  if (statusId === 5) return JudgeStatus.TIME_LIMIT;
  if (statusId === 6) return JudgeStatus.COMPILE_ERROR;
  if (statusId >= 7 && statusId <= 12) {
    // Judge0 รายงาน memory เกินเป็น runtime error (SIGSEGV/SIGKILL) ส่วนใหญ่ → ตรวจจาก memory ที่ใช้
    if (memoryKb != null && memoryKb >= memoryLimitMb * 1024) return JudgeStatus.MEMORY_LIMIT;
    return JudgeStatus.RUNTIME_ERROR;
  }
  if (statusId === 3 || statusId === 4) {
    if (memoryKb != null && memoryKb > memoryLimitMb * 1024) return JudgeStatus.MEMORY_LIMIT;
    return outputsMatch(stdout, expectedOutput) ? JudgeStatus.ACCEPTED : JudgeStatus.WRONG_ANSWER;
  }
  return JudgeStatus.INTERNAL_ERROR;
}

/** สถานะรวมของ submission: ACCEPTED ถ้าผ่านทุกข้อ ไม่งั้นสถานะของข้อแรกที่ไม่ผ่าน */
export function overallStatus(results: { status: JudgeStatus }[]): JudgeStatus {
  if (results.length === 0) return JudgeStatus.INTERNAL_ERROR;
  const firstFail = results.find((r) => r.status !== JudgeStatus.ACCEPTED);
  return firstFail ? firstFail.status : JudgeStatus.ACCEPTED;
}

export const DEFAULT_TEMPLATES: Record<CodeLanguage, string> = {
  PYTHON:
    'import sys\n\ndef main():\n    data = sys.stdin.read().split()\n    # TODO\n    print()\n\nif __name__ == "__main__":\n    main()\n',
  C: '#include <stdio.h>\n\nint main(void) {\n    // TODO\n    return 0;\n}\n',
  CPP: '#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // TODO\n    return 0;\n}\n',
  JAVA: 'import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // TODO\n    }\n}\n',
  JAVASCRIPT:
    'const lines = require("fs").readFileSync(0, "utf8").trim().split("\\n");\n// TODO\nconsole.log();\n',
};
