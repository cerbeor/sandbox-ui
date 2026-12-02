import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {ThemeService} from '@cerbeor/sandbox-ui/theme';
import {EditorView} from '@codemirror/view';
import {CodeEditorComponent, CodeEditorLanguage} from './code-editor.component';

const VXU = 'MSH|^~\\&|EHR|Sandbox\nPID|1||123^^^MRN~456&x\\F\\';

@Component({
  imports: [CodeEditorComponent],
  template: `
    @if (shown()) {
      <sui-code-editor
        [(content)]="content"
        [readonly]="readonly()"
        [language]="language()"
        [height]="height()"
        placeholder="Paste a message"
      />
    }
  `,
})
class HostComponent {
  readonly shown = signal(true);
  readonly content = signal(VXU);
  readonly readonly = signal(false);
  readonly language = signal<CodeEditorLanguage>('hl7v2');
  readonly height = signal('auto');
}

async function render(setup: (host: HostComponent) => void = () => undefined) {
  const darkMode = signal(false);
  TestBed.configureTestingModule({providers: [{provide: ThemeService, useValue: {darkMode}}]});
  const fixture = TestBed.createComponent(HostComponent);
  setup(fixture.componentInstance);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const view = () => EditorView.findFromDOM(el.querySelector('.cm-editor') as HTMLElement)!;
  const settle = async () => {
    fixture.detectChanges();
    await fixture.whenStable();
  };
  /** Text of the tokens CodeMirror styled, i.e. highlighted. */
  const highlighted = () =>
    Array.from(el.querySelectorAll('.cm-line span'))
      .filter((s) => s.className)
      .map((s) => s.textContent);
  return {fixture, host: fixture.componentInstance, el, view, settle, darkMode, highlighted};
}

describe('CodeEditorComponent', () => {
  it('shows the bound content', async () => {
    const {view} = await render();

    expect(view().state.doc.toString()).toBe(VXU);
  });

  it('writes edits back to the bound content', async () => {
    const {host, view} = await render();

    view().dispatch({changes: {from: 0, insert: 'FHS|\n'}});

    expect(host.content()).toBe('FHS|\n' + VXU);
  });

  it('replaces the document when the host changes the content', async () => {
    const {host, view, settle} = await render();

    host.content.set('MSH|new');
    await settle();

    expect(view().state.doc.toString()).toBe('MSH|new');
  });

  it('shows the placeholder while empty', async () => {
    const {el} = await render((h) => h.content.set(''));

    expect(el.querySelector('.cm-placeholder')?.textContent).toBe('Paste a message');
  });

  it('highlights HL7v2 segments, separators and escapes', async () => {
    const {highlighted} = await render();

    expect(highlighted()).toEqual(
      jasmine.arrayContaining(['MSH', 'PID', '|', '^', '~', '&', '\\F\\']),
    );
  });

  it('switches language after creation', async () => {
    const {host, settle, highlighted} = await render();

    host.language.set('none');
    await settle();
    expect(highlighted()).toEqual([]);

    host.content.set('{"active": true, "count": 2}');
    host.language.set('json');
    await settle();
    expect(highlighted()).toEqual(jasmine.arrayContaining(['"active"', 'true', '2']));
  });

  it('becomes read-only and editable again', async () => {
    const {host, view, settle} = await render();

    host.readonly.set(true);
    await settle();
    expect(view().state.facet(EditorView.editable)).toBeFalse();

    host.readonly.set(false);
    await settle();
    expect(view().state.facet(EditorView.editable)).toBeTrue();
  });

  it('follows the dark mode of the ThemeService', async () => {
    const {view, darkMode, settle} = await render();
    expect(view().state.facet(EditorView.darkTheme)).toBeFalse();

    darkMode.set(true);
    await settle();

    expect(view().state.facet(EditorView.darkTheme)).toBeTrue();
  });

  it('applies a fixed height', async () => {
    const {el} = await render((h) => h.height.set('120px'));

    expect((el.querySelector('.cm-editor') as HTMLElement).getBoundingClientRect().height).toBe(120);
  });

  it('tears CodeMirror down with the component', async () => {
    const {host, view, settle} = await render();
    const destroy = spyOn(view(), 'destroy').and.callThrough();

    host.shown.set(false);
    await settle();

    expect(destroy).toHaveBeenCalled();
  });
});
