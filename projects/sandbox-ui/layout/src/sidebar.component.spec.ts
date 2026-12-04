import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {NavSection} from './shell-context';
import {CLOSED_GROUPS_KEY, SIDEBAR_WIDTH, SIDEBAR_WIDTH_KEY, SidebarComponent} from './sidebar.component';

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

/** Tenant › Facility › Quality, as the EHR nests them. */
const NESTED: NavSection[] = [
  {
    title: 'Tenant',
    items: [{label: 'Facilities', icon: 'pi pi-sitemap', link: '/t/3/facilities'}],
    sections: [
      {
        title: 'Facility',
        placement: 'bottom',
        items: [{label: 'Dashboard', icon: 'pi pi-th-large', link: '/t/3/f/5/dashboard'}],
        sections: [{title: 'Quality', items: [{label: 'Issues', icon: 'pi pi-flag', link: '/t/3/f/5/feedback'}]}],
      },
    ],
  },
  {title: 'Tutorials', placement: 'bottom', items: [{label: 'First steps', icon: 'pi pi-flag', link: '/steps'}]},
];

function nestedHeader(el: HTMLElement, title: string): HTMLElement {
  const header = Array.from(el.querySelectorAll<HTMLElement>('.p-panelmenu-item.nav-group--nested')).find(
    (h) => h.querySelector(':scope > .p-panelmenu-item-content')?.textContent?.trim() === title,
  );
  if (!header) throw new Error(`no nested "${title}" group`);
  return header;
}

