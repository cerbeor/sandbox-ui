import {HttpClient, provideHttpClient, withInterceptors} from '@angular/common/http';
import {HttpTestingController, provideHttpClientTesting} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {MessageService, ToastMessageOptions} from 'primeng/api';
import {ERROR_TOAST_OPTIONS, ErrorToastOptions, GLOBAL_ERROR_TOAST_KEY} from './error-toast';
import {errorInterceptor} from './error.interceptor';

function setup(options?: ErrorToastOptions) {
  const messages = jasmine.createSpyObj<MessageService>('MessageService', ['add']);
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(withInterceptors([errorInterceptor])),
      provideHttpClientTesting(),
      {provide: MessageService, useValue: messages},
      ...(options ? [{provide: ERROR_TOAST_OPTIONS, useValue: options}] : []),
    ],
  });
  return {
    http: TestBed.inject(HttpClient),
    backend: TestBed.inject(HttpTestingController),
    messages,
  };
}

function lastToast(messages: jasmine.SpyObj<MessageService>): ToastMessageOptions {
  return messages.add.calls.mostRecent().args[0];
}

describe('errorInterceptor', () => {
  it('shows a failed request as a timed toast by default, then rethrows', () => {
    const {http, backend, messages} = setup();
    let failed = 0;

    http.get('/api/things').subscribe({error: (e) => (failed = e.status)});
    backend.expectOne('/api/things').flush({message: 'Name is already used'}, {status: 406, statusText: 'Not Acceptable'});

    expect(lastToast(messages)).toEqual(
      jasmine.objectContaining({
        key: GLOBAL_ERROR_TOAST_KEY,
        severity: 'error',
        summary: 'Name is already used',
        detail: '406 – /api/things',
        data: {message: 'Name is already used'},
        sticky: false,
        life: 6000,
      }),
    );
    expect(failed).toBe(406);
  });

  it('falls back to the status text when the body has no message', () => {
    const {http, backend, messages} = setup();

    http.get('/api/things').subscribe({error: () => undefined});
    backend.expectOne('/api/things').flush('', {status: 502, statusText: 'Bad Gateway'});

    expect(lastToast(messages).summary).toBe('Bad Gateway');
  });

  it('shows Angular\'s "Unknown Error" when the request never reached the server', () => {
    const {http, backend, messages} = setup();

    http.get('/api/things').subscribe({error: () => undefined});
    backend.expectOne('/api/things').error(new ProgressEvent('error'), {status: 0, statusText: ''});

    expect(lastToast(messages).summary).toBe('Unknown Error');
  });

  it('applies the app options: sticky toasts with a custom detail', () => {
    const {http, backend, messages} = setup({
      sticky: true,
      detail: (error) => `${(error.error as {traceId?: string}).traceId}`,
    });

    http.get('/api/things').subscribe({error: () => undefined});
    backend.expectOne('/api/things').flush({traceId: 'abc-123'}, {status: 500, statusText: 'Error'});

    expect(lastToast(messages)).toEqual(jasmine.objectContaining({sticky: true, life: 0, detail: 'abc-123'}));
  });

  it('stays quiet for requests the app reports itself', () => {
    const {http, backend, messages} = setup({silent: (req) => req.url.endsWith('/$connectivity')});
    let failed = 0;

    http.get('/registry/1/$connectivity').subscribe({error: (e) => (failed = e.status)});
    backend.expectOne('/registry/1/$connectivity').flush(null, {status: 503, statusText: 'Down'});

    expect(messages.add).not.toHaveBeenCalled();
    expect(failed).toBe(503);
  });
});
