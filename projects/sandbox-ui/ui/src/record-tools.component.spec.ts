import {Component, signal} from '@angular/core';
import {By} from '@angular/platform-browser';
import {renderComponent} from '@cerbeor/sandbox-ui/testing';
import {Tooltip} from 'primeng/tooltip';
import {RecordTool, RecordToolsComponent} from './record-tools.component';

type Action = 'open' | 'edit' | 'send' | 'export';

const TOOLS: RecordTool<Action>[] = [
  {action: 'open', label: 'Open', icon: 'pi pi-external-link', tooltip: 'Open record', compact: true},
  {action: 'edit', label: 'Edit', icon: 'pi pi-pencil', tooltip: 'Edit record', compact: true},
  {action: 'send', label: 'Send', icon: 'pi pi-send', tooltip: 'Send message'},
  {action: 'export', label: 'Export', icon: 'pi pi-file-export', tooltip: 'Export bundle', pending: true},
];

@Component({
  imports: [RecordToolsComponent],
  template: `
    <sui-record-tools [tools]="tools()" [pendingNote]="note()" (toolSelect)="selected.push($event)">
      <span class="extra">Extra</span>
    </sui-record-tools>
  `,
})
class HostComponent {
  readonly tools = signal<RecordTool<Action>[]>(TOOLS);
  readonly note = signal('not implemented yet');
  readonly selected: Action[] = [];
}

async function render() {
  const h = await renderComponent(HostComponent);
  const button = (label: string) => h.query<HTMLButtonElement>(`button[aria-label="${label}"]`)!;
  return {...h, button};
}

describe('RecordToolsComponent', () => {
  it('renders a button per tool, in order', async () => {
    const h = await render();

    const labels = h.queryAll<HTMLButtonElement>('button').map((b) => b.getAttribute('aria-label'));
    expect(labels).toEqual(['Open', 'Edit', 'Send', 'Export']);
  });

  it('shows only the icon of compact tools, and the label of the others', async () => {
    const h = await render();

    expect(h.button('Edit').textContent?.trim()).toBe('');
    expect(h.button('Edit').querySelector('.pi-pencil')).not.toBeNull();
    expect(h.button('Send').textContent?.trim()).toBe('Send');
  });

  it('emits the action of the clicked tool', async () => {
    const h = await render();

    h.button('Send').click();
    h.button('Open').click();

    expect(h.component.selected).toEqual(['send', 'open']);
  });

  it('disables pending tools', async () => {
    const h = await render();

    expect(h.button('Export').disabled).toBeTrue();
    expect(h.button('Send').disabled).toBeFalse();
    h.button('Export').click();
    expect(h.component.selected).toEqual([]);
  });

  it('notes in the tooltip that a pending tool is not available', async () => {
    const h = await render();
    // One Tooltip directive per button, in tool order.
    const tooltips = () =>
      h.fixture.debugElement.queryAll(By.directive(Tooltip)).map((d) => d.injector.get(Tooltip).content);

    expect(tooltips()).toEqual(['Open record', 'Edit record', 'Send message', 'Export bundle (not implemented yet)']);

    h.component.note.set('coming soon');
    h.detectChanges();
    expect(tooltips()[3]).toBe('Export bundle (coming soon)');
  });

  it('projects extra content after the buttons', async () => {
    const h = await render();

    const bar = h.query('.tools')!;
    expect(bar.lastElementChild?.classList).toContain('extra');
  });

  it('renders nothing but the bar when there are no tools', async () => {
    const h = await render();
    h.component.tools.set([]);
    h.detectChanges();

    expect(h.queryAll('button').length).toBe(0);
  });
});
