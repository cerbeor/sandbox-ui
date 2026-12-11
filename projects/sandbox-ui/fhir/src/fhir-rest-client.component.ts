import {ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, input, signal, viewChild} from '@angular/core';
import {takeUntilDestroyed} from '@angular/core/rxjs-interop';
import {FormsModule} from '@angular/forms';
import {CodeEditorComponent, JsonViewerDialogComponent} from '@cerbeor/sandbox-ui/ui';
import {ButtonModule} from 'primeng/button';
import {CardModule} from 'primeng/card';
import {InputTextModule} from 'primeng/inputtext';
import {MessageModule} from 'primeng/message';
import {SelectModule} from 'primeng/select';
import {TagModule} from 'primeng/tag';
import {TooltipModule} from 'primeng/tooltip';
import {Subscription} from 'rxjs';
import {
  capabilityResourceTypes,
  FhirRestClient,
  FhirRestOperation,
  FhirRestResponse,
  fhirRestUrl,
  parseJsonOrUndefined,
} from './fhir-rest';

/** Offered until the server's CapabilityStatement says otherwise. */
export const DEFAULT_FHIR_RESOURCE_TYPES: readonly string[] = [
  'Group',
  'Immunization',
  'ImmunizationRecommendation',
  'Observation',
  'Organization',
  'Patient',
  'Practitioner',
];

const OPERATIONS: {label: string; value: FhirRestOperation}[] = [
  {label: 'Create (POST)', value: 'create'},
  {label: 'Read (GET)', value: 'read'},
  {label: 'Update (PUT)', value: 'update'},
  {label: 'Delete (DELETE)', value: 'delete'},
  {label: 'Search (GET)', value: 'search'},
];

/**
 * FHIR REST test client: pick an operation and a resource type, send, read
 * the raw answer. Everything typed is sent as is — any resource type (the
 * list is only suggestions), any id, any body — so a test can probe how a
 * server handles wrong input. Error answers show their status and body.
 *
 * ```html
 * <sui-fhir-rest-client [baseUrl]="'/iis/fhir/' + tenant()" />
 * ```
 */
