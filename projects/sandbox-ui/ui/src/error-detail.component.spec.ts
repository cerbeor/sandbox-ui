import {TestBed} from '@angular/core/testing';
import {DynamicDialogConfig, DynamicDialogRef} from 'primeng/dynamicdialog';
import {ErrorDetailComponent} from './error-detail.component';

async function render(data: unknown, withRef = true) {
  const ref = {close: jasmine.createSpy('close')};
  TestBed.configureTestingModule({
    providers: [
      {provide: DynamicDialogConfig, useValue: {data}},
      ...(withRef ? [{provide: DynamicDialogRef, useValue: ref}] : []),
    ],
  });
  const fixture = TestBed.createComponent(ErrorDetailComponent);
  fixture.detectChanges();
  await fixture.whenStable();
  const el = fixture.nativeElement as HTMLElement;
  const close = () => (el.querySelector('button.close') as HTMLButtonElement).click();
  return {el, ref, close};
}

describe('ErrorDetailComponent', () => {
  it('prints the error payload as JSON', async () => {
    const {el} = await render({error: 'ValidationError', traceId: 'abc-123'});

    const text = el.querySelector('.error-payload')?.textContent ?? '';
    expect(JSON.parse(text)).toEqual({error: 'ValidationError', traceId: 'abc-123'});
  });

  it('prints an empty object when the dialog has no data', async () => {
    const {el} = await render(undefined);

    expect(el.querySelector('.error-payload')?.textContent?.trim()).toBe('{}');
  });

  it('closes its dialog', async () => {
    const {ref, close} = await render({});

    close();

    expect(ref.close).toHaveBeenCalled();
  });

  it('ignores Close outside a dynamic dialog', async () => {
    const {close} = await render({}, false);

    expect(close).not.toThrow();
  });
});
