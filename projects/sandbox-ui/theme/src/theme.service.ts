import {computed, DOCUMENT, inject, Injectable, InjectionToken, signal} from '@angular/core';

/** Class set on <html> in dark mode. PrimeNG's `darkModeSelector` and the SCSS tokens key off it. */
export const DARK_MODE_CLASS = 'app-dark';

/** localStorage key holding the user's explicit choice. Each app keeps its own. */
export const THEME_STORAGE_KEY = new InjectionToken<string>('THEME_STORAGE_KEY', {
  factory: () => 'sandbox-color-scheme',
});

export type ColorScheme = 'light' | 'dark' | 'system';

/**
 * Owns the light/dark switch. Follows the system preference until the user
 * picks a scheme, which is then remembered.
 */
@Injectable({providedIn: 'root'})
export class ThemeService {
  private readonly document = inject(DOCUMENT);
  private readonly storageKey = inject(THEME_STORAGE_KEY);
  private readonly mediaQuery = this.document.defaultView?.matchMedia?.('(prefers-color-scheme: dark)');

  readonly scheme = signal<ColorScheme>(this.readStoredScheme());
  private readonly systemPrefersDark = signal(this.mediaQuery?.matches ?? false);

  readonly darkMode = computed(() => {
    const scheme = this.scheme();
    return scheme === 'system' ? this.systemPrefersDark() : scheme === 'dark';
  });

  constructor() {
    this.mediaQuery?.addEventListener('change', (event) => {
      this.systemPrefersDark.set(event.matches);
      this.apply();
    });
    this.apply();
  }

  setScheme(scheme: ColorScheme): void {
    this.scheme.set(scheme);
    if (scheme === 'system') {
      this.storage?.removeItem(this.storageKey);
    } else {
      this.storage?.setItem(this.storageKey, scheme);
    }
    this.apply();
  }

  toggleDarkMode(): void {
    this.setScheme(this.darkMode() ? 'light' : 'dark');
  }

  private get storage(): Storage | undefined {
    return this.document.defaultView?.localStorage;
  }

  private apply(): void {
    this.document.documentElement.classList.toggle(DARK_MODE_CLASS, this.darkMode());
  }

  private readStoredScheme(): ColorScheme {
    const stored = this.storage?.getItem(this.storageKey);
    return stored === 'dark' || stored === 'light' ? stored : 'system';
  }
}
