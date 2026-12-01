import packageJson from '../../package.json';
import {SANDBOX_UI_VERSION} from './version';

describe('SANDBOX_UI_VERSION', () => {
  it('matches the published package version', () => {
    expect(SANDBOX_UI_VERSION).toBe(packageJson.version);
  });
});
