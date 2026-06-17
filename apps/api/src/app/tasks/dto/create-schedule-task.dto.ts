import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Prisma, TaskType } from '@prisma/client';
import {
  IsDateString,
  IsEnum,
  IsInt,
  IsObject,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateScheduleTaskDto {
  @ApiProperty({ enum: TaskType, example: TaskType.EMAIL })
  @IsEnum(TaskType)
  type!: TaskType;

  @ApiProperty({
    type: Object,
    example: { appointmentId: 'apt_123', userId: 'usr_456' },
  })
  @IsObject()
  payload!: Prisma.InputJsonObject;

  @ApiPropertyOptional({
    type: String,
    format: 'date-time',
    example: '2026-07-01T09:00:00.000Z',
  })
  @IsOptional()
  @IsDateString()
  scheduleAt?: string;

  @ApiPropertyOptional({ type: String, example: '*/15 * * * *' })
  @IsOptional()
  @IsString()
  @MaxLength(120)
  cronExpr?: string;

  @ApiPropertyOptional({
    type: String,
    example: 'send-reminder-email:apt_123',
  })
  @IsOptional()
  @IsString()
  @MaxLength(180)
  idempotencyKey?: string;

  @ApiPropertyOptional({ type: Number, default: 0 })
  @IsOptional()
  @IsInt()
  @Min(0)
  retryCount?: number;

  @ApiPropertyOptional({ type: Number, default: 3 })
  @IsOptional()
  @IsInt()
  @Min(0)
  maxRetry?: number;

  @ApiPropertyOptional({ type: Number, default: 60 })
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(86400)
  retryDelaySeconds?: number;

  @ApiPropertyOptional({ type: Number, default: 300 })
  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(86400)
  timeoutSeconds?: number;
}