describe('SidebarComponent', () => {
  beforeEach(() => [CLOSED_GROUPS_KEY, SIDEBAR_WIDTH_KEY].forEach((key) => localStorage.removeItem(key)));
  afterEach(() => [CLOSED_GROUPS_KEY, SIDEBAR_WIDTH_KEY].forEach((key) => localStorage.removeItem(key)));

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

  it("indents group items slightly, without the browser's list padding", async () => {
    const {el} = await render();

    // PanelMenu's classless wrapper list would otherwise get 40px.
    const wrapper = el.querySelector('.nav-menu ul:not(.p-panelmenu-root-list)')!;
    expect(getComputedStyle(wrapper).paddingLeft).toBe('0px');
    expect(getComputedStyle(el.querySelector('.p-panelmenu-root-list')!).paddingLeft).toBe('8px');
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

  describe('nested groups', () => {
    async function renderNested() {
      const rendered = await render();
      rendered.fixture.componentInstance.sections.set(NESTED);
      rendered.fixture.detectChanges();
      await rendered.fixture.whenStable();
      rendered.fixture.detectChanges();
      return rendered;
    }

    it('shows a group inside its parent, after the parent\'s items, open by default', async () => {
      const {el, texts} = await renderNested();

      const main = el.querySelector('.sidebar-main')!;
      // One top-level group; the nested one is not pulled to the bottom by its own placement.
      expect(texts('.p-panelmenu-header.nav-group .p-panelmenu-header-label', main)).toEqual(['Tenant']);
      const facility = nestedHeader(el, 'Facility');
      expect(main.contains(facility)).toBeTrue();
      expect(facility.getAttribute('aria-expanded')).toBe('true');
      expect(nestedHeader(el, 'Quality').getAttribute('aria-expanded')).toBe('true');
      // Its parent's items come first, then the group with its items, then the group inside it.
      expect(texts('.p-panelmenu-item-label', main)).toEqual(['Facilities', 'Facility', 'Dashboard', 'Quality', 'Issues']);
      const hrefs = Array.from(main.querySelectorAll('a.p-panelmenu-item-link[href]')).map((a) => a.getAttribute('href'));
      expect(hrefs).toEqual(['/t/3/facilities', '/t/3/f/5/dashboard', '/t/3/f/5/feedback']);
    });

    it('indents a nested group one step more and titles it like a section', async () => {
      const {el} = await renderNested();

      const facility = nestedHeader(el, 'Facility');
      const list = facility.querySelector('.p-panelmenu-submenu') as HTMLElement;
      expect(getComputedStyle(list).paddingLeft).toBe('8px');
      const label = facility.querySelector(':scope > .p-panelmenu-item-content .p-panelmenu-item-label')!;
      expect(getComputedStyle(label).textTransform).toBe('uppercase');
    });

    it('remembers a nested group closed, and leaves its parent open', async () => {
      const first = await renderNested();

      (nestedHeader(first.el, 'Facility').querySelector('.p-panelmenu-item-content') as HTMLElement).click();
      first.fixture.detectChanges();
      expect(JSON.parse(localStorage.getItem(CLOSED_GROUPS_KEY)!)).toEqual(['Facility']);
      expect(nestedHeader(first.el, 'Facility').getAttribute('aria-expanded')).toBe('false');
      expect(groupHeader(first.el, 'Tenant').getAttribute('aria-expanded')).toBe('true');

      TestBed.resetTestingModule();
      const second = await renderNested();
      expect(nestedHeader(second.el, 'Facility').getAttribute('aria-expanded')).toBe('false');
      expect(nestedHeader(second.el, 'Quality').getAttribute('aria-expanded')).toBe('true');
    });

    it('lists nested groups after their parent on the collapsed rail', async () => {
      const {fixture, el} = await renderNested();

      fixture.componentInstance.collapsed.set(true);
      fixture.detectChanges();

      const labels = (root: Element) => Array.from(root.querySelectorAll('a.nav-link')).map((a) => a.getAttribute('aria-label'));
      const [main, bottom] = Array.from(el.querySelectorAll('.sidebar-rail'));
      expect(labels(main)).toEqual(['Facilities', 'Dashboard', 'Issues']);
      expect(main.querySelectorAll('.nav-separator').length).toBe(2);
      expect(labels(bottom)).toEqual(['First steps']);
    });
  });

  describe('resizing', () => {
    function parts(el: HTMLElement) {
      return {nav: el.querySelector<HTMLElement>('.sidebar')!, handle: el.querySelector<HTMLElement>('.sidebar-resizer')!};
    }

    function pointer(target: HTMLElement, type: string, clientX: number) {
      target.dispatchEvent(new PointerEvent(type, {bubbles: true, clientX, button: 0, pointerId: 1}));
    }

    it('starts at the default width, exposed on the handle', async () => {
      const {el} = await render();
      const {nav, handle} = parts(el);

      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.initial}px`);
      expect(handle.getAttribute('role')).toBe('separator');
      expect(handle.getAttribute('aria-valuenow')).toBe(String(SIDEBAR_WIDTH.initial));
    });

    it('follows a drag, clamped, and remembers the width', async () => {
      const {fixture, el} = await render();
      const {nav, handle} = parts(el);

      pointer(handle, 'pointerdown', 500);
      pointer(handle, 'pointermove', 560);
      fixture.detectChanges();
      expect(nav.classList).toContain('sidebar--resizing');
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.initial + 60}px`);

      pointer(handle, 'pointermove', 2000);
      pointer(handle, 'pointerup', 2000);
      fixture.detectChanges();
      expect(nav.classList).not.toContain('sidebar--resizing');
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.max}px`);
      expect(localStorage.getItem(SIDEBAR_WIDTH_KEY)).toBe(String(SIDEBAR_WIDTH.max));

      // Moves after the drag ended change nothing.
      pointer(handle, 'pointermove', 0);
      fixture.detectChanges();
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.max}px`);
    });

    it('resizes from the keyboard and resets on double-click', async () => {
      const {fixture, el} = await render();
      const {nav, handle} = parts(el);
      const key = (k: string) => handle.dispatchEvent(new KeyboardEvent('keydown', {key: k, bubbles: true}));

      key('ArrowRight');
      fixture.detectChanges();
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.initial + 16}px`);

      key('ArrowLeft');
      key('ArrowLeft');
      fixture.detectChanges();
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.initial - 16}px`);

      key('Home');
      fixture.detectChanges();
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.min}px`);

      key('End');
      key('Tab');
      fixture.detectChanges();
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.max}px`);

      handle.dispatchEvent(new MouseEvent('dblclick', {bubbles: true}));
      fixture.detectChanges();
      expect(nav.style.width).toBe(`${SIDEBAR_WIDTH.initial}px`);
    });

    it('restores the remembered width, clamped, and ignores a bad value', async () => {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, '320');
      expect(parts((await render()).el).nav.style.width).toBe('320px');

      TestBed.resetTestingModule();
      localStorage.setItem(SIDEBAR_WIDTH_KEY, '9999');
      expect(parts((await render()).el).nav.style.width).toBe(`${SIDEBAR_WIDTH.max}px`);

      TestBed.resetTestingModule();
      localStorage.setItem(SIDEBAR_WIDTH_KEY, 'wide');
      expect(parts((await render()).el).nav.style.width).toBe(`${SIDEBAR_WIDTH.initial}px`);
    });

    it('has no handle and no custom width when collapsed', async () => {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, '320');
      const {fixture, el} = await render();

      fixture.componentInstance.collapsed.set(true);
      fixture.detectChanges();

      expect(el.querySelector('.sidebar-resizer')).toBeNull();
      expect(el.querySelector<HTMLElement>('.sidebar')!.style.width).toBe('');
    });
  });
});
