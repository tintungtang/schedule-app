import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, map, Observable, throwError, timeout } from 'rxjs';

import {
  ApiResponse,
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
  private readonly http = inject(HttpClient);

  createSchedule(
    request: CreateScheduleTaskRequest,
  ): Observable<CreateScheduleTaskResponse> {
    return this.request(
      this.http.post<CreateScheduleTaskResponse>('/schedules', request),
    );
  }

  pushSchedule(
    request: PushScheduleTaskRequest,
  ): Observable<PushScheduleTaskResponse> {
    return this.request(
      this.http.post<PushScheduleTaskResponse>('/schedules/push', request),
    );
  }

  listSchedules(
    request: ListSchedulesRequest,
  ): Observable<ListSchedulesResponse> {
    return this.request(
      this.http.get<ListSchedulesResponse>('/schedules', {
        params: this.cleanParams({
          page: request.page,
          pageSize: request.pageSize,
          search: request.search,
          status: request.status,
          type: request.type,
          sortBy: request.sortBy,
          sortDirection: request.sortDirection,
        }),
      }),
    );
  }

  getSchedule(request: GetScheduleRequest): Observable<GetScheduleResponse> {
    return this.request(
      this.http.get<GetScheduleResponse>(`/schedules/${request.id}`),
    );
  }

  getMonitoringSnapshot(): Observable<MonitoringSnapshotResponse> {
    return this.request(
      this.http.get<MonitoringSnapshotResponse>('/schedules/monitoring'),
    );
  }

  cancelSchedule(
    request: CancelScheduleRequest,
  ): Observable<CancelScheduleResponse> {
    return this.request(
      this.http.patch<CancelScheduleResponse>(
        `/schedules/${request.id}/cancel`,
        {},
      ),
    );
  }

  private request<T extends ApiResponse<unknown>>(source: Observable<T>) {
    return source.pipe(
      timeout({ first: REQUEST_TIMEOUT_MS }),
      map((response) => this.assertSuccessfulResponse(response)),
      catchError((error: unknown) => throwError(() => toApiClientError(error))),
    );
  }

  private assertSuccessfulResponse<T extends ApiResponse<unknown>>(
    response: T,
  ): T {
    if (response.success) {
      return response;
    }

    throw new ApiClientError({
      kind: 'api',
      code: response.error?.code ?? 'API_ERROR',
      message: response.error?.message ?? 'The API request failed.',
      details: response.error?.details,
      correlationId: response.correlationId,
    });
  }

  private cleanParams(params: Record<string, string | number | undefined>) {
    return Object.fromEntries(
      Object.entries(params)
        .filter(([, value]) => value !== undefined && value !== '')
        .map(([key, value]) => [key, String(value)]),
    );
  }
}
