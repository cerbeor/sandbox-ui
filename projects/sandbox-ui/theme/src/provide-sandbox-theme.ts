import {EnvironmentProviders, makeEnvironmentProviders} from '@angular/core';
import {providePrimeNG} from 'primeng/config';
import {AuraPalette, sandboxPreset} from './sandbox-preset';
import {DARK_MODE_CLASS, THEME_STORAGE_KEY} from './theme.service';

/** CSS layer order apps declare in their global styles when `cssLayer` is on. */
export const SANDBOX_CSS_LAYERS = 'theme, base, primeng, app';

export interface SandboxThemeConfig {
  /** Primary palette: 'indigo' for EHR, 'green' for IIS. */
  primary: AuraPalette;
  /** localStorage key for the user's light/dark choice. */
  storageKey?: string;
  /**
   * Put PrimeNG's styles in the `primeng` CSS layer, so app styles in the
   * `app` layer always win. The app's global styles must then declare
   * `@layer theme, base, primeng, app;`. Default: false.
   */
  cssLayer?: boolean;
}

/** PrimeNG with the sandbox preset, dark mode on `.app-dark`, and ThemeService's storage key. */
export function provideSandboxTheme(config: SandboxThemeConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    providePrimeNG({
      theme: {
        preset: sandboxPreset(config.primary),
        options: {
          darkModeSelector: `.${DARK_MODE_CLASS}`,
          ...(config.cssLayer ? {cssLayer: {name: 'primeng', order: SANDBOX_CSS_LAYERS}} : {}),
        },
      },
    }),
    ...(config.storageKey ? [{provide: THEME_STORAGE_KEY, useValue: config.storageKey}] : []),
  ]);
}
