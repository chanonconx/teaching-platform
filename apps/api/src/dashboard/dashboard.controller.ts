import { Controller, Get, Param, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { DashboardService } from './dashboard.service';

@ApiTags('dashboard')
@ApiBearerAuth()
@Controller('classes/:classId')
export class DashboardController {
  constructor(private svc: DashboardService) {}

  @Get('dashboard')
  @Roles(Role.TEACHER)
  overview(@CurrentUser() user: JwtUser, @Param('classId') classId: string) {
    return this.svc.overview(classId, user);
  }

  @Get('dashboard/export')
  @Roles(Role.TEACHER)
  async export(@CurrentUser() user: JwtUser, @Param('classId') classId: string, @Res() res: Response) {
    const buf = await this.svc.exportXlsx(classId, user);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="scores-${classId.slice(0, 8)}.xlsx"`);
    res.send(buf);
  }

  @Get('dashboard/students/:studentId')
  @Roles(Role.TEACHER)
  student(@CurrentUser() user: JwtUser, @Param('classId') classId: string, @Param('studentId') studentId: string) {
    return this.svc.student(classId, studentId, user);
  }

  @Get('me')
  me(@CurrentUser() user: JwtUser, @Param('classId') classId: string) {
    return this.svc.me(classId, user);
  }
}
