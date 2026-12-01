import {HttpRequest} from '@angular/common/http';
import {InjectionToken, Signal} from '@angular/core';
import {Observable} from 'rxjs';

/**
 * How an app authenticates, as far as the shared library needs to know.
 *
 * The library holds no auth strategy: EHR signs requests with a JWT bearer
 * token, IIS relies on a cookie session. Each app implements this contract
 * and provides it with `provideSandboxCore`. Logging in stays in the app,
 * since the two login flows have nothing in common.
 */
export interface AuthAdapter {
  /**
   * Resolves the session if it is not known yet (for instance after a page
   * reload) and emits once whether the user is signed in.
   */
  ensureSession(): Observable<boolean>;

  /** Adds this app's credentials to an outgoing request. */
  decorateRequest(req: HttpRequest<unknown>): HttpRequest<unknown>;

  /** Called when the backend rejects this app's own session (401 or 403). */
  sessionExpired(): void;

  /**
   * True when a 401/403 on this request does not mean the app's session
   * ended: the session probe itself, or calls proxied to a remote registry
   * whose own credentials were rejected. Defaults to false for every request.
   */
  isForeignAuthFailure?(req: HttpRequest<unknown>): boolean;

  /** Name of the signed-in user, shown in the topbar; null when signed out. */
  readonly username: Signal<string | null>;

  /** Ends the session (the topbar's Logout button). */
  logout(): void;
}

export const AUTH_ADAPTER = new InjectionToken<AuthAdapter>('AUTH_ADAPTER');
