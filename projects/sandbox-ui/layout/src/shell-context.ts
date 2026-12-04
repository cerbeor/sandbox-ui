import {EnvironmentProviders, InjectionToken, makeEnvironmentProviders, Signal, Type} from '@angular/core';

/** A sidebar link, already resolved against the app's current context. */
export interface NavItem {
  label: string;
  /** PrimeIcons class, e.g. 'pi pi-home'. */
  icon: string;
  /** Router link: a url string or commands. */
  link: string | readonly unknown[];
  tooltip?: string;
  /** Not implemented yet: shown muted with a "soon" badge. */
  pending?: boolean;
}

export interface NavSection {
  title: string;
  items: NavItem[];
  /**
   * Where the sidebar shows the section:
   * - 'top': pinned under the header as plain links, without its title;
   * - 'bottom': a collapsible group pinned to the bottom of the sidebar;
   * - omitted: a collapsible group between the two.
   */
  placement?: 'top' | 'bottom';
  /**
   * Key under which the sidebar remembers whether the group is open, when the
   * title is not stable (e.g. it names the current tenant). Defaults to the title.
   */
  id?: string;
  /**
   * Groups shown inside this one, after its items (a facility's group inside
   * its tenant's, say), each collapsible and remembered like the others. Their
   * own placement is ignored. The collapsed rail lists them after their parent.
   */
  sections?: NavSection[];
}

/** One step of the topbar breadcrumb. */
export interface BreadcrumbItem {
  label: string;
  icon?: string;
  /** Omit for a step that is not a link. */
  link?: string | readonly unknown[];
  /** The page's own context (tenant, facility…): shown emphasised. */
  current?: boolean;
}

/**
 * What the shell shows for the current context. Each app builds these from
 * its own state and url shape (EHR: /t/:tenantId/f/:facilityId, IIS:
 * /t/:tenantName); the shell knows neither.
 */
export interface ShellContext {
  readonly navSections: Signal<NavSection[]>;
  readonly breadcrumbs: Signal<BreadcrumbItem[]>;
}

export const CONTEXT_PROVIDER = new InjectionToken<ShellContext>('CONTEXT_PROVIDER');

/** Provides the app's ShellContext, created by injection so it can use the app's services. */
export function provideSandboxLayout(config: {context: Type<ShellContext>}): EnvironmentProviders {
  return makeEnvironmentProviders([{provide: CONTEXT_PROVIDER, useClass: config.context}]);
}
