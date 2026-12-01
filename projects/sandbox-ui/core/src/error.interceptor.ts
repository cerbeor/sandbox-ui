import {HttpErrorResponse, HttpInterceptorFn} from '@angular/common/http';
import {inject} from '@angular/core';
import {MessageService} from 'primeng/api';
import {catchError, throwError} from 'rxjs';
import {DEFAULT_ERROR_TOAST_OPTIONS, ERROR_TOAST_OPTIONS, GLOBAL_ERROR_TOAST_KEY} from './error-toast';

/**
 * Shows any failed request as a PrimeNG toast, then rethrows so callers can
 * still handle it. The response body travels in the toast's `data`, for a
 * template that shows the full payload.
 */
export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const messages = inject(MessageService);
  const options = {
    ...DEFAULT_ERROR_TOAST_OPTIONS,
    ...inject(ERROR_TOAST_OPTIONS, {optional: true}),
  };

  return next(req).pipe(
    catchError((error: unknown) => {
      if (error instanceof HttpErrorResponse && !options.silent(req)) {
        const body = (error.error ?? {}) as {message?: string};
        messages.add({
          key: GLOBAL_ERROR_TOAST_KEY,
          severity: 'error',
          summary: body.message ?? (error.statusText || 'Server error'),
          detail: options.detail(error, req),
          data: error.error ?? {},
          sticky: options.sticky,
          life: options.sticky ? 0 : options.life,
        });
      }
      return throwError(() => error);
    }),
  );
};
