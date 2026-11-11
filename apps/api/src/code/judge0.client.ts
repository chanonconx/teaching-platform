import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import axios, { AxiosInstance } from 'axios';

export interface Judge0SubmissionInput {
  languageId: number;
  sourceCode: string;
  stdin: string;
  expectedOutput?: string;
  cpuTimeLimitSec: number;
  memoryLimitKb: number;
}

export interface Judge0Result {
  token: string;
  statusId: number;
  statusDescription: string;
  stdout: string | null;
  stderr: string | null;
  compileOutput: string | null;
  message: string | null;
  timeSec: number | null;
  memoryKb: number | null;
}

const b64 = (s: string) => Buffer.from(s, 'utf8').toString('base64');
const unb64 = (s: string | null | undefined) =>
  s ? Buffer.from(s, 'base64').toString('utf8') : null;

@Injectable()
export class Judge0Client {
  private readonly logger = new Logger(Judge0Client.name);
  private http: AxiosInstance;
  readonly mock: boolean;

  constructor(cfg: ConfigService) {
    this.mock = String(cfg.get('JUDGE0_MOCK')) === 'true';
    this.http = axios.create({ baseURL: cfg.get<string>('JUDGE0_URL'), timeout: 15_000 });
    if (this.mock) this.logger.warn('JUDGE0_MOCK=true: ผลตรวจโค้ดเป็นค่าจำลอง (ACCEPTED ทุกข้อ)');
  }

  /** ส่งหลายชุดพร้อมกัน คืน token ตามลำดับ */
  async submitBatch(subs: Judge0SubmissionInput[]): Promise<string[]> {
    if (this.mock) return subs.map((_, i) => `mock-${Date.now()}-${i}`);
    const { data } = await this.http.post('/submissions/batch?base64_encoded=true', {
      submissions: subs.map((s) => ({
        language_id: s.languageId,
        source_code: b64(s.sourceCode),
        stdin: b64(s.stdin),
        cpu_time_limit: s.cpuTimeLimitSec,
        wall_time_limit: Math.max(s.cpuTimeLimitSec * 3, 5),
        memory_limit: s.memoryLimitKb,
        enable_network: false,
      })),
    });
    return (data as { token: string }[]).map((x) => x.token);
  }

  /** poll จนทุกชุดเสร็จ (status.id > 2) หรือ timeout */
  async waitForBatch(
    tokens: string[],
    subs: Judge0SubmissionInput[],
    timeoutMs = 60_000,
  ): Promise<Judge0Result[]> {
    if (this.mock) {
      await new Promise((r) => setTimeout(r, 800));
      return tokens.map((token, i) => ({
        token,
        statusId: 3,
        statusDescription: 'Accepted (mock)',
        stdout: subs[i]?.expectedOutput ?? '',
        stderr: null,
        compileOutput: null,
        message: null,
        timeSec: 0.01,
        memoryKb: 1024,
      }));
    }
    const started = Date.now();
    const fields = 'token,status_id,status,stdout,stderr,compile_output,message,time,memory';
    for (;;) {
      const { data } = await this.http.get(
        `/submissions/batch?tokens=${tokens.join(',')}&base64_encoded=true&fields=${fields}`,
      );
      const rows = (data.submissions as any[]).map<Judge0Result>((r) => ({
        token: r.token,
        statusId: r.status_id ?? r.status?.id ?? 0,
        statusDescription: r.status?.description ?? '',
        stdout: unb64(r.stdout),
        stderr: unb64(r.stderr),
        compileOutput: unb64(r.compile_output),
        message: unb64(r.message),
        timeSec: r.time != null ? Number(r.time) : null,
        memoryKb: r.memory != null ? Number(r.memory) : null,
      }));
      if (rows.every((r) => r.statusId > 2)) return rows;
      if (Date.now() - started > timeoutMs) {
        this.logger.error(`judge0 timeout waiting for ${tokens.length} submissions`);
        return rows.map((r) =>
          r.statusId > 2 ? r : { ...r, statusId: 13, statusDescription: 'Timeout' },
        );
      }
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}
