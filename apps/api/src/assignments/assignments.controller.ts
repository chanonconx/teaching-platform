import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Put,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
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
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller()
export class AssignmentsController {
  constructor(private svc: AssignmentsService) {}

  @Roles(Role.TEACHER)
  @Post('classes/:classId/assignments')
  create(
    @Param('classId') classId: string,
    @CurrentUser() user: JwtUser,
    @Body() dto: CreateAssignmentDto,
  ) {
    return this.svc.create(classId, user, dto);
  }

  @Get('classes/:classId/assignments')
  list(@Param('classId') classId: string, @CurrentUser() user: JwtUser) {
    return this.svc.list(classId, user);
  }

  @Get('assignments/:id')
  get(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.svc.get(id, user);
  }

  @Roles(Role.TEACHER)
  @Patch('assignments/:id')
  update(
    @Param('id') id: string,
    @CurrentUser() user: JwtUser,
    @Body() dto: UpdateAssignmentDto,
  ) {
    return this.svc.update(id, user, dto);
  }

  @Roles(Role.TEACHER)
  @Delete('assignments/:id')
  remove(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.svc.remove(id, user);
  }

  // ---------- Submissions ----------
  @Roles(Role.STUDENT)
  @Put('assignments/:id/submission')
  submit(
    @Param('id') id: string,
    @CurrentUser() user: JwtUser,
    @Body() dto: SubmitAssignmentDto,
  ) {
    return this.svc.submit(id, user, dto);
  }

  @Roles(Role.STUDENT)
  @Get('assignments/:id/submission')
  mySubmission(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.svc.mySubmission(id, user);
  }

  @Roles(Role.TEACHER)
  @Get('assignments/:id/submissions')
  listSubmissions(@Param('id') id: string, @CurrentUser() user: JwtUser) {
    return this.svc.listSubmissions(id, user);
  }

  @Roles(Role.TEACHER)
  @Get('classes/:classId/students/:studentId/assignments')
  byStudent(
    @Param('classId') classId: string,
    @Param('studentId') studentId: string,
    @CurrentUser() user: JwtUser,
  ) {
    return this.svc.byStudent(classId, studentId, user);
  }

  @Roles(Role.TEACHER)
  @Patch('submissions/:id/grade')
  grade(
    @Param('id') id: string,
    @CurrentUser() user: JwtUser,
    @Body() dto: GradeSubmissionDto,
  ) {
    return this.svc.grade(id, user, dto);
  }

  @Roles(Role.TEACHER)
  @Post('submissions/:id/return')
  returnSubmission(
    @Param('id') id: string,
    @CurrentUser() user: JwtUser,
    @Body() dto: ReturnSubmissionDto,
  ) {
    return this.svc.returnSubmission(id, user, dto);
  }
}
