export type TaskStatus =
  | 'PENDING'
  | 'RUNNING'
  | 'RETRYING'
  | 'SUCCESS'
  | 'FAILED'
  | 'CANCELED';

export type TaskType = 'FILE_READ' | 'FILE_IMPORT' | 'FORM_FILL' | 'EMAIL';

export interface ScheduleTask {
  id: string;
  type: TaskType;
  status: TaskStatus;
  payload: Record<string, unknown>;
  scheduleAt: string | null;
  cronExpr: string | null;
  idempotencyKey: string | null;
  retryCount: number;
  maxRetry: number;
  retryDelaySeconds: number;
  timeoutSeconds: number;
  createdAt: string;
  updatedAt: string;
}

export interface CreateScheduleTaskRequest {
  type: TaskType;
  payload: Record<string, unknown>;
  scheduleAt?: string;
  cronExpr?: string;
  idempotencyKey?: string;
  maxRetry?: number;
  retryDelaySeconds?: number;
  timeoutSeconds?: number;
}

export interface ApiResponse<T> {
  success: boolean;
  data?: T;
  error?: {
    code: string;
    message: string;
  };
  meta?: Record<string, unknown>;
  correlationId?: string;
}
