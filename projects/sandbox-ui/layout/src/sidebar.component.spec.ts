import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {NavSection} from './shell-context';
import {CLOSED_GROUPS_KEY, SidebarComponent} from './sidebar.component';

const SECTIONS: NavSection[] = [
  {
    title: 'Overview',
    placement: 'top',
    items: [
      {label: 'Home', icon: 'pi pi-home', link: '/home', tooltip: 'Start here'},
      {label: 'All Tenants', icon: 'pi pi-building', link: ['/t', 3, 'tenants']},
    ],
  },
  {title: 'Tenant: Alpha', id: 'tenant', items: [{label: 'Patients', icon: 'pi pi-users', link: '/t/3/patients'}]},
  {title: 'Later', items: [{label: 'Reports', icon: 'pi pi-chart-bar', link: '/reports', pending: true}]},
  {title: 'Tutorials', placement: 'bottom', items: [{label: 'First steps', icon: 'pi pi-flag', link: '/steps'}]},
];

@Component({
  imports: [SidebarComponent],
  template: `<sui-sidebar title="Test Sandbox" icon="pi pi-shield" [sections]="sections()" [collapsed]="collapsed()" />`,
})
class HostComponent {
  readonly sections = signal<NavSection[]>(SECTIONS);
  readonly collapsed = signal(false);
}

async function render() {
  TestBed.configureTestingModule({providers: [provideRouter([])]});
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const texts = (selector: string, root: ParentNode = el) =>
    Array.from(root.querySelectorAll(selector)).map((n) => n.textContent?.trim());
  return {fixture, el, texts};
}

function groupHeader(el: HTMLElement, title: string): HTMLElement {
  const header = Array.from(el.querySelectorAll<HTMLElement>('.p-panelmenu-header.nav-group')).find((h) =>
    h.textContent?.includes(title),
  );
  if (!header) throw new Error(`no "${title}" group`);
  return header;
}

describe('SidebarComponent', () => {
  beforeEach(() => localStorage.removeItem(CLOSED_GROUPS_KEY));
  afterEach(() => localStorage.removeItem(CLOSED_GROUPS_KEY));

  it('shows the title, the pinned links, then the groups, with the bottom groups apart', async () => {
    const {el, texts} = await render();

    expect(texts('.sidebar-title')).toEqual(['Test Sandbox']);
    const main = el.querySelector('.sidebar-main')!;
    // Top links have no section title.
    expect(texts('.nav-links-label', main)).toEqual(['Home', 'All Tenants']);
    expect(texts('.nav-group .p-panelmenu-header-label', main)).toEqual(['Tenant: Alpha', 'Later']);
    expect(texts('.p-panelmenu-item-label', main)).toEqual(['Patients', 'Reports']);

    const bottom = el.querySelector('.sidebar-bottom')!;
    expect(texts('.nav-group .p-panelmenu-header-label', bottom)).toEqual(['Tutorials']);
    expect(texts('.p-panelmenu-item-label', bottom)).toEqual(['First steps']);
  });

  it('links each item to its resolved route', async () => {
    const {el} = await render();

    const hrefs = Array.from(el.querySelectorAll('a.nav-links-link, a.p-panelmenu-item-link')).map((a) =>
      a.getAttribute('href'),
    );
    expect(hrefs).toEqual(['/home', '/t/3/tenants', '/t/3/patients', '/reports', '/steps']);
  });

  it('marks pending items with a "soon" badge', async () => {
    const {el} = await render();

    const pending = el.querySelectorAll('.nav-item--pending');
    expect(pending.length).toBe(1);
    expect(pending[0].textContent).toContain('Reports');
    const link = pending[0].querySelector('.p-panelmenu-item-link')!;
    expect(getComputedStyle(link, '::after').content).toBe('"soon"');
  });

  it('renders the top links as plain links, not as panels to open', async () => {
    const {el} = await render();

    const home = el.querySelector<HTMLAnchorElement>('.nav-links a.nav-links-link')!;
    expect(home.textContent).toContain('Home');
    expect(home.closest('p-panelmenu')).toBeNull();
    expect(home.hasAttribute('aria-expanded')).toBeFalse();
    expect(el.querySelectorAll('.p-panelmenu-header:not(.nav-group)').length).toBe(0);
  });

  it('marks pending top links too', async () => {
    const {fixture, el} = await render();
    fixture.componentInstance.sections.set([
      {title: 'Overview', placement: 'top', items: [{label: 'Soon', icon: 'pi pi-clock', link: '/soon', pending: true}]},
    ]);
    fixture.detectChanges();

    const link = el.querySelector('.nav-item--pending .nav-links-link')!;
    expect(getComputedStyle(link, '::after').content).toBe('"soon"');
  });

  it('opens every group by default', async () => {
    const {el} = await render();

    const expanded = Array.from(el.querySelectorAll('.p-panelmenu-header.nav-group')).map((h) =>
      h.getAttribute('aria-expanded'),
    );
    expect(expanded).toEqual(['true', 'true', 'true']);
  });

  it('remembers closed groups by id, across instances', async () => {
    const first = await render();

    groupHeader(first.el, 'Tenant: Alpha').click();
    first.fixture.detectChanges();

    expect(JSON.parse(localStorage.getItem(CLOSED_GROUPS_KEY)!)).toEqual(['tenant']);

    // The tenant changes, the id does not: the group stays closed.
    TestBed.resetTestingModule();
    const second = await render();
    second.fixture.componentInstance.sections.set([
      SECTIONS[0],
      {...SECTIONS[1], title: 'Tenant: Beta'},
      ...SECTIONS.slice(2),
    ]);
    second.fixture.detectChanges();

    expect(groupHeader(second.el, 'Tenant: Beta').getAttribute('aria-expanded')).toBe('false');
    expect(groupHeader(second.el, 'Later').getAttribute('aria-expanded')).toBe('true');

    groupHeader(second.el, 'Tenant: Beta').click();
    second.fixture.detectChanges();

    expect(JSON.parse(localStorage.getItem(CLOSED_GROUPS_KEY)!)).toEqual([]);
  });

  it('ignores an unreadable stored state', async () => {
    localStorage.setItem(CLOSED_GROUPS_KEY, '{not json');
    const {el} = await render();

    expect(groupHeader(el, 'Later').getAttribute('aria-expanded')).toBe('true');
  });

  it('shows a rail of icons when collapsed, bottom sections apart', async () => {
    const {fixture, el, texts} = await render();

    fixture.componentInstance.collapsed.set(true);
    fixture.detectChanges();

    expect(el.querySelector('.sidebar--collapsed')).not.toBeNull();
    expect(texts('.sidebar-title')).toEqual([]);
    expect(el.querySelector('p-panelmenu')).toBeNull();
    const labels = (root: Element) => Array.from(root.querySelectorAll('a.nav-link')).map((a) => a.getAttribute('aria-label'));
    const [main, bottom] = Array.from(el.querySelectorAll('.sidebar-rail'));
    expect(labels(main)).toEqual(['Home', 'All Tenants', 'Patients', 'Reports']);
    expect(labels(bottom)).toEqual(['First steps']);
    // Between the three main sections.
    expect(main.querySelectorAll('.nav-separator').length).toBe(2);
    expect(el.querySelectorAll('.nav-link--pending').length).toBe(1);
  });
});
