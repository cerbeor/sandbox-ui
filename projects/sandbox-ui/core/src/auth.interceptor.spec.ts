import {HttpClient, HttpRequest, provideHttpClient, withInterceptors} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {of} from 'rxjs';
import {AUTH_ADAPTER, AuthAdapter} from './auth-adapter';
import {authInterceptor} from './auth.interceptor';

function setup(adapter: Partial<AuthAdapter> = {}) {
  const full: AuthAdapter = {
    ensureSession: () => of(true),
    decorateRequest: (req) => req.clone({setHeaders: {Authorization: 'Bearer t0k3n'}}),
    sessionExpired: jasmine.createSpy('sessionExpired'),
    username: signal(null),
    logout: () => undefined,
    ...adapter,
  };
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([authInterceptor])),
      provideHttpClientTesting(),
      {provide: AUTH_ADAPTER, useValue: full},
    ],
  });
  return {
    http: TestBed.inject(HttpClient),
    backend: TestBed.inject(HttpTestingController),
    adapter: full,
  };
}

describe('authInterceptor', () => {
  it('sends the request as the adapter decorates it', () => {
    const {http, backend} = setup();

    http.get('/api/things').subscribe();

    const req = backend.expectOne('/api/things');
    expect(req.request.headers.get('Authorization')).toBe('Bearer t0k3n');
    req.flush([]);
  });

  for (const status of [401, 403]) {
    it(`reports a ${status} as an expired session and rethrows it`, () => {
      const {http, backend, adapter} = setup();
      let failed = 0;

      http.get('/api/things').subscribe({error: (e) => (failed = e.status)});
      backend.expectOne('/api/things').flush(null, {status, statusText: 'Denied'});

      expect(adapter.sessionExpired).toHaveBeenCalledTimes(1);
      expect(failed).toBe(status);
    });
  }

  it('leaves the session alone when the adapter says the failure is foreign', () => {
    const {http, backend, adapter} = setup({
      isForeignAuthFailure: (req: HttpRequest<unknown>) => req.url.startsWith('/registry/'),
    });

    http.get('/registry/1/$auth').subscribe({error: () => undefined});
    backend.expectOne('/registry/1/$auth').flush(null, {status: 401, statusText: 'Denied'});

    expect(adapter.sessionExpired).not.toHaveBeenCalled();
  });

  it('ignores other errors', () => {
    const {http, backend, adapter} = setup();
    let failed = 0;

    http.get('/api/things').subscribe({error: (e) => (failed = e.status)});
    backend.expectOne('/api/things').flush(null, {status: 500, statusText: 'Boom'});

    expect(adapter.sessionExpired).not.toHaveBeenCalled();
    expect(failed).toBe(500);
  });
});
