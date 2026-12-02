import {HttpClient, HttpErrorResponse, HttpHeaders, HttpResponse} from '@angular/common/http';
import {inject, Injectable} from '@angular/core';
import {catchError, map, Observable, of} from 'rxjs';

export type FhirRestOperation = 'create' | 'read' | 'update' | 'delete' | 'search';

/**
 * One FHIR REST interaction. Every part is sent exactly as given: no
 * encoding, validation or formatting, so a test can send whatever it wants
 * (an unknown resource type, an id with a slash, a body that is not JSON).
 */
export interface FhirRestRequest {
  /** Server base, e.g. `/iis/fhir/acme` or `/ehr/fhir/R5/2`; no trailing slash needed. */
  baseUrl: string;
  operation: FhirRestOperation;
  resourceType: string;
  /** Used by read, update and delete. */
  id?: string;
  /** Resource text for create and update. */
  body?: string;
  /** Raw query string for search, with or without the leading `?`. */
  query?: string;
}

/** What came back, success or not, with the body as text. */
export interface FhirRestResponse {
  ok: boolean;
  /** 0 when the request never got an answer (network, CORS). */
  status: number;
  statusText: string;
  contentType: string | null;
  /** `Location` of a created or updated resource. */
  location: string | null;
  body: string;
}

const FHIR_JSON = 'application/fhir+json;charset=UTF-8';

/** The URL a request goes to. */
export function fhirRestUrl(request: Omit<FhirRestRequest, 'body'>): string {
  const base = request.baseUrl.replace(/\/+$/, '');
  const url = `${base}/${request.resourceType}`;
  switch (request.operation) {
    case 'read':
    case 'update':
    case 'delete':
      return `${url}/${request.id ?? ''}`;
    case 'search': {
      const query = (request.query ?? '').replace(/^\?/, '');
      return query ? `${url}?${query}` : url;
    }
    default:
      return url;
  }
}

/**
 * The resource types a CapabilityStatement (R4 or R5) declares, sorted.
 * Never throws: anything else gives an empty list.
 */
export function capabilityResourceTypes(capabilityStatement: unknown): string[] {
  const rest = isObject(capabilityStatement) ? capabilityStatement['rest'] : undefined;
  if (!Array.isArray(rest)) {
    return [];
  }
  const types = new Set<string>();
  for (const entry of rest) {
    const resources = isObject(entry) ? entry['resource'] : undefined;
    if (Array.isArray(resources)) {
      for (const resource of resources) {
        if (isObject(resource) && typeof resource['type'] === 'string') {
          types.add(resource['type']);
        }
      }
    }
  }
  return [...types].sort();
}

/** Parses JSON text, or gives `undefined` instead of throwing. */
export function parseJsonOrUndefined(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

function isObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Raw FHIR REST client for test pages. Stateless: the server base comes with
 * each request. Its observables never error; a failure is a response with
 * `ok: false`, carrying whatever body the server sent (often an
 * OperationOutcome).
 */
@Injectable({providedIn: 'root'})
export class FhirRestClient {
  private readonly http = inject(HttpClient);

  send(request: FhirRestRequest): Observable<FhirRestResponse> {
    const url = fhirRestUrl(request);
    const options = {observe: 'response' as const, responseType: 'text' as const};
    const withBody = {...options, headers: new HttpHeaders({'Content-Type': FHIR_JSON})};
    const body = request.body ?? '';

    let call: Observable<HttpResponse<string>>;
    switch (request.operation) {
      case 'create':
        call = this.http.post(url, body, withBody);
        break;
      case 'update':
        call = this.http.put(url, body, withBody);
        break;
      case 'delete':
        call = this.http.delete(url, options);
        break;
      default:
        call = this.http.get(url, options);
    }
    return answer(call);
  }

  /** `GET {base}/metadata`. */
  metadata(baseUrl: string): Observable<FhirRestResponse> {
    const url = `${baseUrl.replace(/\/+$/, '')}/metadata`;
    return answer(this.http.get(url, {observe: 'response', responseType: 'text'}));
  }
}

function answer(call: Observable<HttpResponse<string>>): Observable<FhirRestResponse> {
  return call.pipe(
    map(
      (response): FhirRestResponse => ({
        ok: true,
        status: response.status,
        statusText: response.statusText,
        contentType: response.headers.get('Content-Type'),
        location: response.headers.get('Location') ?? response.headers.get('Content-Location'),
        body: response.body ?? '',
      }),
    ),
    catchError((error: unknown) => of(failure(error))),
  );
}

function failure(error: unknown): FhirRestResponse {
  if (error instanceof HttpErrorResponse) {
    return {
      ok: false,
      status: error.status,
      statusText: error.statusText,
      contentType: error.headers?.get('Content-Type') ?? null,
      location: null,
      body: typeof error.error === 'string' ? error.error : error.status === 0 ? error.message : '',
    };
  }
  return {ok: false, status: 0, statusText: 'Error', contentType: null, location: null, body: String(error)};
}
