import {HttpTestingController} from '@angular/common/http/testing';
import {TestBed} from '@angular/core/testing';
import {renderComponent} from '@cerbeor/sandbox-ui/testing';
import {DEFAULT_FHIR_RESOURCE_TYPES, FhirRestClientComponent} from './fhir-rest-client.component';

const BASE = '/ehr/fhir/R5/2';

async function render(metadata: {body: string; status?: number} = {body: '{}'}) {
  const h = await renderComponent(FhirRestClientComponent, {inputs: {baseUrl: BASE}});
  const http = TestBed.inject(HttpTestingController);
  http
    .expectOne(`${BASE}/metadata`)
    .flush(metadata.body, {status: metadata.status ?? 200, statusText: metadata.status ? 'Error' : 'OK'});
  h.detectChanges();
  return {...h, http};
}

describe('FhirRestClientComponent', () => {
  afterEach(() => TestBed.inject(HttpTestingController).verify());

  it('suggests the resource types of the server', async () => {
    const h = await render({
      body: JSON.stringify({resourceType: 'CapabilityStatement', rest: [{resource: [{type: 'Patient'}, {type: 'Group'}]}]}),
    });

    expect(h.component.resourceTypes()).toEqual(['Group', 'Patient']);
  });

  it('puts the request on the left, Clear response and Send at the right edge, Send last', async () => {
    const h = await render();
    const row = h.fixture.nativeElement.querySelector('.actions') as HTMLElement;
    const children = Array.from(row.children).map((c) => c.getAttribute('label') ?? c.className ?? c.tagName);

    expect(children).toEqual(['info', 'Clear response', 'Send']);
    expect(row.querySelector('.info .url')?.textContent).toBe(`GET ${BASE}/Patient/`);
    expect(row.querySelector('.info a')?.getAttribute('href')).toBe(`${BASE}/metadata`);
  });

  it('keeps default suggestions when the metadata is unusable', async () => {
    const h = await render({body: '<html>not found</html>', status: 404});

    expect(h.component.resourceTypes()).toEqual(DEFAULT_FHIR_RESOURCE_TYPES);
  });

  it('shows the fields and the URL of the chosen operation', async () => {
    const h = await render();

    expect(h.text('.url')).toBe(`GET ${BASE}/Patient/`);
    expect(h.query('#sui-fhir-id')).not.toBeNull();
    expect(h.query('sui-code-editor')).toBeNull();

    h.component.operation.set('search');
    h.component.query.set('family=Doe');
    h.detectChanges();
    expect(h.text('.url')).toBe(`GET ${BASE}/Patient?family=Doe`);
    expect(h.query('#sui-fhir-id')).toBeNull();
    expect(h.query('#sui-fhir-query')).not.toBeNull();

    h.component.operation.set('create');
    h.detectChanges();
    expect(h.text('.url')).toBe(`POST ${BASE}/Patient`);
    expect(h.query('sui-code-editor')).not.toBeNull();
  });

  it('sends what was typed and shows the status, location and raw body', async () => {
    const h = await render();
    h.component.operation.set('create');
    h.component.resourceType.set('NotAType');
    h.component.body.set('{ "broken": ');

    h.component.send();
    expect(h.component.sending()).toBeTrue();
    const req = h.http.expectOne(`${BASE}/NotAType`);
    expect(req.request.body).toBe('{ "broken": ');
    req.flush('{"resourceType":"Basic", "id":"5"}', {
      status: 201,
      statusText: 'Created',
      headers: {Location: `${BASE}/Basic/5`},
    });
    h.detectChanges();

    expect(h.component.sending()).toBeFalse();
    expect(h.text('p-tag')).toBe('201 Created');
    expect(h.text('.location')).toBe(`${BASE}/Basic/5`);
    expect(h.component.response()?.body).toBe('{"resourceType":"Basic", "id":"5"}');
  });

  it('shows an error answer with its body', async () => {
    const h = await render();
    h.component.resourceId.set('missing');

    h.component.send();
    h.http
      .expectOne(`${BASE}/Patient/missing`)
      .flush('{"resourceType":"OperationOutcome"}', {status: 404, statusText: 'Not Found'});
    h.detectChanges();

    expect(h.text('p-tag')).toBe('404 Not Found');
    expect(h.query('p-card sui-code-editor')).not.toBeNull();
  });

  it('says when there was no answer or no body', async () => {
    const h = await render();
    h.component.operation.set('delete');
    h.component.resourceId.set('1');

    h.component.send();
    h.http.expectOne(`${BASE}/Patient/1`).error(new ProgressEvent('error'));
    h.detectChanges();
    expect(h.text('p-tag')).toBe('No answer');

    h.component.send();
    h.http.expectOne(`${BASE}/Patient/1`).flush('', {status: 204, statusText: 'No Content'});
    h.detectChanges();
    expect(h.text('p-tag')).toBe('204 No Content');
    expect(h.text('.empty')).toBe('No body.');
  });

  it('clears the response', async () => {
    const h = await render();
    h.component.resourceId.set('1');
    h.component.send();
    h.http.expectOne(`${BASE}/Patient/1`).flush('{}');
    h.detectChanges();

    h.click('p-button[label="Clear response"] button');

    expect(h.query('p-tag')).toBeNull();
  });
});
