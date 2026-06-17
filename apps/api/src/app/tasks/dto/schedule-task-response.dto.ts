import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus, TaskType } from '@prisma/client';

export class ScheduleTaskResponseDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ enum: TaskType })
  type!: TaskType;

  @ApiProperty({ enum: TaskStatus })
  status!: TaskStatus;

  @ApiProperty({ type: Object })
  payload!: unknown;

  @ApiPropertyOptional({ type: String, format: 'date-time', nullable: true })
  scheduleAt?: Date | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  cronExpr?: string | null;

  @ApiPropertyOptional({ type: String, nullable: true })
  idempotencyKey?: string | null;

  @ApiProperty({ type: Number })
  retryCount!: number;

  @ApiProperty({ type: Number })
  maxRetry!: number;

  @ApiProperty({ type: Number })
  retryDelaySeconds!: number;

  @ApiProperty({ type: Number })
  timeoutSeconds!: number;

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;

  @ApiProperty({ type: String, format: 'date-time' })
  updatedAt!: Date;
}
