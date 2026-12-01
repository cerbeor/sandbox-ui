import {HttpErrorResponse, HttpRequest} from '@angular/common/http';
import {InjectionToken} from '@angular/core';

/** Toast key the error interceptor uses; render a `<p-toast key="globalError">` to show them. */
export const GLOBAL_ERROR_TOAST_KEY = 'globalError';

/** How `errorInterceptor` reports failed requests. Every field is optional. */
export interface ErrorToastOptions {
  /** Requests whose failures the caller reports itself, so no toast is shown. */
  silent?: (req: HttpRequest<unknown>) => boolean;
  /** Keep the toast until it is closed. Default: false. */
  sticky?: boolean;
  /** How long a non-sticky toast stays, in milliseconds. Default: 6000. */
  life?: number;
  /** Second line of the toast. Default: "<status> – <url>". */
  detail?: (error: HttpErrorResponse, req: HttpRequest<unknown>) => string;
}

export const ERROR_TOAST_OPTIONS = new InjectionToken<ErrorToastOptions>('ERROR_TOAST_OPTIONS');

export const DEFAULT_ERROR_TOAST_OPTIONS: Required<ErrorToastOptions> = {
  silent: () => false,
  sticky: false,
  life: 6000,
  detail: (error, req) => `${error.status} – ${req.url}`,
};
