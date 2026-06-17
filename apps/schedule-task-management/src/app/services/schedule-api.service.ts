import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, throwError, timeout } from 'rxjs';

import {
  type CreateScheduleTaskDto,
  type PushScheduleTaskDto,
  SchedulesApi,
} from '../api/generated';
import {
  CancelScheduleResponse,
  CancelScheduleRequest,
  CreateScheduleTaskRequest,
  CreateScheduleTaskResponse,
  GetScheduleRequest,
  ListSchedulesRequest,
  GetScheduleResponse,
  ListSchedulesResponse,
  MonitoringSnapshotResponse,
  PushScheduleTaskRequest,
  PushScheduleTaskResponse,
} from '../models/schedule-task.model';
import { ApiClientError, toApiClientError } from './api-client-error';

const REQUEST_TIMEOUT_MS = 15_000;

@Injectable({
  providedIn: 'root',
})
export class ScheduleApiService {
  private readonly schedulesApi = inject(SchedulesApi);

  createSchedule(
    request: CreateScheduleTaskRequest,
  ): Observable<CreateScheduleTaskResponse> {
    return this.request(
      this.schedulesApi.create({
        createScheduleTaskDto: request as unknown as CreateScheduleTaskDto,
      }, 'body'),
    );
  }

  pushSchedule(
    request: PushScheduleTaskRequest,
  ): Observable<PushScheduleTaskResponse> {
    return this.request(
      this.schedulesApi.push({
        pushScheduleTaskDto: request as unknown as PushScheduleTaskDto,
      }, 'body'),
    );
  }

  listSchedules(
    request: ListSchedulesRequest,
  ): Observable<ListSchedulesResponse> {
    return this.request(
      this.schedulesApi.findAll({
        page: request.page,
        pageSize: request.pageSize,
        search: request.search,
        status: request.status,
        type: request.type,
        sortBy: request.sortBy,
        sortDirection: request.sortDirection,
      }, 'body'),
    );
  }

  getSchedule(request: GetScheduleRequest): Observable<GetScheduleResponse> {
    return this.request(this.schedulesApi.findOne({ id: request.id }, 'body'));
  }

  getMonitoringSnapshot(): Observable<MonitoringSnapshotResponse> {
    return this.request(this.schedulesApi.monitoring('body'));
  }

  cancelSchedule(
    request: CancelScheduleRequest,
  ): Observable<CancelScheduleResponse> {
    return this.request(this.schedulesApi.cancel({ id: request.id }, 'body'));
  }

  private request<T extends { success: boolean; error?: unknown }>(
    source: Observable<T>,
  ): Observable<T> {
    return source.pipe(
      timeout({ first: REQUEST_TIMEOUT_MS }),
      map((response) => this.assertSuccessfulResponse(response)),
      catchError((error: unknown) => throwError(() => toApiClientError(error))),
    );
  }

  private assertSuccessfulResponse<T extends { success: boolean; error?: unknown }>(
    response: T,
  ): T {
    if (response.success) {
      return response;
    }

    const error = this.readResponseError(response.error);

    throw new ApiClientError({
      kind: 'api',
      code: error?.code ?? 'API_ERROR',
      message: error?.message ?? 'The API request failed.',
      details: error?.details,
      correlationId: this.readCorrelationId(response),
    });
  }

  private readResponseError(error: unknown) {
    if (
      typeof error === 'object' &&
      error !== null &&
      'code' in error &&
      'message' in error &&
      typeof error.code === 'string' &&
      typeof error.message === 'string'
    ) {
      return {
        code: error.code,
        message: error.message,
        details: 'details' in error ? error.details : undefined,
      };
    }

    return null;
  }

  private readCorrelationId(response: unknown) {
    if (
      typeof response === 'object' &&
      response !== null &&
      'correlationId' in response &&
      typeof response.correlationId === 'string'
    ) {
      return response.correlationId;
    }

    return undefined;
  }
}
