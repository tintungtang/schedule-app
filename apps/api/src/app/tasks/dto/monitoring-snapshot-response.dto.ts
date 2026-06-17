import { ApiProperty } from '@nestjs/swagger';

import { ScheduleTaskResponseDto } from './schedule-task-response.dto';

export class TaskLogResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
  taskId!: string;

  @ApiProperty({ nullable: true })
  executionId!: string | null;

  @ApiProperty({ nullable: true })
  correlationId!: string | null;

  @ApiProperty()
  message!: string;

  @ApiProperty({
    enum: ['DEBUG', 'INFO', 'WARN', 'ERROR'],
    example: 'INFO',
  })
  level!: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';

  @ApiProperty()
  createdAt!: Date;
}

export class TaskExecutionResponseDto {
  @ApiProperty()
  id!: string;

  @ApiProperty()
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

  @ApiProperty({ nullable: true })
  startedAt!: Date | null;

  @ApiProperty({ nullable: true })
  finishedAt!: Date | null;

  @ApiProperty({ nullable: true })
  errorCode!: string | null;

  @ApiProperty({ nullable: true })
  errorMessage!: string | null;

  @ApiProperty({ nullable: true })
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
