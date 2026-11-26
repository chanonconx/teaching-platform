import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Req, Res } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import type { Request, Response } from 'express';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { CreateVideoDto, ProgressDto, UpdateVideoDto } from './dto/videos.dto';
import { VideosService } from './videos.service';

@ApiTags('videos')
@ApiBearerAuth()
@Controller()
export class VideosController {
  constructor(private svc: VideosService) {}

  @Post('classes/:classId/videos')
  @Roles(Role.TEACHER)
  create(
    @CurrentUser() user: JwtUser,
    @Param('classId') classId: string,
    @Body() dto: CreateVideoDto,
  ) {
    return this.svc.create(classId, user, dto);
  }

  @Get('classes/:classId/videos')
  list(@CurrentUser() user: JwtUser, @Param('classId') classId: string) {
    return this.svc.list(classId, user);
  }

  @Patch('videos/:id')
  @Roles(Role.TEACHER)
  update(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: UpdateVideoDto) {
    return this.svc.update(id, user, dto);
  }

  @Delete('videos/:id')
  @Roles(Role.TEACHER)
  remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.remove(id, user);
  }

  @Get('videos/:id/stream-url')
  streamUrl(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.streamUrl(id, user);
  }

  @Get('videos/:id/stream')
  async stream(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    await this.svc.streamMedia(id, user, req, res);
  }

  @Get('videos/:id/progress')
  myProgress(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.myProgress(id, user);
  }

  @Put('videos/:id/progress')
  @Roles(Role.STUDENT)
  saveProgress(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: ProgressDto) {
    return this.svc.saveProgress(id, user, dto);
  }

  @Post('videos/:id/progress/exit')
  @Roles(Role.STUDENT)
  exit(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.onExit(id, user);
  }

  @Get('videos/:id/progress/all')
  @Roles(Role.TEACHER)
  allProgress(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.allProgress(id, user);
  }
}
