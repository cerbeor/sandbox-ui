import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree} from '@angular/router';
import {firstValueFrom, isObservable, Observable, of} from 'rxjs';
import {AUTH_ADAPTER, AuthAdapter} from './auth-adapter';
import {authGuard, LOGIN_PATH} from './auth.guard';

function run(authenticated: boolean, loginPath?: string): Promise<boolean | UrlTree> {
  const adapter: AuthAdapter = {
    ensureSession: () => of(authenticated),
    decorateRequest: (req) => req,
    sessionExpired: () => undefined,
    username: signal(null),
    logout: () => undefined,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {provide: AUTH_ADAPTER, useValue: adapter},
      ...(loginPath ? [{provide: LOGIN_PATH, useValue: loginPath}] : []),
    ],
  });
  const result = TestBed.runInInjectionContext(() =>
    authGuard({} as ActivatedRouteSnapshot, {url: '/t/3/dashboard'} as RouterStateSnapshot),
  );
  expect(isObservable(result)).toBeTrue();
  return firstValueFrom(result as Observable<boolean | UrlTree>);
}

describe('authGuard', () => {
  it('lets a signed-in user through', async () => {
    expect(await run(true)).toBeTrue();
  });

  it('sends anyone else to /login, remembering where they were going', async () => {
    const result = await run(false);

    const router = TestBed.inject(Router);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login?redirectTo=%2Ft%2F3%2Fdashboard');
  });

  it('uses the configured login path', async () => {
    const result = await run(false, '/sign-in');

    expect(TestBed.inject(Router).serializeUrl(result as UrlTree)).toContain('/sign-in?');
  });
});
