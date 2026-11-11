import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { AssignmentType } from '@prisma/client';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateAssignmentDto {
  @ApiProperty() @IsString() @MinLength(1) title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional({ enum: AssignmentType })
  @IsOptional()
  @IsEnum(AssignmentType)
  type?: AssignmentType;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  attachmentIds?: string[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) maxScore?: number;
  @ApiPropertyOptional() @IsOptional() @IsDateString() dueAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() allowLate?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) @Max(100) latePenaltyPct?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
}

export class UpdateAssignmentDto extends CreateAssignmentDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) declare title: string;
}

export class SubmitAssignmentDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) text?: string;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  fileIds?: string[];
}

export class GradeSubmissionDto {
  @ApiProperty() @IsNumber() @Min(0) score: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) feedback?: string;
}

export class ReturnSubmissionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) feedback?: string;
}
