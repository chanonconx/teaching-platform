import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import {
  AnswerDto,
  CreateExamDto,
  DecisionDto,
  GradeAnswerDto,
  SetQuestionsDto,
  UpdateExamDto,
  ViolationDto,
} from './dto/exams.dto';
import { ExamsService } from './exams.service';

@ApiTags('exams')
@ApiBearerAuth()
@Controller()
export class ExamsController {
  constructor(private svc: ExamsService) {}

  // ---- exams ----
  @Post('classes/:classId/exams')
  @Roles(Role.TEACHER)
  create(
    @CurrentUser() user: JwtUser,
    @Param('classId') classId: string,
    @Body() dto: CreateExamDto,
  ) {
    return this.svc.create(classId, user, dto);
  }

  @Get('classes/:classId/exams')
  list(@CurrentUser() user: JwtUser, @Param('classId') classId: string) {
    return this.svc.list(classId, user);
  }

  @Get('exams/:id')
  get(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.get(id, user);
  }

  @Patch('exams/:id')
  @Roles(Role.TEACHER)
  update(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: UpdateExamDto) {
    return this.svc.update(id, user, dto);
  }

  @Delete('exams/:id')
  @Roles(Role.TEACHER)
  remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.remove(id, user);
  }

  @Put('exams/:id/questions')
  @Roles(Role.TEACHER)
  setQuestions(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() dto: SetQuestionsDto,
  ) {
    return this.svc.setQuestions(id, user, dto);
  }

  @Get('exams/:id/attempts')
  @Roles(Role.TEACHER)
  attempts(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.listAttempts(id, user);
  }

  // ---- attempts ----
  @Post('exams/:id/attempts')
  @Roles(Role.STUDENT)
  start(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.startAttempt(id, user);
  }

  @Get('attempts/:id')
  attempt(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.getAttempt(id, user);
  }

  @Put('attempts/:id/answers/:questionId')
  @Roles(Role.STUDENT)
  answer(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body() dto: AnswerDto,
  ) {
    return this.svc.saveAnswer(id, questionId, user, dto);
  }

  @Post('attempts/:id/submit')
  @Roles(Role.STUDENT)
  submit(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.submit(id, user);
  }

  @Post('attempts/:id/violations')
  @Roles(Role.STUDENT)
  violation(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: ViolationDto) {
    return this.svc.recordViolation(id, dto.type, user.id);
  }

  @Post('attempts/:id/returned')
  @Roles(Role.STUDENT)
  returned(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.markReturned(id, user.id).then(() => ({ ok: true }));
  }

  @Post('attempts/:id/heartbeat')
  @Roles(Role.STUDENT)
  heartbeat(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.heartbeat(id, user.id).then(() => ({ ok: true }));
  }

  @Get('attempts/:id/violations')
  @Roles(Role.TEACHER)
  violations(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.listViolations(id, user);
  }

  @Post('attempts/:id/decision')
  @Roles(Role.TEACHER)
  decision(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: DecisionDto) {
    return this.svc.decide(id, user, dto);
  }

  @Patch('attempts/:id/answers/:questionId/grade')
  @Roles(Role.TEACHER)
  grade(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Param('questionId') questionId: string,
    @Body() dto: GradeAnswerDto,
  ) {
    return this.svc.gradeAnswer(id, questionId, user, dto);
  }
}
