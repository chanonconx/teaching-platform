import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiBody, ApiConsumes, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { Response } from 'express';
import { CurrentUser, JwtUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ClassesService } from './classes.service';
import { AddMemberDto, CreateClassDto, JoinClassDto, UpdateClassDto } from './dto/classes.dto';

@ApiTags('classes')
@ApiBearerAuth()
@Controller('classes')
export class ClassesController {
  constructor(private svc: ClassesService) {}

  @Post()
  @Roles(Role.TEACHER)
  create(@CurrentUser() user: JwtUser, @Body() dto: CreateClassDto) {
    return this.svc.create(user, dto);
  }

  @Get()
  list(@CurrentUser() user: JwtUser) {
    return this.svc.listForUser(user);
  }

  // ---- join (ต้องอยู่ก่อน :id) ----
  @Get('join/:classId')
  joinInfo(@Param('classId') classId: string) {
    return this.svc.joinInfo(classId);
  }

  @Post('join')
  @Roles(Role.STUDENT)
  join(@CurrentUser() user: JwtUser, @Body() dto: JoinClassDto) {
    return this.svc.join(user, dto);
  }

  // ---- template สำหรับนำเข้านิสิต (ต้องอยู่ก่อน :id) ----
  @Get('import-template')
  @Roles(Role.TEACHER)
  async getImportTemplate(
    @Query('format') format: string = 'xlsx',
    @Res() res: Response,
  ) {
    const isCsv = format?.toLowerCase() === 'csv';
    const result = await this.svc.getStudentImportTemplate(isCsv ? 'csv' : 'xlsx');
    res.setHeader('Content-Type', result.mime);
    res.setHeader('Content-Disposition', `attachment; filename="${result.filename}"`);
    res.send(result.buffer);
  }

  @Get(':id')
  getOne(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.getOne(id, user);
  }

  @Patch(':id')
  @Roles(Role.TEACHER)
  update(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: UpdateClassDto) {
    return this.svc.update(id, user, dto);
  }

  @Delete(':id')
  @Roles(Role.TEACHER)
  remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.remove(id, user);
  }

  @Post(':id/reset-code')
  @Roles(Role.TEACHER)
  resetCode(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.resetCode(id, user);
  }

  @Get(':id/qr')
  @Roles(Role.TEACHER)
  qr(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.qr(id, user);
  }

  // ---- members ----
  @Get(':id/members')
  @Roles(Role.TEACHER)
  members(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    return this.svc.listMembers(id, user);
  }

  @Post(':id/members')
  @Roles(Role.TEACHER)
  addMember(@CurrentUser() user: JwtUser, @Param('id') id: string, @Body() dto: AddMemberDto) {
    return this.svc.addMember(id, user, dto);
  }

  @Post(':id/members/import')
  @Roles(Role.TEACHER)
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: { type: 'object', properties: { file: { type: 'string', format: 'binary' } } },
  })
  @UseInterceptors(FileInterceptor('file', { limits: { fileSize: 5 * 1024 * 1024 } }))
  importMembers(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @UploadedFile() file: Express.Multer.File,
  ) {
    return this.svc.importMembers(id, user, file);
  }

  @Delete(':id/members/:userId')
  @Roles(Role.TEACHER)
  removeMember(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Param('userId') userId: string,
  ) {
    return this.svc.removeMember(id, user, userId);
  }

  @Patch(':id/members/:userId/approve')
  @Roles(Role.TEACHER)
  approve(@CurrentUser() user: JwtUser, @Param('id') id: string, @Param('userId') userId: string) {
    return this.svc.approveMember(id, user, userId);
  }
}
