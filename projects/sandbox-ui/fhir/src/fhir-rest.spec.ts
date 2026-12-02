import {createHttpHarness, HttpHarness} from '@cerbeor/sandbox-ui/testing';
import {firstValueFrom} from 'rxjs';
import {capabilityResourceTypes, FhirRestClient, fhirRestUrl, parseJsonOrUndefined} from './fhir-rest';

const BASE = '/iis/fhir/acme';

describe('fhirRestUrl', () => {
  it('builds each operation from the parts, untouched', () => {
    const url = (operation: 'create' | 'read' | 'update' | 'delete' | 'search', more = {}) =>
      fhirRestUrl({baseUrl: BASE, operation, resourceType: 'Patient', id: '7', query: 'name=Doe', ...more});

    expect(url('create')).toBe('/iis/fhir/acme/Patient');
    expect(url('read')).toBe('/iis/fhir/acme/Patient/7');
    expect(url('update')).toBe('/iis/fhir/acme/Patient/7');
    expect(url('delete')).toBe('/iis/fhir/acme/Patient/7');
    expect(url('search')).toBe('/iis/fhir/acme/Patient?name=Doe');
    expect(url('search', {query: '?name=Doe'})).toBe('/iis/fhir/acme/Patient?name=Doe');
    expect(url('search', {query: ''})).toBe('/iis/fhir/acme/Patient');
  });

  it('sends what was typed, even when it is not valid FHIR', () => {
    expect(fhirRestUrl({baseUrl: `${BASE}/`, operation: 'read', resourceType: 'NotAType', id: '1/$everything'})).toBe(
      '/iis/fhir/acme/NotAType/1/$everything',
    );
    expect(fhirRestUrl({baseUrl: BASE, operation: 'read', resourceType: 'Patient'})).toBe('/iis/fhir/acme/Patient/');
  });
});

describe('capabilityResourceTypes', () => {
  it('lists the declared resource types, sorted and once each', () => {
    const statement = {
      resourceType: 'CapabilityStatement',
      rest: [
        {mode: 'server', resource: [{type: 'Patient'}, {type: 'Immunization'}]},
        {mode: 'server', resource: [{type: 'Patient'}]},
      ],
    };

    expect(capabilityResourceTypes(statement)).toEqual(['Immunization', 'Patient']);
  });

  it('gives nothing for anything else, without throwing', () => {
    const malformed = [undefined, null, 'metadata', [], {}, {rest: {}}, {rest: [null, {resource: 'Patient'}]}];
    for (const value of malformed) {
      expect(capabilityResourceTypes(value)).withContext(JSON.stringify(value) ?? 'undefined').toEqual([]);
    }
    expect(capabilityResourceTypes({rest: [{resource: [null, {type: 3}, {type: 'Group'}]}]})).toEqual(['Group']);
  });
});

describe('parseJsonOrUndefined', () => {
  it('parses JSON and gives undefined for anything else', () => {
    expect(parseJsonOrUndefined('{"a":1}')).toEqual({a: 1});
    expect(parseJsonOrUndefined('<Patient/>')).toBeUndefined();
    expect(parseJsonOrUndefined('')).toBeUndefined();
  });
});

describe('FhirRestClient', () => {
  let h: HttpHarness<FhirRestClient>;

  beforeEach(() => {
    h = createHttpHarness(FhirRestClient);
  });

  afterEach(() => h.verify());

  it('posts the body as typed, as FHIR JSON, and returns the Location', async () => {
    const result = firstValueFrom(
      h.service.send({baseUrl: BASE, operation: 'create', resourceType: 'Patient', body: '{"resourceType": "Patient",'}),
    );

    const req = h.expectOne('POST', '/iis/fhir/acme/Patient');
    expect(req.request.body).toBe('{"resourceType": "Patient",');
    expect(req.request.headers.get('Content-Type')).toBe('application/fhir+json;charset=UTF-8');
    req.flush('{"resourceType":"Patient","id":"9"}', {
      status: 201,
      statusText: 'Created',
      headers: {Location: '/iis/fhir/acme/Patient/9/_history/1', 'Content-Type': 'application/fhir+json'},
    });

    expect(await result).toEqual({
      ok: true,
      status: 201,
      statusText: 'Created',
      contentType: 'application/fhir+json',
      location: '/iis/fhir/acme/Patient/9/_history/1',
      body: '{"resourceType":"Patient","id":"9"}',
    });
  });

  it('uses PUT, DELETE and GET for the other operations', async () => {
    const send = (operation: 'read' | 'update' | 'delete' | 'search') =>
      firstValueFrom(h.service.send({baseUrl: BASE, operation, resourceType: 'Patient', id: '9', body: '{}', query: 'a=b'}));

    const update = send('update');
    const put = h.expectOne('PUT', '/iis/fhir/acme/Patient/9');
    expect(put.request.body).toBe('{}');
    put.flush('{}');
    const remove = send('delete');
    h.expectOne('DELETE', '/iis/fhir/acme/Patient/9').flush('', {status: 204, statusText: 'No Content'});
    const read = send('read');
    h.expectOne('GET', '/iis/fhir/acme/Patient/9').flush('{"id":"9"}');
    const search = send('search');
    h.expectOne('GET', '/iis/fhir/acme/Patient?a=b').flush('{"resourceType":"Bundle"}');

    expect((await update).ok).toBeTrue();
    expect((await remove).status).toBe(204);
    expect((await read).body).toBe('{"id":"9"}');
    expect((await search).body).toBe('{"resourceType":"Bundle"}');
  });

  it('answers an error status with its body instead of failing', async () => {
    const result = firstValueFrom(h.service.send({baseUrl: BASE, operation: 'read', resourceType: 'Patient', id: 'x'}));
    const outcome = '{"resourceType":"OperationOutcome","issue":[{"severity":"error","code":"not-found"}]}';

    h.expectOne('GET', '/iis/fhir/acme/Patient/x').flush(outcome, {status: 404, statusText: 'Not Found'});

    const response = await result;
    expect(response.ok).toBeFalse();
    expect(response.status).toBe(404);
    expect(response.body).toBe(outcome);
  });

  it('keeps a body that is not JSON', async () => {
    const result = firstValueFrom(h.service.send({baseUrl: BASE, operation: 'read', resourceType: 'Patient', id: '1'}));

    h.expectOne('GET', '/iis/fhir/acme/Patient/1').flush('<html>Bad gateway</html>', {status: 502, statusText: 'Bad Gateway'});

    expect((await result).body).toBe('<html>Bad gateway</html>');
  });

  it('reports a request that got no answer', async () => {
    const result = firstValueFrom(h.service.send({baseUrl: BASE, operation: 'read', resourceType: 'Patient', id: '1'}));

    h.expectOne('GET', '/iis/fhir/acme/Patient/1').error(new ProgressEvent('error'));

    const response = await result;
    expect(response.ok).toBeFalse();
    expect(response.status).toBe(0);
    expect(response.body).toContain('/iis/fhir/acme/Patient/1');
  });

  it('reads the metadata as text', async () => {
    const result = firstValueFrom(h.service.metadata(`${BASE}/`));

    h.expectOne('GET', '/iis/fhir/acme/metadata').flush('{"resourceType":"CapabilityStatement"}');

    expect((await result).body).toBe('{"resourceType":"CapabilityStatement"}');
  });
});
