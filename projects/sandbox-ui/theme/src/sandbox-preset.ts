import {definePreset} from '@primeuix/themes';
import Aura from '@primeuix/themes/aura';

/** A palette from the Aura primitives, e.g. 'indigo' (EHR) or 'green' (IIS). */
export type AuraPalette =
  | 'emerald' | 'green' | 'lime' | 'red' | 'orange' | 'amber' | 'yellow' | 'teal' | 'cyan'
  | 'sky' | 'blue' | 'indigo' | 'violet' | 'purple' | 'fuchsia' | 'pink' | 'rose';

const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950] as const;

/**
 * The sandboxes' PrimeNG preset: Aura (slate surfaces in light mode, zinc in
 * dark) with the app's own primary palette.
 */
export function sandboxPreset(primary: AuraPalette) {
  return definePreset(Aura, {
    semantic: {
      primary: Object.fromEntries(SHADES.map((shade) => [shade, `{${primary}.${shade}}`])),
    },
  });
}
