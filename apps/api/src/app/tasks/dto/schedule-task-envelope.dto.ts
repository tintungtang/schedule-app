import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

import { ApiResponseDto } from './api-response.dto';
import { MonitoringSnapshotResponseDto } from './monitoring-snapshot-response.dto';
import { ScheduleTaskResponseDto } from './schedule-task-response.dto';

export class PaginationMetaDto {
  @ApiProperty({ type: Number, example: 1 })
  page!: number;

  @ApiProperty({ type: Number, example: 10 })
  pageSize!: number;

  @ApiProperty({ type: Number, example: 42 })
  total!: number;

  @ApiProperty({ type: Number, example: 5 })
  totalPages!: number;
}

export class IdempotentScheduleResponseMetaDto {
  [key: string]: unknown;

  @ApiProperty({ type: Boolean })
  idempotentReplay!: boolean;
}

export class ListSchedulesResponseMetaDto {
  [key: string]: unknown;

  @ApiProperty({ type: () => PaginationMetaDto })
  pagination!: PaginationMetaDto;
}

export class ScheduleTaskEnvelopeDto extends ApiResponseDto<ScheduleTaskResponseDto> {
  @ApiProperty({ type: Boolean })
  success!: boolean;

  @ApiProperty({ type: () => ScheduleTaskResponseDto })
  data!: ScheduleTaskResponseDto;
}

export class IdempotentScheduleTaskEnvelopeDto extends ScheduleTaskEnvelopeDto {
  @ApiPropertyOptional({ type: () => IdempotentScheduleResponseMetaDto })
  meta?: IdempotentScheduleResponseMetaDto;
}

export class ScheduleTaskListEnvelopeDto extends ApiResponseDto<
  ScheduleTaskResponseDto[]
> {
  @ApiProperty({ type: Boolean })
  success!: boolean;

  @ApiProperty({ type: () => [ScheduleTaskResponseDto] })
  data!: ScheduleTaskResponseDto[];

  @ApiPropertyOptional({ type: () => ListSchedulesResponseMetaDto })
  meta?: ListSchedulesResponseMetaDto;
}

export class MonitoringSnapshotEnvelopeDto extends ApiResponseDto<MonitoringSnapshotResponseDto> {
  @ApiProperty({ type: Boolean })
  success!: boolean;

  @ApiProperty({ type: () => MonitoringSnapshotResponseDto })
  data!: MonitoringSnapshotResponseDto;
}
