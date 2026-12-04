import {NgTemplateOutlet} from '@angular/common';
import {ChangeDetectionStrategy, Component, computed, input, signal, ViewEncapsulation} from '@angular/core';
import {RouterLink, RouterLinkActive} from '@angular/router';
import {MenuItem} from 'primeng/api';
import {PanelMenuModule} from 'primeng/panelmenu';
import {TooltipModule} from 'primeng/tooltip';
import {NavItem, NavSection} from './shell-context';

/** localStorage key holding the ids of the groups the user closed. */
export const CLOSED_GROUPS_KEY = 'sui-sidebar-closed-groups';
/** localStorage key holding the width the user dragged the sidebar to. */
export const SIDEBAR_WIDTH_KEY = 'sui-sidebar-width';
/** Default (the theme's $sidebar-width), minimum and maximum widths in px. */
export const SIDEBAR_WIDTH = {initial: 260, min: 200, max: 480};
/** Arrow-key step when resizing from the keyboard. */
const KEY_STEP = 16;

function clampWidth(width: number): number {
  return Math.min(SIDEBAR_WIDTH.max, Math.max(SIDEBAR_WIDTH.min, Math.round(width)));
}

function readWidth(): number {
  try {
    const stored = Number(localStorage.getItem(SIDEBAR_WIDTH_KEY));
    return stored > 0 ? clampWidth(stored) : SIDEBAR_WIDTH.initial;
  } catch {
    return SIDEBAR_WIDTH.initial;
  }
}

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

/** Each section followed by the groups inside it, depth first. */
function flatten(sections: NavSection[]): NavSection[] {
  return sections.flatMap((section) => [section, ...flatten(section.sections ?? [])]);
}

/**
 * Navigation sidebar. Sections placed 'top' are plain links under the
 * header; the others are collapsible groups on PrimeNG's PanelMenu, and
 * 'bottom' groups are pinned to the bottom. A group can hold groups of its
 * own (`NavSection.sections`). Which groups are closed is remembered across
 * reloads. Collapsed, the sidebar is a rail of icons with
 * the labels as tooltips.
 *
 * Expanded, its right edge is a handle: drag it (or focus it and use the
 * arrow keys, Home and End) to resize, double-click it to reset. The width is
 * remembered across reloads.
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
    <nav
      class="sidebar"
      [class.sidebar--collapsed]="collapsed()"
      [class.sidebar--resizing]="resizing()"
      [style.width.px]="collapsed() ? null : width()"
      aria-label="Main navigation"
    >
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
          @if (railBottomSections().length) {
            <ul class="sidebar-rail sidebar-bottom">
              @for (section of railBottomSections(); track section.title; let first = $first) {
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

        <div
          class="sidebar-resizer"
          role="separator"
          aria-orientation="vertical"
          aria-label="Resize the navigation"
          tabindex="0"
          [attr.aria-valuenow]="width()"
          [attr.aria-valuemin]="widths.min"
          [attr.aria-valuemax]="widths.max"
          title="Drag to resize, double-click to reset"
          (pointerdown)="startResize($event)"
          (pointermove)="resize($event)"
          (pointerup)="endResize($event)"
          (pointercancel)="endResize($event)"
          (keydown)="resizeByKey($event)"
          (dblclick)="setWidth(widths.initial)"
        ></div>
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

  protected readonly widths = SIDEBAR_WIDTH;
  /** Expanded width in px, as last dragged. */
  readonly width = signal(readWidth());
  protected readonly resizing = signal(false);
  private dragStart: {x: number; width: number} | null = null;

  /** Not a signal: PanelMenu opens and closes its groups itself, this only remembers it. */
  private readonly closedGroups = readClosedGroups();

  protected readonly topSections = computed(() => this.sections().filter((s) => s.placement === 'top'));
  protected readonly groupSections = computed(() => this.sections().filter((s) => !s.placement));
  protected readonly bottomSections = computed(() => this.sections().filter((s) => s.placement === 'bottom'));
  /** Top and middle sections, nested groups after their parent, as the collapsed rail lists them. */
  protected readonly mainSections = computed(() => flatten([...this.topSections(), ...this.groupSections()]));
  protected readonly railBottomSections = computed(() => flatten(this.bottomSections()));

  protected readonly topItems = computed<NavItem[]>(() => flatten(this.topSections()).flatMap((s) => s.items));
  protected readonly groupMenu = computed<MenuItem[]>(() => this.groupSections().map((s) => this.toGroup(s)));
  protected readonly bottomMenu = computed<MenuItem[]>(() => this.bottomSections().map((s) => this.toGroup(s)));

  /** Sets the width (clamped) and remembers it. */
  setWidth(width: number): void {
    this.width.set(clampWidth(width));
    try {
      localStorage.setItem(SIDEBAR_WIDTH_KEY, String(this.width()));
    } catch {
      // Storage unavailable: the width just isn't kept.
    }
  }

  protected startResize(event: PointerEvent): void {
    if (event.button !== 0) return;
    event.preventDefault();
    this.dragStart = {x: event.clientX, width: this.width()};
    this.resizing.set(true);
    // Keep receiving moves when the pointer leaves the thin handle.
    (event.target as Element).setPointerCapture?.(event.pointerId);
  }

  protected resize(event: PointerEvent): void {
    if (!this.dragStart) return;
    this.width.set(clampWidth(this.dragStart.width + event.clientX - this.dragStart.x));
  }

  protected endResize(event: PointerEvent): void {
    if (!this.dragStart) return;
    this.dragStart = null;
    this.resizing.set(false);
    const target = event.target as Element;
    if (target.hasPointerCapture?.(event.pointerId)) {
      target.releasePointerCapture(event.pointerId);
    }
    this.setWidth(this.width());
  }

  protected resizeByKey(event: KeyboardEvent): void {
    const next =
      event.key === 'ArrowRight' ? this.width() + KEY_STEP
      : event.key === 'ArrowLeft' ? this.width() - KEY_STEP
      : event.key === 'Home' ? SIDEBAR_WIDTH.min
      : event.key === 'End' ? SIDEBAR_WIDTH.max
      : null;
    if (next === null) return;
    event.preventDefault();
    this.setWidth(next);
  }

  private toGroup(section: NavSection, nested = false): MenuItem {
    const id = sectionId(section);
    return {
      label: section.title,
      styleClass: nested ? 'nav-group nav-group--nested' : 'nav-group',
      expanded: !this.closedGroups.has(id),
      items: [...section.items.map(toMenuItem), ...(section.sections ?? []).map((s) => this.toGroup(s, true))],
      // Runs before PanelMenu flips `expanded`, for nested groups too.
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
