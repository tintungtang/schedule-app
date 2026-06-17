import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { CorrelationInterceptor } from './correlation.interceptor';

describe('CorrelationInterceptor', () => {
  let http: HttpClient;
  let httpTesting: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([CorrelationInterceptor])),
        provideHttpClientTesting(),
      ],
    });

    http = TestBed.inject(HttpClient);
    httpTesting = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpTesting.verify();
  });

  it('adds a correlation id and request timestamp to outgoing requests', () => {
    http.get('/schedules').subscribe();

    const request = httpTesting.expectOne('/schedules');
    const correlationId = request.request.headers.get('x-correlation-id');
    const timestamp = request.request.headers.get('x-request-timestamp');

    expect(correlationId).toBeTruthy();
    expect(timestamp).toBeTruthy();
    expect(new Date(timestamp ?? '').toString()).not.toBe('Invalid Date');

    request.flush({ success: true, data: [] });
  });
});
