/**
 * Component testing harness.
 *
 *   const h = await renderComponent(PatientListComponent, {route: {tenantId: 1}});
 *   expect(h.text('h2')).toBe('Patients');
 *
 * Wires noop animations, a testing HttpClient, an empty router, a stubbed
 * ActivatedRoute, PrimeNG with the sandbox theme, and the PrimeNG services
 * components inject. Apps wrap it to add their own state (an NgRx MockStore,
 * context services) through `providers`.
 *
 * Call it at most ONCE per spec: TestBed cannot be reconfigured after it is
 * instantiated.
 */
import {provideHttpClient} from '@angular/common/http';
import {provideHttpClientTesting} from '@angular/common/http/testing';
import {EnvironmentProviders, Provider, Type} from '@angular/core';
import {ComponentFixture, TestBed} from '@angular/core/testing';
import {By} from '@angular/platform-browser';
import {provideNoopAnimations} from '@angular/platform-browser/animations';
import {ActivatedRoute, provideRouter} from '@angular/router';
import {AuraPalette, provideSandboxTheme} from '@cerbeor/sandbox-ui/theme';
import {MessageService} from 'primeng/api';
import {DialogService} from 'primeng/dynamicdialog';
import {BehaviorSubject} from 'rxjs';

/** Route params, as the url would carry them. Undefined values are left out. */
export type RouteParams = Record<string, string | number | undefined>;

export interface RenderConfig {
  providers?: (Provider | EnvironmentProviders)[];
  /** Params exposed through ActivatedRoute (for withComponentInputBinding). */
  route?: RouteParams;
  /** Component inputs, set before the first change detection. */
  inputs?: Record<string, unknown>;
  /** Primary palette of the PrimeNG theme. Default: 'indigo'. */
  primary?: AuraPalette;
}

export interface ComponentHarness<T> {
  fixture: ComponentFixture<T>;
  component: T;

  detectChanges(): void;

  /** First element matching a CSS selector, or null. */
  query<E = HTMLElement>(selector: string): E | null;

  queryAll<E = HTMLElement>(selector: string): E[];

  /** Trimmed text content of the first match. */
  text(selector: string): string | null;

  /** Clicks the first match, then runs change detection. Throws when nothing matches. */
  click(selector: string): void;
}

/** An ActivatedRoute carrying the given params, as a routed component sees it. */
export function activatedRouteStub(route: RouteParams = {}) {
  const params: Record<string, string> = {};
  for (const [key, value] of Object.entries(route)) {
    if (value !== undefined) {
      params[key] = String(value);
    }
  }
  return {
    snapshot: {
      params,
      paramMap: new Map(Object.entries(params)),
      queryParams: {},
      data: {},
    },
    params: new BehaviorSubject(params).asObservable(),
    queryParams: new BehaviorSubject({}).asObservable(),
    data: new BehaviorSubject({}).asObservable(),
  };
}

export async function renderComponent<T>(
  componentType: Type<T>,
  config: RenderConfig = {},
): Promise<ComponentHarness<T>> {
  await TestBed.configureTestingModule({
    imports: [componentType],
    providers: [
      provideNoopAnimations(),
      provideHttpClient(),
      provideHttpClientTesting(),
      provideRouter([]),
      provideSandboxTheme({primary: config.primary ?? 'indigo'}),
      MessageService,
      DialogService,
      {provide: ActivatedRoute, useValue: activatedRouteStub(config.route)},
      ...(config.providers ?? []),
    ],
  }).compileComponents();

  const fixture = TestBed.createComponent(componentType);
  for (const [key, value] of Object.entries(config.inputs ?? {})) {
    fixture.componentRef.setInput(key, value);
  }
  fixture.detectChanges();

  const queryAll = <E,>(selector: string): E[] =>
    fixture.debugElement.queryAll(By.css(selector)).map((de) => de.nativeElement as E);

  return {
    fixture,
    component: fixture.componentInstance,
    detectChanges: () => fixture.detectChanges(),
    query: <E,>(selector: string): E | null => queryAll<E>(selector)[0] ?? null,
    queryAll,
    text: (selector) => {
      const el = queryAll<HTMLElement>(selector)[0];
      return el ? (el.textContent ?? '').trim() : null;
    },
    click: (selector) => {
      const el = queryAll<HTMLElement>(selector)[0];
      if (!el) {
        throw new Error(`click(): no element matches "${selector}"`);
      }
      el.click();
      fixture.detectChanges();
    },
  };
}
