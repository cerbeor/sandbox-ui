import {TestBed} from '@angular/core/testing';
import {LoadingSpinnerComponent} from './loading-spinner.component';

describe('LoadingSpinnerComponent', () => {
  it('renders a centred progress spinner', async () => {
    const fixture = TestBed.createComponent(LoadingSpinnerComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const container = el.querySelector('.spinner-container') as HTMLElement;
    expect(container.querySelector('p-progressspinner')).not.toBeNull();
    expect(getComputedStyle(container).justifyContent).toBe('center');
  });
});
