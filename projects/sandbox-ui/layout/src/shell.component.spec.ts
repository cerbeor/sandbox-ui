import {Component, Injectable, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {AUTH_ADAPTER, AuthAdapter} from '@cerbeor/sandbox-ui/core';
import {of} from 'rxjs';
import {BreadcrumbItem, CONTEXT_PROVIDER, NavSection, provideSandboxLayout, ShellContext} from './shell-context';
import {ShellComponent} from './shell.component';

@Injectable()
class TestContext implements ShellContext {
  readonly navSections = signal<NavSection[]>([
    {title: 'Overview', items: [{label: 'Home', icon: 'pi pi-home', link: '/home'}]},
  ]);
  readonly breadcrumbs = signal<BreadcrumbItem[]>([{label: 'Acme', current: true}]);
}

@Component({
  imports: [ShellComponent],
  template: `
    <sui-shell title="Test Sandbox" icon="pi pi-shield">
      <span topbarStart class="start-slot">start</span>
      <span topbarEnd class="end-slot">end</span>
    </sui-shell>
  `,
})
class HostComponent {}

async function render() {
  const adapter: AuthAdapter = {
    ensureSession: () => of(true),
    decorateRequest: (req) => req,
    sessionExpired: () => undefined,
    username: signal('tester'),
    logout: () => undefined,
  };
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      provideSandboxLayout({context: TestContext}),
      {provide: AUTH_ADAPTER, useValue: adapter},
    ],
  });
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  return {fixture, el: fixture.nativeElement as HTMLElement};
}

describe('ShellComponent', () => {
  it('fills the sidebar and breadcrumb from the context provider', async () => {
    const {el} = await render();

    expect(el.querySelector('.sidebar-title')?.textContent).toContain('Test Sandbox');
    expect(el.querySelector('.p-panelmenu-item-label')?.textContent).toContain('Home');
    expect(el.querySelector('.crumb--current')?.textContent).toContain('Acme');
    expect(el.querySelector('router-outlet')).not.toBeNull();
  });

  it('follows context changes', async () => {
    const {fixture, el} = await render();
    const context = TestBed.inject(CONTEXT_PROVIDER) as TestContext;

    context.breadcrumbs.set([{label: 'Beta', current: true}]);
    fixture.detectChanges();

    expect(el.querySelector('.crumb--current')?.textContent).toContain('Beta');
  });

  it('passes the app pieces through to the top bar', async () => {
    const {el} = await render();

    expect(el.querySelector('.topbar-left .start-slot')).not.toBeNull();
    expect(el.querySelector('.topbar-right .end-slot')).not.toBeNull();
  });

  it('collapses the sidebar from the menu button', async () => {
    const {fixture, el} = await render();

    el.querySelector<HTMLButtonElement>('button[aria-label="Toggle navigation"]')!.click();
    fixture.detectChanges();

    expect(el.querySelector('.layout--collapsed')).not.toBeNull();
    expect(el.querySelector('.sidebar--collapsed')).not.toBeNull();
  });
});
