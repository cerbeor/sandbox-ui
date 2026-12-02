import {ChangeDetectionStrategy, Component} from '@angular/core';
import {ProgressSpinner} from 'primeng/progressspinner';

/** Centred progress spinner for a page or panel that is loading. */
@Component({
  selector: 'sui-loading-spinner',
  imports: [ProgressSpinner],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="spinner-container">
      <p-progressspinner strokeWidth="4" />
    </div>
  `,
  styles: `
    .spinner-container {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: 2rem;
    }
  `,
})
export class LoadingSpinnerComponent {}
