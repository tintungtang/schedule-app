import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { ApiClientError } from '../services/api-client-error';
import { NotificationService } from '../shared/notification.service';
import { ErrorInterceptor } from './error.interceptor';

describe('ErrorInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;
  let notifications: { error: ReturnType<typeof vi.fn> };

  beforeEach(() => {
    notifications = { error: vi.fn() };

    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([ErrorInterceptor])),
        provideHttpClientTesting(),
        { provide: NotificationService, useValue: notifications },
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('maps handled HTTP statuses and shows a toast notification', () => {
    let capturedError: unknown;

    http.get('/missing').subscribe({
      error: (error: unknown) => {
        capturedError = error;
      },
    });

    const request = httpTesting.expectOne('/missing');

    request.flush(
      {},
      {
        status: 404,
        statusText: 'Not Found',
        headers: { 'x-correlation-id': 'correlation-1' },
      },
    );

    expect(capturedError).toBeInstanceOf(ApiClientError);
    expect(capturedError).toMatchObject({
      status: 404,
      code: 'NOT_FOUND',
      message: 'The requested resource was not found.',
      correlationId: 'correlation-1',
    });
    expect(notifications.error).toHaveBeenCalledWith(
      'The requested resource was not found.',
    );
  });
});
