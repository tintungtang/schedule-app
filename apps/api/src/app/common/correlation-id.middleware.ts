import { Inject, Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { NextFunction, Request, Response } from 'express';

import { RequestContextService } from './request-context.service';
import { StructuredLogger } from './structured-logger.service';

type RequestWithCorrelationId = Request & {
  correlationId?: string;
};

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  private readonly logger = new StructuredLogger();

  constructor(
    @Inject(RequestContextService)
    private readonly requestContext: RequestContextService,
  ) {}

  use(
    request: RequestWithCorrelationId,
    response: Response,
    next: NextFunction,
  ) {
    const correlationId = this.resolveCorrelationId(request);

    request.correlationId = correlationId;
    response.setHeader('x-correlation-id', correlationId);

    this.requestContext.run(correlationId, () => {
      const startedAt = Date.now();

      response.on('finish', () => {
        this.logger.log({
          message: 'HTTP request completed',
          method: request.method,
          path: request.originalUrl,
          statusCode: response.statusCode,
          durationMs: Date.now() - startedAt,
          correlationId,
        });
      });

      next();
    });
  }

  private resolveCorrelationId(request: Request) {
    const header = request.header('x-correlation-id');

    return header && header.trim().length > 0 ? header : randomUUID();
  }
}
