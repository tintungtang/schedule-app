import {
  ApplicationConfig,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import {
  provideHttpClient,
  withFetch,
  withInterceptors,
} from '@angular/common/http';
import { provideRouter } from '@angular/router';
import { appRoutes } from './app.routes';
import { apiPrefixInterceptor } from './core/api-prefix.interceptor';
import { CorrelationInterceptor } from './core/correlation.interceptor';
import { ErrorInterceptor } from './core/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(
      withFetch(),
      withInterceptors([
        apiPrefixInterceptor,
        CorrelationInterceptor,
        ErrorInterceptor,
      ]),
    ),
    provideRouter(appRoutes),
  ],
};
