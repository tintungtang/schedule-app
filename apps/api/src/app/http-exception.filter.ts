import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import { Request, Response } from 'express';

import { RequestContextService } from './common/request-context.service';
import { StructuredLogger } from './common/structured-logger.service';

type RequestWithCorrelationId = Request & {
  correlationId?: string;
};

@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new StructuredLogger();

  constructor(private readonly requestContext = new RequestContextService()) {}

  catch(exception: unknown, host: ArgumentsHost) {
    const context = host.switchToHttp();
    const request = context.getRequest<RequestWithCorrelationId>();
    const response = context.getResponse<Response>();
    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;
    const exceptionResponse =
      exception instanceof HttpException ? exception.getResponse() : undefined;
    const message = this.resolveMessage(exceptionResponse, exception, status);
    const correlationId =
      this.requestContext.getCorrelationId() ??
      request.correlationId ??
      randomUUID();

    response.setHeader('x-correlation-id', correlationId);

    this.logger.error({
      message: 'HTTP request failed',
      statusCode: status,
      errorCode: this.resolveCode(status),
      errorMessage: message,
      correlationId,
      ...(exception instanceof Error ? { stack: exception.stack } : {}),
    });

    response.status(status).json({
      success: false,
      error: {
        code: this.resolveCode(status),
        message,
      },
      correlationId,
    });
  }

  private resolveMessage(
    exceptionResponse: unknown,
    exception: unknown,
    status: number,
  ) {
    if (status >= 500) {
      return 'Internal server error';
    }

    if (typeof exceptionResponse === 'string') {
      return exceptionResponse;
    }

    if (
      typeof exceptionResponse === 'object' &&
      exceptionResponse !== null &&
      'message' in exceptionResponse
    ) {
      const message = exceptionResponse.message;

      return Array.isArray(message) ? message.join('; ') : String(message);
    }

    return exception instanceof Error
      ? exception.message
      : 'Internal server error';
  }

  private resolveCode(status: number) {
    switch (status) {
      case HttpStatus.BAD_REQUEST:
        return 'BAD_REQUEST';
      case HttpStatus.NOT_FOUND:
        return 'NOT_FOUND';
      case HttpStatus.CONFLICT:
        return 'CONFLICT';
      default:
        return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'REQUEST_FAILED';
    }
  }
}
