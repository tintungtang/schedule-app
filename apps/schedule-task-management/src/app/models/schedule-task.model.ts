import {
  type CreateScheduleTaskDto,
  type IdempotentScheduleResponseMetaDto,
  type IdempotentScheduleTaskEnvelopeDto,
  type ListSchedulesResponseMetaDto,
  type MonitoredTaskResponseDto,
  type MonitoringSnapshotEnvelopeDto,
  type MonitoringSnapshotResponseDto,
  type PaginationMetaDto,
  type PushScheduleTaskDto,
  type RecentTaskExecutionResponseDto,
  type ScheduleTaskEnvelopeDto,
  type ScheduleTaskListEnvelopeDto,
  type ScheduleTaskResponseDto,
  ScheduleTaskResponseDtoTypeEnum,
  ScheduleTaskResponseDtoStatusEnum,
  type TaskExecutionResponseDto,
  TaskExecutionResponseDtoStatusEnum,
  TaskLogResponseDtoLevelEnum,
  type TaskLogResponseDto,
} from '../api/generated';
import type { FindAllRequestParams } from '../api/generated/api/schedules.api';

export const TaskType = ScheduleTaskResponseDtoTypeEnum;
export type TaskType = ScheduleTaskResponseDtoTypeEnum;

export const TaskStatus = ScheduleTaskResponseDtoStatusEnum;
export type TaskStatus = ScheduleTaskResponseDtoStatusEnum;

export const ExecutionStatus = TaskExecutionResponseDtoStatusEnum;
export type ExecutionStatus = TaskExecutionResponseDtoStatusEnum;

export const TaskLogLevel = TaskLogResponseDtoLevelEnum;
export type TaskLogLevel = TaskLogResponseDtoLevelEnum;

export type ApiJsonValue =
  | string
  | number
  | boolean
  | null
  | ApiJsonValue[]
  | { [key: string]: ApiJsonValue };

export type ApiJsonObject = { [key: string]: ApiJsonValue };

export type ScheduleTask = Omit<
  ScheduleTaskResponseDto,
  'cronExpr' | 'idempotencyKey' | 'scheduleAt'
> & {
  cronExpr?: string | null;
  idempotencyKey?: string | null;
  scheduleAt?: string | null;
  executions?: TaskExecution[];
  logs?: TaskLog[];
};

export type TaskExecution = TaskExecutionResponseDto;

export type MonitoredTask = MonitoredTaskResponseDto;

export type RecentTaskExecution = RecentTaskExecutionResponseDto;

export type MonitoringSnapshot = MonitoringSnapshotResponseDto;

export type TaskLog = TaskLogResponseDto;

export type CreateScheduleRequest = Omit<CreateScheduleTaskDto, 'payload' | 'type'> & {
  type: TaskType;
  payload: ApiJsonObject;
};

export type PushScheduleRequest = Omit<PushScheduleTaskDto, 'payload' | 'type'> & {
  type: TaskType;
  payload: ApiJsonObject;
};

export type CreateScheduleTaskRequest = CreateScheduleRequest;

export type PushScheduleTaskRequest = PushScheduleRequest;

export type ScheduleTaskSortBy = NonNullable<FindAllRequestParams['sortBy']>;

export type ListSchedulesRequest = Omit<
  FindAllRequestParams,
  'page' | 'pageSize'
> & {
  page: number;
  pageSize: number;
};

export type PaginationMeta = PaginationMetaDto;

export type ListSchedulesResponseMeta = ListSchedulesResponseMetaDto;

export interface GetScheduleRequest {
  id: string;
}

export interface CancelScheduleRequest {
  id: string;
}

export interface ApiError {
  code: string;
  message: string;
  details?: unknown;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: ApiError;
  meta?: Record<string, unknown>;
  correlationId?: string;
}

export type IdempotentScheduleResponseMeta =
  IdempotentScheduleResponseMetaDto;

export type ScheduleResponse = Omit<ScheduleTaskEnvelopeDto, 'data'> & {
  data?: ScheduleTask;
};

export type CreateScheduleTaskResponse = Omit<
  IdempotentScheduleTaskEnvelopeDto,
  'data'
> & {
  data?: ScheduleTask;
};

export type PushScheduleTaskResponse = CreateScheduleTaskResponse;

export type ListSchedulesResponse = Omit<ScheduleTaskListEnvelopeDto, 'data'> & {
  data?: ScheduleTask[];
};

export type GetScheduleResponse = ScheduleResponse;

export type CancelScheduleResponse = ScheduleResponse;

export type MonitoringSnapshotResponse = MonitoringSnapshotEnvelopeDto;
