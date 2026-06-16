import { LoggerService } from '@nestjs/common';

import { RequestContextService } from './request-context.service';

type LogLevel = 'log' | 'error' | 'warn' | 'debug' | 'verbose';

export class StructuredLogger implements LoggerService {
  private readonly requestContext = new RequestContextService();

  log(message: unknown, ...optionalParams: unknown[]) {
    this.write('log', message, optionalParams);
  }

  error(message: unknown, ...optionalParams: unknown[]) {
    this.write('error', message, optionalParams);
  }

  warn(message: unknown, ...optionalParams: unknown[]) {
    this.write('warn', message, optionalParams);
  }

  debug(message: unknown, ...optionalParams: unknown[]) {
    this.write('debug', message, optionalParams);
  }

  verbose(message: unknown, ...optionalParams: unknown[]) {
    this.write('verbose', message, optionalParams);
  }

  private write(level: LogLevel, message: unknown, optionalParams: unknown[]) {
    const { context, trace, data } = this.resolveOptionalParams(optionalParams);
    const output = {
      timestamp: new Date().toISOString(),
      level,
      message: this.resolveMessage(message),
      ...(context ? { context } : {}),
      ...(trace ? { trace } : {}),
      ...(this.requestContext.getCorrelationId()
        ? { correlationId: this.requestContext.getCorrelationId() }
        : {}),
      ...(data.length > 0 ? { data } : {}),
      ...(this.isRecord(message) ? message : {}),
    };

    const line = `${JSON.stringify(output)}\n`;

    if (level === 'error') {
      process.stderr.write(line);
      return;
    }

    process.stdout.write(line);
  }

  private resolveOptionalParams(optionalParams: unknown[]) {
    const [first, second, ...rest] = optionalParams;
    const trace =
      typeof first === 'string' && typeof second === 'string'
        ? first
        : undefined;
    const context =
      typeof second === 'string'
        ? second
        : typeof first === 'string'
          ? first
          : undefined;
    const data = [
      ...(trace || context ? [] : first === undefined ? [] : [first]),
      ...(second === undefined || typeof second === 'string' ? [] : [second]),
      ...rest,
    ];

    return { context, trace, data };
  }

  private resolveMessage(message: unknown) {
    if (typeof message === 'string') {
      return message;
    }

    if (message instanceof Error) {
      return message.message;
    }

    if (this.isRecord(message) && typeof message.message === 'string') {
      return message.message;
    }

    return 'Application log';
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
