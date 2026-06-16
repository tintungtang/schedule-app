import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'node:async_hooks';

type RequestContext = {
  correlationId: string;
};

@Injectable()
export class RequestContextService {
  private static readonly storage = new AsyncLocalStorage<RequestContext>();

  run<T>(correlationId: string, callback: () => T): T {
    return RequestContextService.storage.run({ correlationId }, callback);
  }

  getCorrelationId() {
    return RequestContextService.storage.getStore()?.correlationId;
  }
}
