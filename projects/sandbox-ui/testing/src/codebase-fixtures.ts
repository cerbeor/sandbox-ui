import type {Code, CodeBaseMap} from '@cerbeor/sandbox-ui/fhir';

/** A CVX code; override what the test cares about. */
export function aCode(overrides: Partial<Code> = {}): Code {
  return {value: '08', label: 'Hep B, adolescent or pediatric', ...overrides};
}

/** A small code map: CVX `08`, plus deprecated `999` for filter tests. */
export function aCodeBaseMap(overrides: CodeBaseMap = {}): CodeBaseMap {
  return {
    VACCINATION_CVX_CODE: {
      '08': aCode(),
      '999': aCode({value: '999', label: 'Unknown', codeStatus: {status: 'Deprecated'}}),
    },
    ...overrides,
  };
}
