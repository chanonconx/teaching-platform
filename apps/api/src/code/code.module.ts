import { BullModule } from '@nestjs/bullmq';
import { Module } from '@nestjs/common';
import { ClassesModule } from '../classes/classes.module';
import { CodeController } from './code.controller';
import { CodeService, JUDGE_QUEUE } from './code.service';
import { Judge0Client } from './judge0.client';
import { JudgeProcessor } from './judge.processor';

@Module({
  imports: [ClassesModule, BullModule.registerQueue({ name: JUDGE_QUEUE })],
  controllers: [CodeController],
  providers: [CodeService, Judge0Client, JudgeProcessor],
  exports: [CodeService],
})
export class CodeModule {}
