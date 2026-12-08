import {Component, signal} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {QrCodeCardComponent} from './qr-code-card.component';

const URI = 'shlink:/eyJ1cmwiOiJodHRwczovL2V4YW1wbGUub3JnIn0';

@Component({
  imports: [QrCodeCardComponent],
  template: `
    <sui-qr-code-card
      [header]="header()"
      [description]="description()"
      [codeUri]="uri()"
      [manifestUrl]="manifestUrl()"
      [flag]="flag()"
      [exp]="exp()"
      [createdAt]="createdAt()"
    />
  `,
})
class HostComponent {
  readonly header = signal<string | undefined>('Immunization record');
  readonly description = signal<string | undefined>('Scan to share');
  readonly uri = signal(URI);
  readonly manifestUrl = signal<string | undefined>('https://example.org/manifest');
  readonly flag = signal('');
  readonly exp = signal<number | undefined>(undefined);
  readonly createdAt = signal<string | undefined>(undefined);
}

async function render(setup: (host: HostComponent) => void = () => undefined) {
  const fixture = TestBed.createComponent(HostComponent);
  setup(fixture.componentInstance);
  fixture.detectChanges();
  await fixture.whenStable();
  fixture.detectChanges();
  const el = fixture.nativeElement as HTMLElement;
  const card = fixture.debugElement.children[0].componentInstance as QrCodeCardComponent;
  const tags = () => Array.from(el.querySelectorAll('p-tag')).map((t) => t.textContent?.trim());
  return {fixture, el, card, tags};
}

describe('QrCodeCardComponent', () => {
  it('renders the header, the URI and its QR code', async () => {
    const {el} = await render();

    expect(el.textContent).toContain('Immunization record');
    expect(el.querySelector('.code-value')?.textContent).toBe(URI);
    expect(el.querySelector('.label')?.textContent).toContain('SHLink URI');
    expect(el.querySelector('qrcode')).not.toBeNull();
  });

  it('centres the card title', async () => {
    const {el} = await render();

    const title = el.querySelector('.p-card-title') as HTMLElement;
    expect(title.textContent?.trim()).toBe('Immunization record');
    expect(getComputedStyle(title).textAlign).toBe('center');
  });

  it('shows no tags and no expiration without flags or validity', async () => {
    const {el, tags} = await render();

    expect(tags()).toEqual([]);
    expect(el.querySelector('.expiration')).toBeNull();
  });

  it('adds a tag per SHLink flag', async () => {
    const {tags} = await render((h) => h.flag.set('LPU'));

    expect(tags()).toEqual(['Passcode protected', 'Direct File', 'Long Term']);
  });

  it('computes the expiration from creation time and validity', async () => {
    const {el, card} = await render((h) => {
      h.createdAt.set('2026-01-01T00:00:00Z');
      h.exp.set(3600);
    });

    expect(card.expirationDate()?.toISOString()).toBe('2026-01-01T01:00:00.000Z');
    expect(el.querySelector('.expiration')?.textContent).toContain('Expires:');
  });

  it('shows no expiration when only one of the two is known', async () => {
    const {card} = await render((h) => h.exp.set(3600));

    expect(card.expirationDate()).toBeNull();
  });

  it('links to the manifest, or to the file for a direct-file link', async () => {
    const {fixture, el} = await render();

    const link = el.querySelector('a');
    expect(link?.getAttribute('href')).toBe('https://example.org/manifest');
    expect(link?.textContent).toContain('Manifest');

    fixture.componentInstance.flag.set('U');
    fixture.detectChanges();
    expect(el.querySelector('a')?.textContent).toContain('File');
  });

  it('omits the link when there is no manifest', async () => {
    const {el} = await render((h) => h.manifestUrl.set(undefined));

    expect(el.querySelector('a')).toBeNull();
  });

  it('copies the URI to the clipboard', async () => {
    const write = spyOn(navigator.clipboard, 'writeText').and.resolveTo();
    const {el} = await render();

    (el.querySelector('button[aria-label="Copy URI"]') as HTMLButtonElement).click();

    expect(write).toHaveBeenCalledWith(URI);
  });

  it('shows the actions it is given next to the manifest button', async () => {
    @Component({
      imports: [QrCodeCardComponent],
      template: `
        <sui-qr-code-card [codeUri]="uri" manifestUrl="https://example.org/manifest">
          <a suiCardActions href="https://example.org/jwks.json">Public keys</a>
          <span class="not-an-action">ignored</span>
        </sui-qr-code-card>
      `,
    })
    class WithActionsComponent {
      readonly uri = URI;
    }
    const fixture = TestBed.createComponent(WithActionsComponent);
    fixture.detectChanges();
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;

    const actions = Array.from(el.querySelectorAll('.card-actions > a')).map((a) => a.textContent?.trim());
    expect(actions).toEqual(['Manifest', 'Public keys']);
    expect(el.querySelector('.card-actions a[suiCardActions]')?.getAttribute('href')).toBe('https://example.org/jwks.json');
    expect(el.querySelector('.not-an-action')).toBeNull();
  });
});
