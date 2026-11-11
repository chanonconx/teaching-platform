import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ExamsService } from './exams.service';

@Injectable()
export class ExamScheduler {
  private readonly logger = new Logger(ExamScheduler.name);
  private watchdogBusy = false;
  private autoSubmitBusy = false;

  constructor(private exams: ExamsService) {}

  /** ตรวจ heartbeat ที่ขาดหาย ทุก 5 วินาที */
  @Cron(CronExpression.EVERY_5_SECONDS)
  async watchdog() {
    if (this.watchdogBusy) return;
    this.watchdogBusy = true;
    try {
      await this.exams.watchdog();
    } catch (e: any) {
      this.logger.error(`watchdog: ${e?.message}`);
    } finally {
      this.watchdogBusy = false;
    }
  }

  /** ส่งข้อสอบอัตโนมัติเมื่อหมดเวลา ทุก 30 วินาที */
  @Cron(CronExpression.EVERY_30_SECONDS)
  async autoSubmit() {
    if (this.autoSubmitBusy) return;
    this.autoSubmitBusy = true;
    try {
      await this.exams.autoSubmitExpired();
    } catch (e: any) {
      this.logger.error(`autoSubmit: ${e?.message}`);
    } finally {
      this.autoSubmitBusy = false;
    }
  }
}
