import { ApiProperty } from '@nestjs/swagger';

import { ScheduleTaskResponseDto } from './schedule-task-response.dto';

export class TaskLogResponseDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  taskId!: string;

  @ApiProperty({ type: String, nullable: true })
  executionId!: string | null;

  @ApiProperty({ type: String, nullable: true })
  correlationId!: string | null;

  @ApiProperty({ type: String })
  message!: string;

  @ApiProperty({
    enum: ['DEBUG', 'INFO', 'WARN', 'ERROR'],
    example: 'INFO',
  })
  level!: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

  @ApiProperty({ type: String, format: 'date-time' })
  createdAt!: Date;
}

export class TaskExecutionResponseDto {
  @ApiProperty({ type: String })
  id!: string;

  @ApiProperty({ type: String })
  taskId!: string;

  @ApiProperty({
    enum: [
      'PENDING',
      'RUNNING',
      'SUCCESS',
      'FAILED',
      'TIMED_OUT',
      'CANCELED',
      'CANCELLED',
    ],
  })
  status!:
    | 'PENDING'
    | 'RUNNING'
    | 'SUCCESS'
    | 'FAILED'
    | 'TIMED_OUT'
    | 'CANCELED'
    | 'CANCELLED';

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  startedAt!: Date | null;

  @ApiProperty({ type: String, format: 'date-time', nullable: true })
  finishedAt!: Date | null;

  @ApiProperty({ type: String, nullable: true })
  errorCode!: string | null;

  @ApiProperty({ type: String, nullable: true })
  errorMessage!: string | null;

  @ApiProperty({ type: Object, nullable: true })
  result!: unknown | null;

  @ApiProperty({ type: () => [TaskLogResponseDto], required: false })
  logs?: TaskLogResponseDto[];
}

export class MonitoredTaskResponseDto extends ScheduleTaskResponseDto {
  @ApiProperty({ type: () => [TaskExecutionResponseDto] })
  executions!: TaskExecutionResponseDto[];
}

export class RecentTaskExecutionResponseDto extends TaskExecutionResponseDto {
  @ApiProperty({ type: () => ScheduleTaskResponseDto })
  task!: ScheduleTaskResponseDto;
}

export class MonitoringSnapshotResponseDto {
  @ApiProperty({ type: () => [MonitoredTaskResponseDto] })
  runningTasks!: MonitoredTaskResponseDto[];

  @ApiProperty({ type: () => [MonitoredTaskResponseDto] })
  failedTasks!: MonitoredTaskResponseDto[];

  @ApiProperty({ type: () => [RecentTaskExecutionResponseDto] })
  recentExecutions!: RecentTaskExecutionResponseDto[];
}
