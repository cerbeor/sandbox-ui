/**
 * HTTP service testing harness.
 *
 *   const h = createHttpHarness(PatientService, [apiRootStub]);
 *   const result = firstValueFrom(h.service.readPatients(1, 2));
 *   h.expectOne('GET', '/ehr/tenants/1/facilities/2/patients').flush([patient]);
 *
 * Pass whatever the service needs to build its urls (a settings stub, an
 * environment token) as providers, so expected urls can be written in full.
 */
import {provideHttpClient} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting, TestRequest} from '@angular/common/http/testing';
import {EnvironmentProviders, Provider, Type} from '@angular/core';
import {TestBed} from '@angular/core/testing';

export interface HttpHarness<T> {
  service: T;
  httpMock: HttpTestingController;

  /** Asserts exactly one request matching method and url (with query string), and returns it. */
  expectOne(method: string, url: string): TestRequest;

  /** Asserts no request was made to the url. */
  expectNone(url: string): void;

  /** Call in afterEach — fails the spec on unexpected outstanding requests. */
  verify(): void;
}

export function createHttpHarness<T>(
  serviceType: Type<T>,
  providers: (Provider | EnvironmentProviders)[] = [],
): HttpHarness<T> {
  TestBed.configureTestingModule({
    providers: [provideHttpClient(), provideHttpClientTesting(), serviceType, ...providers],
  });

  const httpMock = TestBed.inject(HttpTestingController);

  return {
    service: TestBed.inject(serviceType),
    httpMock,
    expectOne: (method, url) =>
      httpMock.expectOne(
        (candidate) => candidate.method === method && candidate.urlWithParams === url,
        `${method} ${url}`,
      ),
    expectNone: (url) => httpMock.expectNone((candidate) => candidate.urlWithParams === url),
    verify: () => httpMock.verify(),
  };
}
