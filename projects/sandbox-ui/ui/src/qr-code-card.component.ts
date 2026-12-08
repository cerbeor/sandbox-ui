import {DatePipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, input} from '@angular/core';
import {QRCodeComponent} from 'angularx-qrcode';
import {Button} from 'primeng/button';
import {Card} from 'primeng/card';
import {Tag} from 'primeng/tag';

/**
 * Card showing a SMART Health Link (or any URI) as a QR code, with the URI
 * itself, a copy button and a link to its manifest or file.
 *
 * `flag` takes the SHLink flags: `P` (passcode protected), `U` (direct file)
 * and `L` (long term) each add a tag. When both `exp` (seconds of validity)
 * and `createdAt` are set, the card shows when the link expires.
 *
 * Elements marked `suiCardActions` are shown next to the manifest button:
 *
 * ```html
 * <sui-qr-code-card [codeUri]="uri" [manifestUrl]="manifest">
 *   <a suiCardActions pButton [href]="keysUrl">Public keys</a>
 * </sui-qr-code-card>
 * ```
 */
@Component({
  selector: 'sui-qr-code-card',
  imports: [Card, Button, Tag, DatePipe, QRCodeComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-card [header]="header()" [pt]="cardPt">
      <div class="card-body">
        <qrcode
          [qrdata]="codeUri()"
          [errorCorrectionLevel]="'M'"
          [width]="250"
          [elementType]="'img'"
          class="qr-code"
        />
        <div class="tags">
          @if (passcodeProtected()) {
            <p-tag value="Passcode protected" icon="pi pi-lock" severity="warn" />
          }
          @if (directFile()) {
            <p-tag value="Direct File" icon="pi pi-file" severity="info" />
          }
          @if (longTerm()) {
            <p-tag value="Long Term" icon="pi pi-clock" severity="success" />
          }
        </div>
        @if (expirationDate(); as expiration) {
          <span class="expiration">Expires: {{ expiration | date: 'medium' }}</span>
        }
        <div class="code-uri">
          <span class="label">
            {{ uriLabel() }}
            <span class="spacer"></span>
            <p-button
              icon="pi pi-copy"
              [rounded]="true"
              [text]="true"
              size="small"
              ariaLabel="Copy URI"
              (onClick)="copyToClipboard()"
            />
          </span>
          <code class="code-value">{{ codeUri() }}</code>
        </div>
      </div>
      <ng-template #footer>
        <span class="card-description">
          {{ description() }}
        </span>
        <div class="card-actions">
          @if (manifestUrl()) {
            <a [href]="manifestUrl()" target="_blank">
              <p-button
                [label]="directFile() ? 'File' : 'Manifest'"
                icon="pi pi-external-link"
                severity="secondary"
                [outlined]="true"
              />
            </a>
          }
          <ng-content select="[suiCardActions]" />
        </div>
      </ng-template>
    </p-card>
  `,
  styles: `
    .card-body {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 0.75rem;
    }
    .qr-code {
      display: block;
      max-width: 250px;
      margin: 0 auto;
    }
    .tags {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      justify-content: center;
    }
    .expiration {
      font-size: 0.8rem;
      color: var(--p-text-muted-color);
    }
    .code-uri {
      width: 100%;
      .label {
        display: flex;
        align-items: center;
        gap: 0.25rem;
        font-size: 0.75rem;
        color: var(--p-text-muted-color);
        text-transform: uppercase;
        letter-spacing: 0.05em;
        margin-bottom: 0.25rem;
      }
    }
    .code-value {
      display: block;
      font-size: 0.75rem;
      word-break: break-all;
      background: var(--p-content-background);
      padding: 0.5rem;
      border-radius: 4px;
      max-height: 60px;
      overflow-y: auto;
    }
    .card-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
    }
    .card-actions:empty {
      display: none;
    }
    .card-description {
      font-size: 0.8rem;
      color: var(--p-text-muted-color);
    }
    .spacer {
      flex: 1;
    }
  `,
})
export class QrCodeCardComponent {
  /** Centres the card title without global CSS reaching into p-card. */
  protected readonly cardPt = {title: {style: {'text-align': 'center'}}};

  readonly header = input<string | undefined>('');
  readonly description = input<string | undefined>('');
  readonly codeUri = input('');
  readonly uriLabel = input('SHLink URI');
  readonly manifestUrl = input<string | undefined>('');
  readonly flag = input('');
  readonly exp = input<number | undefined>();
  readonly createdAt = input<string | undefined>();

  readonly passcodeProtected = computed(() => this.flag().includes('P'));
  readonly directFile = computed(() => this.flag().includes('U'));
  readonly longTerm = computed(() => this.flag().includes('L'));
  readonly expirationDate = computed(() => {
    const exp = this.exp();
    const createdAt = this.createdAt();
    if (!exp || !createdAt) return null;
    return new Date(new Date(createdAt).getTime() + exp * 1000);
  });

  copyToClipboard(): void {
    void navigator.clipboard.writeText(this.codeUri());
  }
}
