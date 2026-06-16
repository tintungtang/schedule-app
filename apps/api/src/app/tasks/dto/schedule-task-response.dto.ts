import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { TaskStatus, TaskType } from '@prisma/client';

export class ScheduleTaskResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty({ enum: TaskType })
  type!: TaskType;

  @ApiProperty({ enum: TaskStatus })
  status!: TaskStatus;

  @ApiProperty()
  payload!: unknown;

  @ApiPropertyOptional()
  scheduleAt?: Date | null;

  @ApiPropertyOptional()
  cronExpr?: string | null;

  @ApiPropertyOptional()
  idempotencyKey?: string | null;

  @ApiProperty()
  retryCount!: number;

  @ApiProperty()
  maxRetry!: number;

  @ApiProperty()
  retryDelaySeconds!: number;

  @ApiProperty()
  timeoutSeconds!: number;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty()
  updatedAt!: Date;
}
