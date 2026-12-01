import {HttpErrorResponse, HttpInterceptorFn} from '@angular/common/http';
import {inject} from '@angular/core';
import {catchError, throwError} from 'rxjs';
import {AUTH_ADAPTER} from './auth-adapter';

/**
 * Signs every request through the app's `AuthAdapter`, and reports a
 * rejected session back to it, unless the adapter says the failure belongs
 * to someone else.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const adapter = inject(AUTH_ADAPTER);

  return next(adapter.decorateRequest(req)).pipe(
    catchError((error: unknown) => {
      const status = error instanceof HttpErrorResponse ? error.status : undefined;
      if ((status === 401 || status === 403) && !adapter.isForeignAuthFailure?.(req)) {
        adapter.sessionExpired();
      }
      return throwError(() => error);
    }),
  );
};
