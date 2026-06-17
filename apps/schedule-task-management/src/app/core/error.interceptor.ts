import { HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { toApiClientError } from '../services/api-client-error';
import { NotificationService } from '../shared/notification.service';

export const ErrorInterceptor: HttpInterceptorFn = (request, next) => {
  const notifications = inject(NotificationService);

  return next(request).pipe(
    catchError((error: unknown) => {
      const clientError = toApiClientError(error);

      notifications.error(clientError.message);

      return throwError(() => clientError);
    }),
  );
};
