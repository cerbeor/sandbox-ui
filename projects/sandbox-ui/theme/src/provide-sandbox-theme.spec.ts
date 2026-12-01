import {TestBed} from '@angular/core/testing';
import {PrimeNG} from 'primeng/config';
import {provideSandboxTheme, SANDBOX_CSS_LAYERS} from './provide-sandbox-theme';
import {sandboxPreset} from './sandbox-preset';
import {THEME_STORAGE_KEY} from './theme.service';

type Primary = Record<string, string>;

describe('sandboxPreset', () => {
  it('maps every primary shade to the chosen palette', () => {
    const primary = (sandboxPreset('indigo') as {semantic: {primary: Primary}}).semantic.primary;

    expect(primary['50']).toBe('{indigo.50}');
    expect(primary['500']).toBe('{indigo.500}');
    expect(primary['950']).toBe('{indigo.950}');
    expect(Object.keys(primary).length).toBe(11);
  });
});

describe('provideSandboxTheme', () => {
  function theme(config: Parameters<typeof provideSandboxTheme>[0]) {
    TestBed.configureTestingModule({providers: [provideSandboxTheme(config)]});
    return TestBed.inject(PrimeNG).theme() as {
      preset: {semantic: {primary: Primary}};
      options: {darkModeSelector: string; cssLayer?: {name: string; order: string}};
    };
  }

  it('configures PrimeNG with the app palette and the .app-dark selector', () => {
    const configured = theme({primary: 'green'});

    expect(configured.preset.semantic.primary['500']).toBe('{green.500}');
    expect(configured.options.darkModeSelector).toBe('.app-dark');
    expect(configured.options.cssLayer).toBeUndefined();
  });

  it('puts PrimeNG in its CSS layer when asked', () => {
    const configured = theme({primary: 'indigo', cssLayer: true});

    expect(configured.options.cssLayer).toEqual({name: 'primeng', order: SANDBOX_CSS_LAYERS});
  });

  it('sets the storage key when given, and keeps the default otherwise', () => {
    TestBed.configureTestingModule({providers: [provideSandboxTheme({primary: 'indigo', storageKey: 'ehr-color-scheme'})]});
    expect(TestBed.inject(THEME_STORAGE_KEY)).toBe('ehr-color-scheme');

    TestBed.resetTestingModule();
    TestBed.configureTestingModule({providers: [provideSandboxTheme({primary: 'green'})]});
    expect(TestBed.inject(THEME_STORAGE_KEY)).toBe('sandbox-color-scheme');
  });
});
