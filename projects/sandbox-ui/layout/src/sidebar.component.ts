import {NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, input, ViewEncapsulation} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';
import {MenuItem} from 'primeng/api';
import {PanelMenuModule} from 'primeng/panelmenu';
import {TooltipModule} from 'primeng/tooltip';
import {NavItem, NavSection} from './shell-context';

/** localStorage key holding the ids of the groups the user closed. */
export const CLOSED_GROUPS_KEY = 'sui-sidebar-closed-groups';

function readClosedGroups(): Set<string> {
  try {
    const stored = JSON.parse(localStorage.getItem(CLOSED_GROUPS_KEY) ?? '[]');
    return new Set(Array.isArray(stored) ? stored.filter((id) => typeof id === 'string') : []);
  } catch {
    return new Set();
  }
}

function sectionId(section: NavSection): string {
  return section.id ?? section.title;
}

/**
 * Navigation sidebar. Sections placed 'top' are plain links under the
 * header; the others are collapsible groups on PrimeNG's PanelMenu, and
 * 'bottom' groups are pinned to the bottom. Which groups are closed is
 * remembered across reloads. Collapsed, the sidebar is a rail of icons with
 * the labels as tooltips.
 */
@Component({
  selector: 'sui-sidebar',
  imports: [NgTemplateOutlet, RouterLink, RouterLinkActive, PanelMenuModule, TooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  // Styles reach PanelMenu's own elements, so they are not encapsulated;
  // every rule is scoped under the host's .sui-sidebar class instead.
  encapsulation: ViewEncapsulation.None,
  host: {class: 'sui-sidebar'},
  template: `
    <nav class="sidebar" [class.sidebar--collapsed]="collapsed()" aria-label="Main navigation">
      <div class="sidebar-header">
        @if (icon(); as icon) {
          <i [class]="icon"></i>
        }
        @if (!collapsed()) {
          <span class="sidebar-title">{{ title() }}</span>
        }
      </div>

      @if (collapsed()) {
        <div class="sidebar-body">
          <ul class="sidebar-rail">
            @for (section of mainSections(); track section.title; let first = $first) {
              @if (!first) {
                <li class="nav-separator" aria-hidden="true"></li>
              }
              @for (item of section.items; track item.label) {
                <ng-container *ngTemplateOutlet="railLink; context: {$implicit: item}" />
              }
            }
          </ul>
          @if (bottomSections().length) {
            <ul class="sidebar-rail sidebar-bottom">
              @for (section of bottomSections(); track section.title; let first = $first) {
                @if (!first) {
                  <li class="nav-separator" aria-hidden="true"></li>
                }
                @for (item of section.items; track item.label) {
                  <ng-container *ngTemplateOutlet="railLink; context: {$implicit: item}" />
                }
              }
            </ul>
          }
        </div>
      } @else {
        <div class="sidebar-body">
          <div class="sidebar-main">
            <!-- Plain links: PanelMenu would make them accordion headers that open nothing. -->
            @if (topItems().length) {
              <ul class="nav-links">
                @for (item of topItems(); track item.label) {
                  <li [class.nav-item--pending]="item.pending">
                    <a
                      class="nav-links-link"
                      [routerLink]="item.link"
                      routerLinkActive="active"
                      ariaCurrentWhenActive="page"
                      [pTooltip]="item.tooltip ?? ''"
                      tooltipPosition="right"
                    >
                      <i class="nav-links-icon" [class]="item.icon"></i>
                      <span class="nav-links-label">{{ item.label }}</span>
                    </a>
                  </li>
                }
              </ul>
            }
            @if (groupMenu().length) {
              <p-panelmenu class="nav-menu" [model]="groupMenu()" [multiple]="true" />
            }
          </div>
          @if (bottomMenu().length) {
            <div class="sidebar-bottom">
              <p-panelmenu class="nav-menu" [model]="bottomMenu()" [multiple]="true" />
            </div>
          }
        </div>
      }
    </nav>

    <ng-template #railLink let-item>
      <li>
        <a
          class="nav-link"
          [class.nav-link--pending]="item.pending"
          [routerLink]="item.link"
          routerLinkActive="active"
          [pTooltip]="item.label"
          tooltipPosition="right"
          [attr.aria-label]="item.label"
        >
          <i [class]="item.icon"></i>
        </a>
      </li>
    </ng-template>
  `,
  styleUrl: './sidebar.component.scss',
})
export class SidebarComponent {
  readonly title = input.required<string>();
  readonly icon = input<string>();
  readonly sections = input.required<NavSection[]>();
  readonly collapsed = input(false);

  /** Not a signal: PanelMenu opens and closes its groups itself, this only remembers it. */
  private readonly closedGroups = readClosedGroups();

  protected readonly topSections = computed(() => this.sections().filter((s) => s.placement === 'top'));
  protected readonly groupSections = computed(() => this.sections().filter((s) => !s.placement));
  protected readonly bottomSections = computed(() => this.sections().filter((s) => s.placement === 'bottom'));
  /** Top and middle sections, as the collapsed rail lists them. */
  protected readonly mainSections = computed(() => [...this.topSections(), ...this.groupSections()]);

  protected readonly topItems = computed<NavItem[]>(() => this.topSections().flatMap((s) => s.items));
  protected readonly groupMenu = computed<MenuItem[]>(() => this.groupSections().map((s) => this.toGroup(s)));
  protected readonly bottomMenu = computed<MenuItem[]>(() => this.bottomSections().map((s) => this.toGroup(s)));

  private toGroup(section: NavSection): MenuItem {
    const id = sectionId(section);
    return {
      label: section.title,
      styleClass: 'nav-group',
      expanded: !this.closedGroups.has(id),
      items: section.items.map(toMenuItem),
      // Runs before PanelMenu flips `expanded`.
      command: ({item}) => this.remember(id, !item?.expanded),
    };
  }

  private remember(id: string, open: boolean): void {
    if (open) {
      this.closedGroups.delete(id);
    } else {
      this.closedGroups.add(id);
    }
    try {
      localStorage.setItem(CLOSED_GROUPS_KEY, JSON.stringify([...this.closedGroups]));
    } catch {
      // Storage unavailable (private mode, quota): the state just isn't kept.
    }
  }
}

function toMenuItem(item: NavItem): MenuItem {
  return {
    label: item.label,
    icon: item.icon,
    routerLink: item.link,
    tooltip: item.tooltip,
    tooltipOptions: {tooltipPosition: 'right'},
    // PanelMenu 21 never renders a sub-item's `badge`: the "soon" tag is drawn in CSS.
    styleClass: item.pending ? 'nav-item--pending' : undefined,
  };
}
