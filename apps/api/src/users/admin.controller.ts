import { Body, Controller, Get, Param, Patch, Post } from '@nestjs/common';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';
import { Role } from '@prisma/client';
import { IsBoolean, IsEmail, IsString, MaxLength, MinLength } from 'class-validator';
import { Roles } from '../common/decorators/roles.decorator';
import { UsersService } from './users.service';

class CreateTeacherDto {
  @IsEmail() email: string;
  @IsString() @MinLength(6) @MaxLength(72) password: string;
  @IsString() @MinLength(1) firstName: string;
  @IsString() @MinLength(1) lastName: string;
}

class UpdateTeacherStatusDto {
  @IsBoolean() isActive: boolean;
}

class ResetTeacherPasswordDto {
  @IsString() @MinLength(6) @MaxLength(72) password: string;
}

@ApiTags('admin')
@ApiBearerAuth()
@Roles(Role.ADMIN)
@Controller('admin/teachers')
export class AdminController {
  constructor(private users: UsersService) {}

  @Get()
  listTeachers() {
    return this.users.listTeachers();
  }

  @Post()
  createTeacher(@Body() dto: CreateTeacherDto) {
    return this.users.createTeacher(dto);
  }

  @Patch(':id/status')
  setTeacherStatus(@Param('id') id: string, @Body() dto: UpdateTeacherStatusDto) {
    return this.users.setTeacherStatus(id, dto.isActive);
  }

  @Patch(':id/password')
  resetTeacherPassword(@Param('id') id: string, @Body() dto: ResetTeacherPasswordDto) {
    return this.users.resetTeacherPassword(id, dto.password);
  }
}

