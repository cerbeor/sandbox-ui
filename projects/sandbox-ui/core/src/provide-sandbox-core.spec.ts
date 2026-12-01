import {HttpRequest} from '@angular/common/http';
import {Injectable, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {AUTH_ADAPTER, AuthAdapter} from './auth-adapter';
import {LOGIN_PATH} from './auth.guard';
import {ERROR_TOAST_OPTIONS} from './error-toast';
import {provideSandboxCore} from './provide-sandbox-core';

@Injectable()
class CookieAuth implements AuthAdapter {
  ensureSession = () => of(true);
  decorateRequest = (req: HttpRequest<unknown>) => req.clone({withCredentials: true});
  sessionExpired = () => undefined;
  username = signal<string | null>(null);
  logout = () => undefined;
}

describe('provideSandboxCore', () => {
  it('provides the adapter, toast options and login path', () => {
    TestBed.configureTestingModule({
      providers: [provideSandboxCore({auth: CookieAuth, errorToast: {sticky: true}, loginPath: '/sign-in'})],
    });

    expect(TestBed.inject(AUTH_ADAPTER)).toBeInstanceOf(CookieAuth);
    expect(TestBed.inject(ERROR_TOAST_OPTIONS)).toEqual({sticky: true});
    expect(TestBed.inject(LOGIN_PATH)).toBe('/sign-in');
  });

  it('defaults to no toast overrides and /login', () => {
    TestBed.configureTestingModule({providers: [provideSandboxCore({auth: CookieAuth})]});

    expect(TestBed.inject(ERROR_TOAST_OPTIONS)).toEqual({});
    expect(TestBed.inject(LOGIN_PATH)).toBe('/login');
  });
});
