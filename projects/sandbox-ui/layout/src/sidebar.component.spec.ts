import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {provideRouter} from '@angular/router';
import {NavSection} from './shell-context';
import {SidebarComponent} from './sidebar.component';

@Component({
  imports: [SidebarComponent],
  template: `<sui-sidebar title="Test Sandbox" icon="pi pi-shield" [sections]="sections()" [collapsed]="collapsed()" />`,
})
class HostComponent {
  readonly sections = signal<NavSection[]>([
    {
      title: 'Overview',
      items: [
        {label: 'Home', icon: 'pi pi-home', link: '/home', tooltip: 'Start here'},
        {label: 'Tenants', icon: 'pi pi-building', link: ['/t', 3, 'tenants']},
      ],
    },
    {title: 'Later', items: [{label: 'Reports', icon: 'pi pi-chart-bar', link: '/reports', pending: true}]},
  ]);
  readonly collapsed = signal(false);
}

async function render() {
  TestBed.configureTestingModule({providers: [provideRouter([])]});
  const fixture = TestBed.createComponent(HostComponent);
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    el,
    texts: (selector: string) => Array.from(el.querySelectorAll(selector)).map((n) => n.textContent?.trim()),
  };
}

describe('SidebarComponent', () => {
  it('shows the title, section headings and item labels', async () => {
    const {texts} = await render();

    expect(texts('.sidebar-title')).toEqual(['Test Sandbox']);
    expect(texts('.nav-section')).toEqual(['Overview', 'Later']);
    expect(texts('.nav-label')).toEqual(['Home', 'Tenants', 'Reports']);
  });

  it('links each item to its resolved route', async () => {
    const {el} = await render();

    const hrefs = Array.from(el.querySelectorAll('a.nav-link')).map((a) => a.getAttribute('href'));
    expect(hrefs).toEqual(['/home', '/t/3/tenants', '/reports']);
  });

  it('marks pending items with a "soon" badge', async () => {
    const {el} = await render();

    const pending = el.querySelectorAll('.nav-link--pending');
    expect(pending.length).toBe(1);
    expect(pending[0].querySelector('.nav-badge')?.textContent).toContain('soon');
  });

  it('shows icons only when collapsed', async () => {
    const {fixture, el, texts} = await render();

    fixture.componentInstance.collapsed.set(true);
    fixture.detectChanges();

    expect(texts('.nav-label')).toEqual([]);
    expect(texts('.sidebar-title')).toEqual([]);
    expect(el.querySelectorAll('.nav-separator').length).toBe(2);
    expect(el.querySelector('.sidebar--collapsed')).not.toBeNull();
  });
});
