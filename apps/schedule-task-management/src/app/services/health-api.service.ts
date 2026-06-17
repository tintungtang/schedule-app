import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError, timeout } from 'rxjs';

import { HealthApi } from '../api/generated';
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
  private readonly healthApi = inject(HealthApi);

  health(): Observable<HealthCheckResponse> {
    return this.request(this.healthApi.health());
  }

  ready(): Observable<ReadinessCheckResponse> {
    return this.request(this.healthApi.ready());
  }

  private request<T>(source: Observable<T>): Observable<T> {
    return source.pipe(
      timeout({ first: REQUEST_TIMEOUT_MS }),
      catchError((error: unknown) => throwError(() => toApiClientError(error))),
    );
  }
}
