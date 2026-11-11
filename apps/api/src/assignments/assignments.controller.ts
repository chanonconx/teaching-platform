import { Body, Controller, Delete, Get, Param, Patch, Post, Put } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { AssignmentsService } from './assignments.service';
import {
  CreateAssignmentDto,
  GradeSubmissionDto,
  ReturnSubmissionDto,
  SubmitAssignmentDto,
  UpdateAssignmentDto,
} from './dto/assignments.dto';

@ApiTags('assignments')
@ApiBearerAuth()
@Controller()
export class AssignmentsController {
  constructor(private svc: AssignmentsService) {}

  @Post('classes/:classId/assignments')
  @Roles(Role.TEACHER)
  create(@CurrentUser() user: JwtUser, @Param('classId') classId: string, @Body() dto: CreateAssignmentDto) {
    return this.svc.create(classId, user, dto);
  }

  @Get('classes/:classId/assignments')
  list(@CurrentUser() user: JwtUser, @Param('classId') classId: string) {
    return this.svc.list(classId, user);
  }

  @Get('classes/:classId/students/:studentId/submissions')
  @Roles(Role.TEACHER)
  byStudent(
    @CurrentUser() user: JwtUser,
    @Param('classId') classId: string,
    @Param('studentId') studentId: string,
  ) {
    return this.svc.byStudent(classId, studentId, user);
  }

  @Get('assignments/:id')
  get(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.get(id, user);
  }

  @Patch('assignments/:id')
  @Roles(Role.TEACHER)
  update(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: UpdateAssignmentDto) {
    return this.svc.update(id, user, dto);
  }

  @Delete('assignments/:id')
  @Roles(Role.TEACHER)
  remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.remove(id, user);
  }

  @Put('assignments/:id/submission')
  @Roles(Role.STUDENT)
  submit(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: SubmitAssignmentDto) {
    return this.svc.submit(id, user, dto);
  }

  @Get('assignments/:id/submission')
  @Roles(Role.STUDENT)
  mySubmission(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.mySubmission(id, user);
  }

  @Get('assignments/:id/submissions')
  @Roles(Role.TEACHER)
  submissions(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.listSubmissions(id, user);
  }

  @Patch('submissions/:id/grade')
  @Roles(Role.TEACHER)
  grade(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: GradeSubmissionDto) {
    return this.svc.grade(id, user, dto);
  }

  @Post('submissions/:id/return')
  @Roles(Role.TEACHER)
  returnSubmission(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: ReturnSubmissionDto) {
    return this.svc.returnSubmission(id, user, dto);
  }
}
