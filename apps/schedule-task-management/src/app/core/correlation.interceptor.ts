import { HttpInterceptorFn } from '@angular/common/http';

const CORRELATION_ID_HEADER = 'x-correlation-id';
const REQUEST_TIMESTAMP_HEADER = 'x-request-timestamp';

export const CorrelationInterceptor: HttpInterceptorFn = (request, next) =>
  next(
    request.clone({
      setHeaders: {
        [CORRELATION_ID_HEADER]: createCorrelationId(),
        [REQUEST_TIMESTAMP_HEADER]: new Date().toISOString(),
      },
    }),
  );

function createCorrelationId() {
  return globalThis.crypto?.randomUUID?.() ?? fallbackCorrelationId();
}

function fallbackCorrelationId() {
  return `cid-${Date.now().toString(36)}-${Math.random()
    .toString(36)
    .slice(2, 10)}`;
}
