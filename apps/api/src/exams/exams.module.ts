import { Module } from '@nestjs/common';
import { ClassesModule } from '../classes/classes.module';
import { CodeModule } from '../code/code.module';
import { ExamGateway } from './exam.gateway';
import { ExamScheduler } from './exam.scheduler';
import { ExamsController } from './exams.controller';
import { ExamsService } from './exams.service';

@Module({
  imports: [ClassesModule, CodeModule],
  controllers: [ExamsController],
  providers: [ExamsService, ExamGateway, ExamScheduler],
  exports: [ExamsService],
})
export class ExamsModule {}
