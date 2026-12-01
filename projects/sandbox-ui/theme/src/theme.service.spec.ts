import {DOCUMENT} from '@angular/core';
import {TestBed} from '@angular/core/testing';
import {DARK_MODE_CLASS, THEME_STORAGE_KEY, ThemeService} from './theme.service';

const KEY = 'spec-color-scheme';

/** A media query whose state the spec controls. */
class FakeMediaQuery {
  matches: boolean;
  private listener?: (event: {matches: boolean}) => void;
  constructor(matches: boolean) {
    this.matches = matches;
  }
  addEventListener(_type: string, listener: (event: {matches: boolean}) => void) {
    this.listener = listener;
  }
  change(matches: boolean) {
    this.matches = matches;
    this.listener?.({matches});
  }
}

function setup(systemDark: boolean, stored?: string) {
  const query = new FakeMediaQuery(systemDark);
  const storage = new Map<string, string>(stored ? [[KEY, stored]] : []);
  const html = document.createElement('html');
  const fakeDocument = {
    documentElement: html,
    defaultView: {
      matchMedia: () => query,
      localStorage: {
        getItem: (k: string) => storage.get(k) ?? null,
        setItem: (k: string, v: string) => storage.set(k, v),
        removeItem: (k: string) => storage.delete(k),
      },
    },
  };
  TestBed.configureTestingModule({
    providers: [
      {provide: DOCUMENT, useValue: fakeDocument},
      {provide: THEME_STORAGE_KEY, useValue: KEY},
    ],
  });
  const service = TestBed.inject(ThemeService);
  const isDark = () => html.classList.contains(DARK_MODE_CLASS);
  return {service, query, storage, isDark};
}

describe('ThemeService', () => {
  it('follows the system preference when nothing is stored', () => {
    const {service, query, isDark} = setup(true);

    expect(service.scheme()).toBe('system');
    expect(isDark()).toBeTrue();

    query.change(false);
    expect(service.darkMode()).toBeFalse();
    expect(isDark()).toBeFalse();
  });

  it('restores an explicit choice and ignores the system from then on', () => {
    const {service, query, isDark} = setup(true, 'light');

    expect(service.scheme()).toBe('light');
    expect(isDark()).toBeFalse();

    query.change(true);
    expect(isDark()).toBeFalse();
  });

  it('remembers a toggle under the app storage key', () => {
    const {service, storage, isDark} = setup(false);

    service.toggleDarkMode();

    expect(service.scheme()).toBe('dark');
    expect(storage.get(KEY)).toBe('dark');
    expect(isDark()).toBeTrue();

    service.toggleDarkMode();
    expect(storage.get(KEY)).toBe('light');
  });

  it('forgets the choice when going back to the system scheme', () => {
    const {service, storage} = setup(false, 'dark');

    service.setScheme('system');

    expect(storage.has(KEY)).toBeFalse();
    expect(service.darkMode()).toBeFalse();
  });

  it('ignores an unknown stored value', () => {
    const {service} = setup(false, 'sepia');

    expect(service.scheme()).toBe('system');
  });
});

describe('ThemeService without a window', () => {
  it('defaults to light and keeps working', () => {
    const html = document.createElement('html');
    TestBed.configureTestingModule({
      providers: [{provide: DOCUMENT, useValue: {documentElement: html, defaultView: null}}],
    });
    const service = TestBed.inject(ThemeService);

    service.toggleDarkMode();

    expect(service.darkMode()).toBeTrue();
    expect(html.classList.contains(DARK_MODE_CLASS)).toBeTrue();
  });
});
