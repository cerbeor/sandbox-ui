import {ChangeDetectionStrategy, Component, input} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';
import {TooltipModule} from 'primeng/tooltip';
import {NavSection} from './shell-context';

/** Navigation sidebar. Collapsed, it shows icons only with the labels as tooltips. */
@Component({
  selector: 'sui-sidebar',
  imports: [RouterLink, RouterLinkActive, TooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <nav class="sidebar" [class.sidebar--collapsed]="collapsed()">
      <div class="sidebar-header">
        @if (icon(); as icon) {
          <i [class]="icon"></i>
        }
        @if (!collapsed()) {
          <span class="sidebar-title">{{ title() }}</span>
        }
      </div>

      <ul class="sidebar-nav">
        @for (section of sections(); track section.title) {
          @if (!collapsed()) {
            <li class="nav-section">{{ section.title }}</li>
          } @else {
            <li class="nav-separator" aria-hidden="true"></li>
          }

          @for (item of section.items; track item.label) {
            <li>
              <a
                class="nav-link"
                [class.nav-link--pending]="item.pending"
                [routerLink]="item.link"
                routerLinkActive="active"
                [pTooltip]="collapsed() ? item.label : (item.tooltip ?? '')"
                tooltipPosition="right"
              >
                <i [class]="item.icon"></i>
                @if (!collapsed()) {
                  <span class="nav-label">{{ item.label }}</span>
                  @if (item.pending) {
                    <span class="nav-badge">soon</span>
                  }
                }
              </a>
            </li>
          }
        }
      </ul>
    </nav>
  `,
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly title = input.required<string>();
  readonly icon = input<string>();
  readonly sections = input.required<NavSection[]>();
  readonly collapsed = input(false);
}