@Component({
  selector: 'sui-fhir-rest-client',
  imports: [
    FormsModule,
    ButtonModule,
    CardModule,
    InputTextModule,
    MessageModule,
    SelectModule,
    TagModule,
    TooltipModule,
    CodeEditorComponent,
    JsonViewerDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="fhir-rest-client">
      <p-message severity="warn">
        Test against a development FHIR server. Do not send real patient data.
      </p-message>

      <p-card header="Request">
        <div class="request">
          <div class="fields">
            <div class="field">
              <label for="sui-fhir-operation">Operation</label>
              <p-select
                inputId="sui-fhir-operation"
                [options]="operations"
                [ngModel]="operation()"
                (ngModelChange)="operation.set($event)"
                optionLabel="label"
                optionValue="value"
              />
            </div>
            <div class="field">
              <label for="sui-fhir-resource">Resource type</label>
              <p-select
                inputId="sui-fhir-resource"
                [options]="resourceTypes()"
                [ngModel]="resourceType()"
                (ngModelChange)="resourceType.set($event ?? '')"
                [editable]="true"
                placeholder="Any type, e.g. Patient"
              />
            </div>
            @if (needsId()) {
              <div class="field">
                <label for="sui-fhir-id">Id</label>
                <input
                  pInputText
                  id="sui-fhir-id"
                  [ngModel]="resourceId()"
                  (ngModelChange)="resourceId.set($event)"
                  placeholder="e.g. 123 or 123/_history/2"
                />
              </div>
            }
          </div>

          @if (operation() === 'search') {
            <div class="field">
              <label for="sui-fhir-query">Query</label>
              <input
                pInputText
                id="sui-fhir-query"
                [ngModel]="query()"
                (ngModelChange)="query.set($event)"
                placeholder="e.g. family=Doe&birthdate=2020-01-01"
              />
            </div>
          }
          @if (needsBody()) {
            <sui-code-editor
              [content]="body()"
              (contentChange)="body.set($event)"
              language="json"
              placeholder="Resource JSON (sent as typed)"
              height="300px"
            />
          }

          <!-- The request on the left; Clear and Send at the right edge, Send last, as in a form footer. -->
          <div class="actions">
            <div class="info">
              <code class="url">{{ method() }} {{ url() }}</code>
              <a [href]="metadataUrl()" target="_blank" rel="noopener">
                <p-button label="Server metadata" icon="pi pi-external-link" severity="secondary" [text]="true" size="small" />
              </a>
            </div>
            <p-button label="Clear response" icon="pi pi-times" severity="secondary" [outlined]="true" (onClick)="response.set(null)" />
            <p-button label="Send" icon="pi pi-send" [loading]="sending()" (onClick)="send()" />
          </div>
        </div>
      </p-card>

      @if (response(); as r) {
        <p-card>
          <ng-template #header>
            <div class="response-header">
              <p-tag [severity]="r.ok ? 'success' : 'danger'" [value]="statusLabel(r)" />
              @if (r.location) {
                <code class="location">{{ r.location }}</code>
              }
              <span class="spacer"></span>
              <p-button icon="pi pi-copy" [rounded]="true" [text]="true" size="small" pTooltip="Copy" ariaLabel="Copy" (onClick)="copy(r.body)" />
              <p-button icon="pi pi-eye" [rounded]="true" [text]="true" size="small" pTooltip="View JSON" ariaLabel="View JSON" (onClick)="jsonViewer().open(r.body)" />
            </div>
          </ng-template>
          <!-- The body exactly as served: re-indenting would hide duplicate keys or odd numbers. -->
          @if (r.body) {
            <sui-code-editor [content]="r.body" [readonly]="true" language="json" height="300px" />
          } @else {
            <p class="empty">No body.</p>
          }
        </p-card>
      }

      <sui-json-viewer-dialog header="Response" />
    </div>
  `,
  styles: `
    .fhir-rest-client,
    .request {
      display: flex;
      flex-direction: column;
      gap: 1rem;
    }
    .fields,
    .actions,
    .response-header {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.75rem;
    }
    .response-header {
      padding: 1rem 1.25rem 0;
    }
    .fields {
      align-items: flex-end;
    }
    .field p-select,
    .field input {
      width: 100%;
    }
    .field {
      display: flex;
      flex-direction: column;
      gap: 0.375rem;
      flex: 1;
      min-width: 12rem;
    }
    .url,
    .location {
      font-size: 0.85rem;
      word-break: break-all;
    }
    .spacer {
      flex: 1;
    }
    .info {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.25rem;
      flex: 1;
      min-width: 12rem;
    }
    .empty {
      margin: 0;
      color: var(--p-text-muted-color);
    }
  `,
})
export class FhirRestClientComponent {
  private readonly client = inject(FhirRestClient);
  private readonly destroyRef = inject(DestroyRef);

  /** Server base the requests go to, e.g. `/ehr/fhir/R5/2`. */
  readonly baseUrl = input.required<string>();

  protected readonly jsonViewer = viewChild.required(JsonViewerDialogComponent);
  protected readonly operations = OPERATIONS;

  readonly operation = signal<FhirRestOperation>('read');
  readonly resourceType = signal('Patient');
  readonly resourceId = signal('');
  readonly query = signal('');
  readonly body = signal('');
  readonly response = signal<FhirRestResponse | null>(null);
  readonly sending = signal(false);
  /** From the server's CapabilityStatement, or the defaults. */
  readonly resourceTypes = signal<string[]>([...DEFAULT_FHIR_RESOURCE_TYPES]);

  protected readonly needsId = computed(() => ['read', 'update', 'delete'].includes(this.operation()));
  protected readonly needsBody = computed(() => ['create', 'update'].includes(this.operation()));
  protected readonly method = computed(
    () => ({create: 'POST', update: 'PUT', delete: 'DELETE', read: 'GET', search: 'GET'})[this.operation()],
  );
  protected readonly url = computed(() =>
    fhirRestUrl({
      baseUrl: this.baseUrl(),
      operation: this.operation(),
      resourceType: this.resourceType(),
      id: this.resourceId(),
      query: this.query(),
    }),
  );
  protected readonly metadataUrl = computed(() => `${this.baseUrl().replace(/\/+$/, '')}/metadata`);

  private pending?: Subscription;

  constructor() {
    // Suggest the server's resource types; keep the defaults if it has none.
    effect((onCleanup) => {
      const sub = this.client.metadata(this.baseUrl()).subscribe((r) => {
        const types = capabilityResourceTypes(parseJsonOrUndefined(r.body));
        this.resourceTypes.set(types.length ? types : [...DEFAULT_FHIR_RESOURCE_TYPES]);
      });
      onCleanup(() => sub.unsubscribe());
    });
  }

  send(): void {
    this.pending?.unsubscribe();
    this.sending.set(true);
    this.response.set(null);
    this.pending = this.client
      .send({
        baseUrl: this.baseUrl(),
        operation: this.operation(),
        resourceType: this.resourceType(),
        id: this.resourceId(),
        query: this.query(),
        body: this.body(),
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe((r) => {
        this.response.set(r);
        this.sending.set(false);
      });
  }

  protected statusLabel(r: FhirRestResponse): string {
    return r.status === 0 ? 'No answer' : `${r.status} ${r.statusText}`.trim();
  }

  protected copy(text: string): void {
    void navigator.clipboard?.writeText(text);
  }
}
