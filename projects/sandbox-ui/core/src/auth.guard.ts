import {inject, InjectionToken} from '@angular/core';
import {CanActivateFn, Router} from '@angular/router';
import {map, take} from 'rxjs';
import {AUTH_ADAPTER} from './auth-adapter';

/** Route of the app's login page. Default: `/login`. */
export const LOGIN_PATH = new InjectionToken<string>('LOGIN_PATH', {factory: () => '/login'});

/**
 * Lets signed-in users through. Waits for the adapter to resolve the
 * session first, so a reload does not bounce a signed-in user to the login
 * page; anyone else goes there with `redirectTo` set to where they were going.
 */
export const authGuard: CanActivateFn = (_route, state) => {
  const adapter = inject(AUTH_ADAPTER);
  const router = inject(Router);
  const loginPath = inject(LOGIN_PATH);

  return adapter.ensureSession().pipe(
    take(1),
    map((authenticated) =>
      authenticated ? true : router.createUrlTree([loginPath], {queryParams: {redirectTo: state.url}}),
    ),
  );
};
