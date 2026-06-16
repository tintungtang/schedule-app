import { HttpErrorResponse } from '@angular/common/http';
import { TimeoutError } from 'rxjs';

import { ApiError } from '../models/schedule-task.model';

export type ApiClientErrorKind = 'api' | 'http' | 'timeout' | 'network';

export interface ApiClientErrorOptions {
  kind: ApiClientErrorKind;
  message: string;
  status?: number;
  code?: string;
  details?: unknown;
  correlationId?: string;
  cause?: unknown;
}

export class ApiClientError extends Error {
  readonly kind: ApiClientErrorKind;
  readonly status?: number;
  readonly code?: string;
  readonly details?: unknown;
  readonly correlationId?: string;
  readonly cause?: unknown;

  constructor(options: ApiClientErrorOptions) {
    super(options.message);
    this.name = 'ApiClientError';
    this.kind = options.kind;
    this.status = options.status;
    this.code = options.code;
    this.details = options.details;
    this.correlationId = options.correlationId;
    this.cause = options.cause;
  }
}

export function toApiClientError(error: unknown): ApiClientError {
  if (error instanceof ApiClientError) {
    return error;
  }

  if (error instanceof TimeoutError) {
    return new ApiClientError({
      kind: 'timeout',
      code: 'REQUEST_TIMEOUT',
      message: 'The request timed out.',
      cause: error,
    });
  }

  if (error instanceof HttpErrorResponse) {
    const apiError = readApiError(error.error);
    const correlationId = readCorrelationId(error.error);

    if (apiError) {
      return new ApiClientError({
        kind: 'api',
        status: error.status,
        code: apiError.code,
        message: apiError.message,
        details: apiError.details,
        correlationId,
        cause: error,
      });
    }

    return new ApiClientError({
      kind: error.status === 0 ? 'network' : 'http',
      status: error.status,
      code: error.status === 0 ? 'NETWORK_ERROR' : `HTTP_${error.status}`,
      message:
        error.status === 0
          ? 'Unable to reach the API.'
          : error.message || 'The API request failed.',
      correlationId,
      cause: error,
    });
  }

  return new ApiClientError({
    kind: 'http',
    code: 'UNKNOWN_API_ERROR',
    message: 'The API request failed.',
    cause: error,
  });
}

function readApiError(value: unknown): ApiError | null {
  if (!isRecord(value)) {
    return null;
  }

  const error = value['error'];

  if (!isRecord(error)) {
    return null;
  }

  const code = error['code'];
  const message = error['message'];

  if (typeof code !== 'string' || typeof message !== 'string') {
    return null;
  }

  return {
    code,
    message,
    details: error['details'],
  };
}

function readCorrelationId(value: unknown): string | undefined {
  if (!isRecord(value)) {
    return undefined;
  }

  const correlationId = value['correlationId'];

  return typeof correlationId === 'string' ? correlationId : undefined;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
