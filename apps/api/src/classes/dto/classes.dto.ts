import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsEmail,
  IsOptional,
  IsString,
  Length,
  MinLength,
  ValidateIf,
} from 'class-validator';

export class CreateClassDto {
  @ApiProperty() @IsString() @MinLength(1) name: string;
  @ApiProperty() @IsString() @MinLength(1) courseCode: string;
  @ApiProperty() @IsString() semester: string;
  @ApiProperty() @IsString() academicYear: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requireApproval?: boolean;
}

export class UpdateClassDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) name?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() courseCode?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() semester?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() academicYear?: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() requireApproval?: boolean;
}

export class AddMemberDto {
  @ApiPropertyOptional() @ValidateIf((o) => !o.studentId) @IsEmail() email?: string;
  @ApiPropertyOptional() @ValidateIf((o) => !o.email) @IsString() @MinLength(1) studentId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() firstName?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() lastName?: string;
}

export class JoinClassDto {
  @ApiProperty() @IsString() classId: string;
  @ApiProperty() @IsString() @Length(6, 6) code: string;
}
