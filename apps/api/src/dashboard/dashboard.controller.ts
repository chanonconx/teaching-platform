import { Controller, Get, Param, Res, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('classes/:id')
export class DashboardController {
  constructor(private svc: DashboardService) {}

  @Roles(Role.TEACHER)
  @Get('dashboard')
  getDashboard(@Param('id') classId: string, @CurrentUser() user: JwtUser) {
    return this.svc.getDashboard(classId, user);
  }

  @Roles(Role.TEACHER)
  @Get('dashboard/students/:studentId')
  getStudentDetail(
    @Param('id') classId: string,
    @Param('studentId') studentId: string,
    @CurrentUser() user: JwtUser,
  ) {
    return this.svc.getStudentDetail(classId, studentId, user);
  }

  @Roles(Role.TEACHER)
  @Get('dashboard/export')
  async exportExcel(
    @Param('id') classId: string,
    @CurrentUser() user: JwtUser,
    @Res() res: Response,
  ) {
    const buffer = await this.svc.exportExcel(classId, user);
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    );
    res.setHeader('Content-Disposition', `attachment; filename="class-${classId}-scores.xlsx"`);
    res.send(buffer);
  }

  @Get('me')
  getMyProgress(@Param('id') classId: string, @CurrentUser() user: JwtUser) {
    return this.svc.getMyProgress(classId, user);
  }
}
