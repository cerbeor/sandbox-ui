import {Component, viewChild} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {JsonViewerDialogComponent} from './json-viewer-dialog.component';

@Component({
  imports: [JsonViewerDialogComponent],
  template: `<sui-json-viewer-dialog [header]="header" />`,
})
class HostComponent {
  header = 'Response';
  readonly viewer = viewChild.required(JsonViewerDialogComponent);
}

async function render() {
  const fixture = TestBed.createComponent(HostComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const viewer = fixture.componentInstance.viewer();
  const show = async (text: string) => {
    viewer.open(text);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  };
  // p-dialog renders into the document body, not the host element.
  const dialog = () => document.querySelector('.p-dialog');
  return {fixture, viewer, show, dialog};
}

describe('JsonViewerDialogComponent', () => {
  afterEach(() => document.querySelectorAll('.p-dialog-mask, .p-dialog').forEach((n) => n.remove()));

  it('starts closed', async () => {
    const {viewer, dialog} = await render();

    expect(viewer.visible()).toBeFalse();
    expect(dialog()).toBeNull();
  });

  it('opens on parsed JSON and renders it as a tree', async () => {
    const {viewer, show, dialog} = await render();

    await show('{"resourceType":"Patient","id":"42"}');

    expect(viewer.visible()).toBeTrue();
    expect(viewer.json()).toEqual({resourceType: 'Patient', id: '42'});
    expect(dialog()?.querySelector('ngx-json-viewer')).not.toBeNull();
    expect(dialog()?.textContent).toContain('Patient');
  });

  it('scrolls long documents and themes the tree from the PrimeNG tokens', async () => {
    const {show, dialog} = await render();

    await show('{"a":1}');

    const container = dialog()?.querySelector('.json-viewer-container') as HTMLElement;
    const style = getComputedStyle(container);
    expect(style.overflowY).toBe('auto');
    // Only literal values: var(--p-*) resolves to '' unless an earlier spec loaded the theme.
    expect(style.getPropertyValue('--ngx-json-font-family')).toContain('Cascadia Code');
    expect(style.getPropertyValue('--ngx-json-null-bg').trim()).toBe('transparent');
  });

  it('shows the raw text with an error when it is not JSON', async () => {
    const {viewer, show} = await render();

    await show('MSH|^~\\&|not json');

    expect(viewer.json()).toEqual({error: 'Invalid JSON', raw: 'MSH|^~\\&|not json'});
    expect(viewer.visible()).toBeTrue();
  });

  it('copies the text as given, and says so for a moment', async () => {
    const {viewer, show, dialog, fixture} = await render();
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    jasmine.clock().install();
    try {
      await show('{"a" : 1}');
      const button = () => dialog()?.querySelector('.p-dialog-footer button') as HTMLButtonElement;
      expect(button().textContent).toContain('Copy to clipboard');

      button().click();
      await fixture.whenStable();
      fixture.detectChanges();

      expect(write).toHaveBeenCalledWith('{"a" : 1}');
      expect(viewer.copyState()).toBe('copied');
      expect(button().textContent).toContain('Copied');

      jasmine.clock().tick(2000);
      expect(viewer.copyState()).toBe('idle');
    } finally {
      jasmine.clock().uninstall();
    }
  });

  it('copies invalid JSON unchanged, and resets the button when opened again', async () => {
    const {viewer, show} = await render();
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();

    await show('MSH|^~\\&|not json');
    await viewer.copy();
    expect(write).toHaveBeenCalledWith('MSH|^~\\&|not json');
    expect(viewer.copyState()).toBe('copied');

    await show('{}');
    expect(viewer.copyState()).toBe('idle');
  });

  it('says the copy failed when the clipboard refuses', async () => {
    const {viewer, show, dialog, fixture} = await render();
    spyOn(navigator.clipboard, 'writeText').and.rejectWith(new Error('Denied'));

    await show('{}');
    await viewer.copy();
    fixture.detectChanges();

    expect(viewer.copyState()).toBe('failed');
    expect(dialog()?.querySelector('.p-dialog-footer button')?.textContent).toContain('Copy failed');
  });

  it('uses the header given by the host', async () => {
    const {show, dialog} = await render();

    await show('{}');

    expect(dialog()?.querySelector('.p-dialog-title')?.textContent).toContain('Response');
  });
});
