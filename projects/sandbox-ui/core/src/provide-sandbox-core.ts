import {EnvironmentProviders, makeEnvironmentProviders, Type} from '@angular/core';
import {AUTH_ADAPTER, AuthAdapter} from './auth-adapter';
import {LOGIN_PATH} from './auth.guard';
import {ERROR_TOAST_OPTIONS, ErrorToastOptions} from './error-toast';

export interface SandboxCoreConfig {
  /** The app's auth strategy, created by injection so it can use the app's services. */
  auth: Type<AuthAdapter>;
  /** Overrides for the error toasts. */
  errorToast?: ErrorToastOptions;
  /** Login route for `authGuard`. Default: `/login`. */
  loginPath?: string;
}

/**
 * Provides what `/core` needs. Register the interceptors separately, in the
 * order the app wants:
 *
 *     provideHttpClient(withInterceptors([authInterceptor, errorInterceptor]))
 */
export function provideSandboxCore(config: SandboxCoreConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    {provide: AUTH_ADAPTER, useClass: config.auth},
    {provide: ERROR_TOAST_OPTIONS, useValue: config.errorToast ?? {}},
    ...(config.loginPath ? [{provide: LOGIN_PATH, useValue: config.loginPath}] : []),
  ]);
}
