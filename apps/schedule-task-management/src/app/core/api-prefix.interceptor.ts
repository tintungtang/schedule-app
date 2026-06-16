import { HttpInterceptorFn } from '@angular/common/http';

const apiPrefix = '/api';

export const apiPrefixInterceptor: HttpInterceptorFn = (request, next) => {
  if (/^https?:\/\//.test(request.url) || request.url.startsWith(apiPrefix)) {
    return next(request);
  }

  return next(
    request.clone({
      url: `${apiPrefix}${request.url.startsWith('/') ? '' : '/'}${request.url}`,
    }),
  );
};
