import {HttpRequest} from '@angular/common/http';
import {Provider, signal} from '@angular/core';
import {AUTH_ADAPTER, AuthAdapter} from '@cerbeor/sandbox-ui/core';
import {Observable, of} from 'rxjs';

/**
 * An AuthAdapter for specs: signed in as "tester" by default, adds no
 * credentials, and counts what the library asked of it.
 */
export class FakeAuthAdapter implements AuthAdapter {
  /** What ensureSession reports. */
  authenticated = true;
  readonly username = signal<string | null>('tester');
  sessionExpiredCalls = 0;
  logoutCalls = 0;

  ensureSession(): Observable<boolean> {
    return of(this.authenticated);
  }

  decorateRequest(req: HttpRequest<unknown>): HttpRequest<unknown> {
    return req;
  }

  sessionExpired(): void {
    this.sessionExpiredCalls += 1;
  }

  logout(): void {
    this.logoutCalls += 1;
  }
}

/** Provides a FakeAuthAdapter as AUTH_ADAPTER; inject AUTH_ADAPTER to inspect it. */
export function provideFakeAuth(options: {username?: string | null; authenticated?: boolean} = {}): Provider {
  return {
    provide: AUTH_ADAPTER,
    useFactory: () => {
      const fake = new FakeAuthAdapter();
      if (options.username !== undefined) fake.username.set(options.username);
      if (options.authenticated !== undefined) fake.authenticated = options.authenticated;
      return fake;
    },
  };
}
