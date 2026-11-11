import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { CodeService, JUDGE_QUEUE } from './code.service';

@Processor(JUDGE_QUEUE, { concurrency: 2 })
export class JudgeProcessor extends WorkerHost {
  private readonly logger = new Logger(JudgeProcessor.name);

  constructor(private code: CodeService) {
    super();
  }

  async process(job: Job<{ submissionId: string }>) {
    this.logger.debug(`judging ${job.data.submissionId}`);
    await this.code.process(job.data.submissionId);
  }
}
