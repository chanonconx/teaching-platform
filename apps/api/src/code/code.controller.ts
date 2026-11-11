import { Body, Controller, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { CodeRunMode, Role } from '@prisma/client';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CodeService } from './code.service';
import { AdjustScoreDto, RunCodeDto, UpsertCodeProblemDto } from './dto/code.dto';

@ApiTags('code')
@ApiBearerAuth()
@Controller()
export class CodeController {
  constructor(private svc: CodeService) {}

  @Put('assignments/:assignmentId/code-problem')
  @Roles(Role.TEACHER)
  upsert(
    @CurrentUser() user: JwtUser,
    @Param('assignmentId') assignmentId: string,
    @Body() dto: UpsertCodeProblemDto,
  ) {
    return this.svc.upsertForAssignment(assignmentId, user, dto);
  }

  @Get('code-problems/:id')
  get(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.getProblem(id, user);
  }

  @Post('code-problems/:id/run')
  @Roles(Role.STUDENT)
  run(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: RunCodeDto) {
    return this.svc.enqueue(id, user, dto, CodeRunMode.RUN);
  }

  @Post('code-problems/:id/submit')
  @Roles(Role.STUDENT)
  submit(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: RunCodeDto) {
    return this.svc.enqueue(id, user, dto, CodeRunMode.SUBMIT);
  }

  @Get('code-problems/:id/submissions')
  @Roles(Role.TEACHER)
  list(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Query('studentId') studentId?: string,
  ) {
    return this.svc.listForTeacher(id, user, studentId);
  }

  @Get('code-problems/:id/my-submissions')
  mine(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.listMine(id, user);
  }

  @Get('code-submissions/:id')
  getSubmission(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.getSubmission(id, user);
  }

  @Patch('code-submissions/:id/score')
  @Roles(Role.TEACHER)
  adjust(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: AdjustScoreDto) {
    return this.svc.adjustScore(id, user, dto);
  }
}
