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
    const correlationId =
      readCorrelationId(error.error) ??
      error.headers.get('x-correlation-id') ??
      undefined;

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
      code: mapHttpStatusToCode(error.status),
      message: mapHttpStatusToMessage(error.status, error.message),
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

function mapHttpStatusToCode(status: number) {
  switch (status) {
    case 0:
      return 'NETWORK_ERROR';
    case 400:
      return 'BAD_REQUEST';
    case 404:
      return 'NOT_FOUND';
    case 409:
      return 'CONFLICT';
    case 500:
      return 'INTERNAL_SERVER_ERROR';
    default:
      return `HTTP_${status}`;
  }
}

function mapHttpStatusToMessage(status: number, fallbackMessage?: string) {
  switch (status) {
    case 0:
      return 'Unable to reach the API.';
    case 400:
      return 'Please check your request and try again.';
    case 404:
      return 'The requested resource was not found.';
    case 409:
      return 'This request conflicts with the current data.';
    case 500:
      return 'Something went wrong on the server. Please try again later.';
    default:
      return fallbackMessage || 'The API request failed.';
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
