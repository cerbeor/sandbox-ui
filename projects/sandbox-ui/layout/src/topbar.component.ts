import {ChangeDetectionStrategy, Component, inject, input, output} from '@angular/core';
import {RouterLink} from '@angular/router';
import {AUTH_ADAPTER} from '@cerbeor/sandbox-ui/core';
import {ThemeService} from '@cerbeor/sandbox-ui/theme';
import {ButtonModule} from 'primeng/button';
import {TooltipModule} from 'primeng/tooltip';
import {BreadcrumbItem} from './shell-context';

/**
 * Top bar: menu toggle and breadcrumb on the left, colour scheme, user and
 * logout on the right. Apps add their own pieces through the `topbarStart`
 * (after the breadcrumb) and `topbarEnd` (before the colour scheme button)
 * slots.
 */
@Component({
  selector: 'sui-topbar',
  imports: [RouterLink, ButtonModule, TooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="topbar">
      <div class="topbar-left">
        <p-button
          icon="pi pi-bars"
          [text]="true"
          severity="secondary"
          size="small"
          ariaLabel="Toggle navigation"
          (onClick)="menuToggle.emit()"
        />

        @if (breadcrumbs().length) {
          <nav class="breadcrumb" aria-label="Current context">
            @for (crumb of breadcrumbs(); track $index; let first = $first) {
              @if (!first) {
                <i class="pi pi-angle-right crumb-sep" aria-hidden="true"></i>
              }
              @if (crumb.link) {
                <a [routerLink]="crumb.link" class="crumb" [class.crumb--current]="crumb.current">
                  @if (crumb.icon) {
                    <i [class]="crumb.icon"></i>
                  }
                  {{ crumb.label }}
                </a>
              } @else {
                <span class="crumb" [class.crumb--current]="crumb.current">
                  @if (crumb.icon) {
                    <i [class]="crumb.icon"></i>
                  }
                  {{ crumb.label }}
                </span>
              }
            }
          </nav>
        }

        <ng-content select="[topbarStart]" />
      </div>

      <div class="topbar-right">
        <ng-content select="[topbarEnd]" />

        <p-button
          [icon]="theme.darkMode() ? 'pi pi-sun' : 'pi pi-moon'"
          [text]="true"
          severity="secondary"
          size="small"
          [pTooltip]="theme.darkMode() ? 'Switch to light mode' : 'Switch to dark mode'"
          tooltipPosition="bottom"
          ariaLabel="Toggle color scheme"
          (onClick)="theme.toggleDarkMode()"
        />

        @if (auth.username(); as name) {
          <span class="username"><i class="pi pi-user"></i>{{ name }}</span>
        }

        <p-button
          icon="pi pi-sign-out"
          label="Logout"
          [text]="true"
          severity="secondary"
          size="small"
          (onClick)="auth.logout()"
        />
      </div>
    </header>
  `,
  styleUrl: './topbar.component.scss',
})
export class TopbarComponent {
  protected readonly theme = inject(ThemeService);
  protected readonly auth = inject(AUTH_ADAPTER);

  readonly breadcrumbs = input<BreadcrumbItem[]>([]);
  readonly menuToggle = output<void>();
}
