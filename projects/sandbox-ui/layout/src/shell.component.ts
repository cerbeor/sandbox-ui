import {ChangeDetectionStrategy, Component, inject, input, signal} from '@angular/core';
import {RouterOutlet} from '@angular/router';
import {CONTEXT_PROVIDER} from './shell-context';
import {SidebarComponent} from './sidebar.component';
import {TopbarComponent} from './topbar.component';

/**
 * The application frame: sidebar, top bar and the routed page. Navigation
 * and breadcrumb come from the app's CONTEXT_PROVIDER; the user and logout
 * from its AUTH_ADAPTER. Put `topbarStart` / `topbarEnd` on child elements
 * to add app-specific pieces to the top bar.
 */
@Component({
  selector: 'sui-shell',
  imports: [RouterOutlet, SidebarComponent, TopbarComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="layout" [class.layout--collapsed]="collapsed()">
      <sui-sidebar
        [title]="title()"
        [icon]="icon()"
        [sections]="context.navSections()"
        [collapsed]="collapsed()"
      />
      <div class="layout-main">
        <sui-topbar [breadcrumbs]="context.breadcrumbs()" (menuToggle)="toggleSidebar()">
          <ng-container ngProjectAs="[topbarStart]"><ng-content select="[topbarStart]" /></ng-container>
          <ng-container ngProjectAs="[topbarEnd]"><ng-content select="[topbarEnd]" /></ng-container>
        </sui-topbar>
        <main class="layout-content">
          <router-outlet />
        </main>
      </div>
    </div>
  `,
  styles: `
    @use '../../theme/styles/variables' as v;

    .layout {
      display: flex;
      height: 100vh;
      overflow: hidden;
    }

    .layout-main {
      flex: 1;
      display: flex;
      flex-direction: column;
      min-width: 0;
    }

    .layout-content {
      flex: 1;
      overflow-y: auto;
      padding: v.$spacing-md;
      background: var(--app-bg);
    }
  `,
})
export class ShellComponent {
  protected readonly context = inject(CONTEXT_PROVIDER);

  /** App name in the sidebar header. */
  readonly title = input.required<string>();
  /** PrimeIcons class shown before the title. */
  readonly icon = input<string>();

  readonly collapsed = signal(false);

  toggleSidebar(): void {
    this.collapsed.update((value) => !value);
  }
}
