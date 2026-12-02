import {aCode, aCodeBaseMap} from '@cerbeor/sandbox-ui/testing';
import {codeSystemOptions, isDeprecated, toCodeBaseMap, visibleCodeBaseMap, withoutDeprecated} from './codebase';
import {CODESET_TYPES} from './codeset-types';

describe('toCodeBaseMap', () => {
  it('reads the EHR shape (Gson: codesets keyed by type, codes by value)', () => {
    const map = toCodeBaseMap({
      codeBaseMap: {VACCINATION_CVX_CODE: {'08': aCode()}},
      productMap: {},
    });

    expect(map).toEqual({VACCINATION_CVX_CODE: {'08': aCode()}});
  });

  it('reads the IIS shape (Jackson: a list of codesets with a list of codes)', () => {
    const cvx08 = {...aCode(), description: null, codeStatus: null, useAge: null};
    const map = toCodeBaseMap({
      codesets: [{label: 'Vaccination CVX Code', type: 'VACCINATION_CVX_CODE', code: [cvx08]}],
    });

    expect(map['VACCINATION_CVX_CODE']['08']).toBe(cvx08);
  });

  it('merges IIS codesets that repeat a type', () => {
    const map = toCodeBaseMap({
      codesets: [
        {type: 'BODY_ROUTE', code: [aCode({value: 'IM'})]},
        {type: 'BODY_ROUTE', code: [aCode({value: 'SC'})]},
      ],
    });

    expect(Object.keys(map['BODY_ROUTE']).sort()).toEqual(['IM', 'SC']);
  });

  it('gives an empty map for anything that is not a code map', () => {
    for (const response of [undefined, null, '', 'not json', 42, [], {}, {codeBaseMap: []}, {codesets: {}}]) {
      expect(toCodeBaseMap(response)).withContext(JSON.stringify(response) ?? 'undefined').toEqual({});
    }
  });

  it('skips malformed codesets and codes instead of failing', () => {
    const map = toCodeBaseMap({
      codesets: [
        null,
        'BODY_ROUTE',
        {type: 7, code: [aCode()]},
        {type: 'BODY_SITE', code: 'LA'},
        {type: 'VACCINATION_CVX_CODE', code: [null, 3, {label: 'no value'}, {value: 8}, aCode()]},
      ],
    });

    expect(map).toEqual({VACCINATION_CVX_CODE: {'08': aCode()}});
  });

  it('skips non-code entries of the EHR shape too', () => {
    const map = toCodeBaseMap({
      codeBaseMap: {BODY_ROUTE: 'IM', VACCINATION_CVX_CODE: {'08': aCode(), bad: {label: 'x'}}},
    });

    expect(map).toEqual({VACCINATION_CVX_CODE: {'08': aCode()}});
  });
});

describe('deprecated codes', () => {
  it('reads the status in any case', () => {
    expect(isDeprecated(aCode({codeStatus: {status: 'DEPRECATED'}}))).toBeTrue();
    expect(isDeprecated(aCode({codeStatus: {status: 'Valid'}}))).toBeFalse();
    expect(isDeprecated(aCode({codeStatus: null}))).toBeFalse();
    expect(isDeprecated(aCode())).toBeFalse();
  });

  it('filters one codeset', () => {
    expect(Object.keys(withoutDeprecated(aCodeBaseMap()['VACCINATION_CVX_CODE']))).toEqual(['08']);
  });

  it('filters every codeset of the map, or keeps them all', () => {
    const map = aCodeBaseMap({
      BODY_ROUTE: {IM: aCode({value: 'IM'}), XX: aCode({value: 'XX', codeStatus: {status: 'deprecated'}})},
    });

    const visible = visibleCodeBaseMap(map, false);
    expect(Object.keys(visible['VACCINATION_CVX_CODE'])).toEqual(['08']);
    expect(Object.keys(visible['BODY_ROUTE'])).toEqual(['IM']);
    expect(visibleCodeBaseMap(map, true)).toBe(map);
  });
});

describe('codeSystemOptions', () => {
  const codeSystem = (concept: unknown) => ({resourceType: 'CodeSystem', status: 'active', concept});

  it('turns concepts into options', () => {
    expect(
      codeSystemOptions(
        codeSystem([
          {code: 'MR', display: 'Medical record number', definition: 'An identifier for the record'},
          {code: 'SS', display: 'Social Security number'},
        ]),
      ),
    ).toEqual([
      {value: 'MR', label: 'Medical record number', description: 'An identifier for the record'},
      {value: 'SS', label: 'Social Security number', description: undefined},
    ]);
  });

  it('falls back to the code when a concept has no display', () => {
    expect(codeSystemOptions(codeSystem([{code: 'XX'}, {code: 'YY', display: ''}])).map((o) => o.label)).toEqual([
      'XX',
      'YY',
    ]);
  });

  it('gives no options for anything that is not a CodeSystem with concepts', () => {
    for (const value of [undefined, null, 'CodeSystem', [], {}, codeSystem('MR'), codeSystem(null)]) {
      expect(codeSystemOptions(value)).withContext(JSON.stringify(value) ?? 'undefined').toEqual([]);
    }
  });

  it('skips malformed concepts', () => {
    const options = codeSystemOptions(codeSystem([null, 'MR', {display: 'no code'}, {code: 3}, {code: 'SS'}]));

    expect(options.map((o) => o.value)).toEqual(['SS']);
  });
});

describe('CODESET_TYPES', () => {
  it('lists the codebase types once each, including the ones the forms use', () => {
    expect(new Set(CODESET_TYPES).size).toBe(CODESET_TYPES.length);
    expect(CODESET_TYPES).toContain('VACCINATION_CVX_CODE');
    expect(CODESET_TYPES).toContain('VACCINATION_MANUFACTURER_CODE');
  });
});
