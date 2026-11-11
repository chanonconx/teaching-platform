import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { VideoResumePolicy } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  MinLength,
} from 'class-validator';

export class CreateVideoDto {
  @ApiProperty() @IsString() @MinLength(1) title: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() fileId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() youtubeUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) durationSec?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() forceComplete?: boolean;
  @ApiPropertyOptional({ enum: VideoResumePolicy })
  @IsOptional()
  @IsEnum(VideoResumePolicy)
  resumePolicy?: VideoResumePolicy;
  @ApiPropertyOptional() @IsOptional() @IsInt() order?: number;
}

export class UpdateVideoDto {
  @ApiPropertyOptional() @IsOptional() @IsString() @MinLength(1) title?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() description?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() fileId?: string;
  @ApiPropertyOptional() @IsOptional() @IsString() youtubeUrl?: string;
  @ApiPropertyOptional() @IsOptional() @IsNumber() @Min(0) durationSec?: number;
  @ApiPropertyOptional() @IsOptional() @IsBoolean() forceComplete?: boolean;
  @ApiPropertyOptional({ enum: VideoResumePolicy })
  @IsOptional()
  @IsEnum(VideoResumePolicy)
  resumePolicy?: VideoResumePolicy;
  @ApiPropertyOptional() @IsOptional() @IsInt() order?: number;
}

export class ProgressDto {
  @ApiProperty() @IsNumber() @Min(0) position: number;
  @ApiProperty() @IsNumber() @Min(0) duration: number;
}
