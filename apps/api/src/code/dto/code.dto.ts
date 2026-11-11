import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { CodeLanguage } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  ValidateNested,
} from 'class-validator';

export class TestCaseDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiProperty() @IsString() @MaxLength(100_000) input: string;
  @ApiProperty() @IsString() @MaxLength(100_000) expectedOutput: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isSample?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) weight?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() order?: number;
}

export class UpsertCodeProblemDto {
  @ApiProperty() @IsString() statement: string;
  @ApiProperty({ enum: CodeLanguage, isArray: true })
  @IsArray()
  @ArrayMinSize(1)
  @IsEnum(CodeLanguage, { each: true })
  languages: CodeLanguage[];
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0.5) @Max(20) timeLimitSec?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(16) @Max(1024) memoryLimitMb?: number;
  @ApiProperty({ type: [TestCaseDto] })
  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => TestCaseDto)
  testCases: TestCaseDto[];
}

export class RunCodeDto {
  @ApiProperty({ enum: CodeLanguage }) @IsEnum(CodeLanguage) language: CodeLanguage;
  @ApiProperty() @IsString() @MaxLength(200_000) sourceCode: string;
}

export class AdjustScoreDto {
  @ApiProperty() @IsNumber() @Min(0) score: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) teacherComment?: string;
}
