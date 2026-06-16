import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError, timeout } from 'rxjs';

import {
  HealthCheckResponse,
  ReadinessCheckResponse,
} from '../models/health.model';
import { toApiClientError } from './api-client-error';

const REQUEST_TIMEOUT_MS = 5_000;

@Injectable({
  providedIn: 'root',
})
export class HealthApiService {
  private readonly http = inject(HttpClient);

  health(): Observable<HealthCheckResponse> {
    return this.request(this.http.get<HealthCheckResponse>('/health'));
  }

  ready(): Observable<ReadinessCheckResponse> {
    return this.request(this.http.get<ReadinessCheckResponse>('/ready'));
  }

  private request<T>(source: Observable<T>): Observable<T> {
    return source.pipe(
      timeout({ first: REQUEST_TIMEOUT_MS }),
      catchError((error: unknown) => throwError(() => toApiClientError(error))),
    );
  }
}
