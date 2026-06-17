export enum TaskType {
  FILE_READ = 'FILE_READ',
  FILE_IMPORT = 'FILE_IMPORT',
  FORM_FILL = 'FORM_FILL',
  EMAIL = 'EMAIL',
}

export enum TaskStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  RETRYING = 'RETRYING',
  CANCELED = 'CANCELED',
  CANCELLED = 'CANCELLED',
}

export enum ExecutionStatus {
  PENDING = 'PENDING',
  RUNNING = 'RUNNING',
  SUCCESS = 'SUCCESS',
  FAILED = 'FAILED',
  TIMED_OUT = 'TIMED_OUT',
  CANCELED = 'CANCELED',
  CANCELLED = 'CANCELLED',
}

export enum TaskLogLevel {
  DEBUG = 'DEBUG',
  INFO = 'INFO',
  WARN = 'WARN',
  ERROR = 'ERROR',
}

export type ApiJsonValue =
  | string
  | number
  | boolean
  | null
  | ApiJsonValue[]
  | { [key: string]: ApiJsonValue };

export type ApiJsonObject = { [key: string]: ApiJsonValue };

export interface ScheduleTask {
  id: string;
  type: TaskType;
  status: TaskStatus;
  payload: ApiJsonObject;
  scheduleAt: string | null;
  cronExpr: string | null;
  idempotencyKey: string | null;
  retryCount: number;
  maxRetry: number;
  retryDelaySeconds: number;
  timeoutSeconds: number;
  createdAt: string;
  updatedAt: string;
  executions?: TaskExecution[];
  logs?: TaskLog[];
}

export interface TaskExecution {
  id: string;
  taskId: string;
  status: ExecutionStatus;
  startedAt: string | null;
  finishedAt: string | null;
  errorCode: string | null;
  errorMessage: string | null;
  result: ApiJsonObject | null;
  logs?: TaskLog[];
}

export interface MonitoredTask extends ScheduleTask {
  executions: TaskExecution[];
}

export interface RecentTaskExecution extends TaskExecution {
  task: ScheduleTask;
}

export interface MonitoringSnapshot {
  runningTasks: MonitoredTask[];
  failedTasks: MonitoredTask[];
  recentExecutions: RecentTaskExecution[];
}

export interface TaskLog {
  id: string;
  taskId: string;
  executionId: string | null;
  correlationId: string | null;
  message: string;
  level: TaskLogLevel;
  createdAt: string;
}

export interface CreateScheduleRequest {
  type: TaskType;
  payload: ApiJsonObject;
  scheduleAt?: string;
  cronExpr?: string;
  idempotencyKey?: string;
  retryCount?: number;
  maxRetry?: number;
  retryDelaySeconds?: number;
  timeoutSeconds?: number;
}

export interface PushScheduleRequest {
  type: TaskType;
  payload: ApiJsonObject;
  idempotencyKey?: string;
  maxRetry?: number;
  retryDelaySeconds?: number;
  timeoutSeconds?: number;
}

export type CreateScheduleTaskRequest = CreateScheduleRequest;

export type PushScheduleTaskRequest = PushScheduleRequest;

export type ScheduleTaskSortBy =
  | 'id'
  | 'type'
  | 'status'
  | 'scheduleAt'
  | 'retryCount'
  | 'createdAt';

export interface ListSchedulesRequest {
  page: number;
  pageSize: number;
  search?: string;
  status?: TaskStatus;
  type?: TaskType;
  sortBy?: ScheduleTaskSortBy;
  sortDirection?: 'asc' | 'desc';
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface ListSchedulesResponseMeta {
  pagination: PaginationMeta;
}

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

export interface IdempotentScheduleResponseMeta {
  idempotentReplay: boolean;
}

export type ScheduleResponse = ApiResponse<ScheduleTask>;

export type CreateScheduleTaskResponse = ScheduleResponse & {
  meta?: IdempotentScheduleResponseMeta;
};

export type PushScheduleTaskResponse = ScheduleResponse & {
  meta?: IdempotentScheduleResponseMeta;
};

export type ListSchedulesResponse = ApiResponse<ScheduleTask[]> & {
  meta?: ListSchedulesResponseMeta;
};

export type GetScheduleResponse = ScheduleResponse;

export type CancelScheduleResponse = ScheduleResponse;

export type MonitoringSnapshotResponse = ApiResponse<MonitoringSnapshot>;
