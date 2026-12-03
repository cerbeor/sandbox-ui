import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {AUTH_ADAPTER, AuthAdapter} from '@cerbeor/sandbox-ui/core';
import {ThemeService} from '@cerbeor/sandbox-ui/theme';
import {of} from 'rxjs';
import {BreadcrumbItem} from './shell-context';
import {TopbarComponent} from './topbar.component';

@Component({
  imports: [TopbarComponent],
  template: `
    <sui-topbar [breadcrumbs]="crumbs()" (menuToggle)="toggles = toggles + 1">
      <span topbarStart class="start-slot">FHIR R4</span>
      <span topbarEnd class="end-slot">Test data only</span>
    </sui-topbar>
  `,
})
class HostComponent {
  readonly crumbs = signal<BreadcrumbItem[]>([
    {label: 'Tenants', link: '/tenants'},
    {label: 'Acme', icon: 'pi pi-building', link: ['/t', 1, 'facilities'], current: true},
    {label: 'Plain step'},
  ]);
  toggles = 0;
}

async function render(username: string | null = 'tester') {
  const adapter: AuthAdapter = {
    ensureSession: () => of(true),
    decorateRequest: (req) => req,
    sessionExpired: () => undefined,
    username: signal(username),
    logout: jasmine.createSpy('logout'),
  };
  const theme = {darkMode: signal(false), toggleDarkMode: jasmine.createSpy('toggleDarkMode')};
  TestBed.configureTestingModule({
    providers: [
      provideRouter([]),
      {provide: AUTH_ADAPTER, useValue: adapter},
      {provide: ThemeService, useValue: theme},
    ],
  });
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const button = (label: string) =>
    Array.from(el.querySelectorAll('button')).find(
      (b) => b.getAttribute('aria-label') === label || b.textContent?.includes(label),
    )!;
  return {fixture, el, adapter, theme, button};
}

describe('TopbarComponent', () => {
  it('renders the breadcrumb, linking only steps that have a link', async () => {
    const {el} = await render();

    const crumbs = Array.from(el.querySelectorAll('.crumb'));
    expect(crumbs.map((c) => c.textContent?.trim())).toEqual(['Tenants', 'Acme', 'Plain step']);
    expect(crumbs.map((c) => c.tagName)).toEqual(['A', 'A', 'SPAN']);
    expect(crumbs[1].getAttribute('href')).toBe('/t/1/facilities');
    expect(crumbs[1].classList).toContain('crumb--current');
    expect(el.querySelectorAll('.crumb-sep').length).toBe(2);
  });

  it('leaves the breadcrumb out when there is none', async () => {
    const {fixture, el} = await render();

    fixture.componentInstance.crumbs.set([]);
    fixture.detectChanges();

    expect(el.querySelector('.breadcrumb')).toBeNull();
  });

  it('shows the user from the auth adapter and logs out through it', async () => {
    const {el, adapter, button} = await render();

    expect(el.querySelector('.username')?.textContent).toContain('tester');
    button('Logout').click();
    expect(adapter.logout).toHaveBeenCalled();
  });

  it('hides the username when nobody is signed in', async () => {
    const {el} = await render(null);

    expect(el.querySelector('.username')).toBeNull();
  });

  it('toggles the colour scheme', async () => {
    const {theme, button} = await render();

    button('Toggle color scheme').click();

    expect(theme.toggleDarkMode).toHaveBeenCalled();
  });

  it('emits a toggle when the menu button is pressed', async () => {
    const {fixture, button} = await render();

    button('Toggle navigation').click();

    expect(fixture.componentInstance.toggles).toBe(1);
  });

  it('shrinks the left side, not the right one, when space runs out', async () => {
    const {fixture, el} = await render();
    el.style.display = 'block';
    el.style.width = '480px';
    // A start slot far wider than the bar, like three context selects.
    const start = el.querySelector<HTMLElement>('.start-slot')!;
    start.style.display = 'inline-block';
    start.style.width = '2000px';
    start.style.flexShrink = '1';
    start.style.minWidth = '0';
    fixture.detectChanges();

    const right = el.querySelector<HTMLElement>('.topbar-right')!;
    expect(getComputedStyle(right).flexShrink).toBe('0');
    // Nothing on the right is squeezed: it is as wide as its content.
    expect(right.getBoundingClientRect().width).toBeGreaterThanOrEqual(right.scrollWidth - 1);
    expect(el.querySelector<HTMLElement>('.topbar-left')!.getBoundingClientRect().width).toBeLessThan(480);
  });

  it('projects the app pieces into the start and end slots', async () => {
    const {el} = await render();

    expect(el.querySelector('.topbar-left .start-slot')?.textContent).toBe('FHIR R4');
    expect(el.querySelector('.topbar-right .end-slot')?.textContent).toBe('Test data only');
  });
});
