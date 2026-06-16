import {
  CallHandler,
  ExecutionContext,
  Inject,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, map } from 'rxjs';

import { RequestContextService } from './request-context.service';

@Injectable()
export class CorrelationIdInterceptor implements NestInterceptor {
  constructor(
    @Inject(RequestContextService)
    private readonly requestContext: RequestContextService,
  ) {}

  intercept(
    _context: ExecutionContext,
    next: CallHandler,
  ): Observable<unknown> {
    return next.handle().pipe(
      map((body) => {
        const correlationId = this.requestContext.getCorrelationId();

        if (!correlationId || !this.isRecord(body) || 'correlationId' in body) {
          return body;
        }

        return {
          ...body,
          correlationId,
        };
      }),
    );
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
