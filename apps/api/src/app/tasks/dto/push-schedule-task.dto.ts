import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Prisma, TaskType } from '@prisma/client';
import {
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class PushScheduleTaskDto {
  @ApiProperty({ enum: TaskType, example: TaskType.EMAIL })
  @IsEnum(TaskType)
  type!: TaskType;

  @ApiProperty({ example: { to: 'user@example.com', templateId: 'welcome' } })
  @IsObject()
  payload!: Prisma.InputJsonObject;

  @ApiPropertyOptional({ example: 'email:welcome:usr_456' })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  idempotencyKey?: string;

  @ApiPropertyOptional({ default: 3 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxRetry?: number;

  @ApiPropertyOptional({ default: 60 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400)
  retryDelaySeconds?: number;

  @ApiPropertyOptional({ default: 300 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(86400)
  timeoutSeconds?: number;
}
