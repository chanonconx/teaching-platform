import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { QuestionType, TeacherDecision, ViolationType } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsDateString,
  IsEnum,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { UpsertCodeProblemDto } from '../../code/dto/code.dto';

export class CreateExamDto {
  @ApiProperty() @IsString() @MinLength(1) title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsDateString() openAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsDateString() closeAt?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(1) @Max(600) durationMin?: number | null;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() shuffleQuestions?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() shuffleOptions?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() antiCheat?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(2) @Max(60) heartbeatSec?: number;
  @ApiPropertyOptional() @IsOptional() @IsInt() @Min(5) @Max(300) heartbeatGraceSec?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() showResult?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() published?: boolean;
}

export class UpdateExamDto extends CreateExamDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) declare title: string;
}

export class QuestionOptionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiProperty() @IsString() text: string;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() isCorrect?: boolean;
  @ApiPropertyOptional() @IsOptional() @IsInt() order?: number;
}

export class QuestionDto {
  @ApiPropertyOptional() @IsOptional() @IsString() id?: string;
  @ApiProperty({ enum: QuestionType }) @IsEnum(QuestionType) type: QuestionType;
  @ApiPropertyOptional() @IsOptional() @IsInt() order?: number;
  @ApiProperty() @IsString() @MinLength(1) prompt: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) points?: number;
  @ApiPropertyOptional({ type: [String] })
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  acceptedAnswers?: string[];
  @ApiPropertyOptional({ type: [QuestionOptionDto] })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionOptionDto)
  options?: QuestionOptionDto[];
  @ApiPropertyOptional({ type: UpsertCodeProblemDto })
  @IsOptional()
  @ValidateNested()
  @Type(() => UpsertCodeProblemDto)
  codeProblem?: UpsertCodeProblemDto;
}

export class SetQuestionsDto {
  @ApiProperty({ type: [QuestionDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => QuestionDto)
  questions: QuestionDto[];
}

export class AnswerDto {
  @ApiPropertyOptional() @IsOptional() @IsString() optionId?: string | null;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(20000) text?: string | null;
}

export class ViolationDto {
  @ApiProperty({ enum: [ViolationType.TAB_HIDDEN, ViolationType.WINDOW_BLUR] })
  @IsIn([ViolationType.TAB_HIDDEN, ViolationType.WINDOW_BLUR])
  type: ViolationType;
}

export class DecisionDto {
  @ApiProperty({ enum: TeacherDecision }) @IsEnum(TeacherDecision) decision: TeacherDecision;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(1000) note?: string;
}

export class GradeAnswerDto {
  @ApiProperty() @IsNumber() @Min(0) score: number;
  @ApiPropertyOptional() @IsOptional() @IsString() @MaxLength(5000) feedback?: string;
}
