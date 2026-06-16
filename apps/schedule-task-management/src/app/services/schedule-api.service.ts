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
  GetScheduleResponse,
  ListSchedulesResponse,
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

  listSchedules(): Observable<ListSchedulesResponse> {
    return this.request(this.http.get<ListSchedulesResponse>('/schedules'));
  }

  getSchedule(request: GetScheduleRequest): Observable<GetScheduleResponse> {
    return this.request(
      this.http.get<GetScheduleResponse>(`/schedules/${request.id}`),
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
}
