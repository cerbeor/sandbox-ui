import {HttpRequest} from '@angular/common/http';
import {TestBed} from '@angular/core/testing';
import {AUTH_ADAPTER} from '@cerbeor/sandbox-ui/core';
import {firstValueFrom} from 'rxjs';
import {FakeAuthAdapter, provideFakeAuth} from './fake-auth';

describe('FakeAuthAdapter', () => {
  it('is signed in as "tester" and counts what it is asked', async () => {
    TestBed.configureTestingModule({providers: [provideFakeAuth()]});
    const fake = TestBed.inject(AUTH_ADAPTER) as FakeAuthAdapter;
    const req = new HttpRequest('GET', '/api');

    expect(await firstValueFrom(fake.ensureSession())).toBeTrue();
    expect(fake.username()).toBe('tester');
    expect(fake.decorateRequest(req)).toBe(req);

    fake.sessionExpired();
    fake.logout();
    expect(fake.sessionExpiredCalls).toBe(1);
    expect(fake.logoutCalls).toBe(1);
  });

  it('can start signed out', async () => {
    TestBed.configureTestingModule({providers: [provideFakeAuth({username: null, authenticated: false})]});
    const fake = TestBed.inject(AUTH_ADAPTER);

    expect(await firstValueFrom(fake.ensureSession())).toBeFalse();
    expect(fake.username()).toBeNull();
  });
});
