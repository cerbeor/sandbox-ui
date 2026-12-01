import {HttpClient} from '@angular/common/http';
import {inject, Injectable, InjectionToken} from '@angular/core';
import {firstValueFrom} from 'rxjs';
import {createHttpHarness} from './http-harness';

const API_ROOT = new InjectionToken<string>('API_ROOT');

@Injectable()
class ThingService {
  private readonly http = inject(HttpClient);
  private readonly root = inject(API_ROOT);

  read(id: number) {
    return this.http.get<{id: number}>(`${this.root}/things/${id}`, {params: {full: true}});
  }
}

describe('createHttpHarness', () => {
  it('serves the service with the given providers and matches method and full url', async () => {
    const h = createHttpHarness(ThingService, [{provide: API_ROOT, useValue: '/api'}]);

    const result = firstValueFrom(h.service.read(7));
    h.expectOne('GET', '/api/things/7?full=true').flush({id: 7});

    expect(await result).toEqual({id: 7});
    h.verify();
  });

  it('asserts that nothing was requested', () => {
    const h = createHttpHarness(ThingService, [{provide: API_ROOT, useValue: '/api'}]);

    h.expectNone('/api/things/7?full=true');

    expect(h.httpMock).toBeDefined();
  });
});
