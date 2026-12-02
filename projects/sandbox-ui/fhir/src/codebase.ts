import {Code, CodeBaseMap, CodeOption, CodeSet} from './codebase.model';

type Json = Record<string, unknown>;

const isObject = (value: unknown): value is Json =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isCode = (value: unknown): value is Code =>
  isObject(value) && typeof value['value'] === 'string';

/**
 * Reads a code map response into a {@link CodeBaseMap}. Accepts both shapes
 * the backends serve for the same `codebase-client` `CodeMap`:
 *
 * - EHR `GET /code_maps` (Gson, fields): `{codeBaseMap: {TYPE: {value: Code}}}`
 * - IIS `GET /rest/code-maps` (Jackson, getters): `{codesets: [{type, code: Code[]}]}`
 *
 * Never throws: anything else gives an empty map, and entries that are not
 * codes (no string `value`) are skipped. Codes are kept as served.
 */
export function toCodeBaseMap(response: unknown): CodeBaseMap {
  const map: CodeBaseMap = {};
  if (!isObject(response)) {
    return map;
  }

  const keyed = response['codeBaseMap'];
  if (isObject(keyed)) {
    for (const [type, codes] of Object.entries(keyed)) {
      if (isObject(codes)) {
        map[type] = codeSet(Object.values(codes));
      }
    }
    return map;
  }

  const listed = response['codesets'];
  if (Array.isArray(listed)) {
    for (const codeset of listed) {
      if (isObject(codeset) && typeof codeset['type'] === 'string' && Array.isArray(codeset['code'])) {
        map[codeset['type']] = {...map[codeset['type']], ...codeSet(codeset['code'])};
      }
    }
  }
  return map;
}

function codeSet(codes: unknown[]): CodeSet {
  const set: CodeSet = {};
  for (const code of codes) {
    if (isCode(code)) {
      set[code.value] = code;
    }
  }
  return set;
}

/** Whether the codebase marks the code deprecated (status, any case). */
export function isDeprecated(code: Code): boolean {
  return code.codeStatus?.status?.toLowerCase() === 'deprecated';
}

/** The codeset without its deprecated codes. */
export function withoutDeprecated(codeSet: CodeSet): CodeSet {
  return Object.fromEntries(Object.entries(codeSet).filter(([, code]) => !isDeprecated(code)));
}

/** Every codeset, with or without its deprecated codes. */
export function visibleCodeBaseMap(map: CodeBaseMap, includeDeprecated: boolean): CodeBaseMap {
  return includeDeprecated
    ? map
    : Object.fromEntries(Object.entries(map).map(([type, codeSet]) => [type, withoutDeprecated(codeSet)]));
}

/**
 * The top-level concepts of a FHIR CodeSystem (R4 or R5) as select options,
 * shaped like codes so a field can bind to either source. Never throws:
 * anything that is not a CodeSystem with a `concept` array gives no options,
 * and concepts without a string `code` are skipped.
 */
export function codeSystemOptions(codeSystem: unknown): CodeOption[] {
  const concepts = isObject(codeSystem) ? codeSystem['concept'] : undefined;
  if (!Array.isArray(concepts)) {
    return [];
  }
  return concepts.filter(isObject).flatMap((concept) => {
    const code = concept['code'];
    if (typeof code !== 'string') {
      return [];
    }
    const display = concept['display'];
    const definition = concept['definition'];
    return [
      {
        value: code,
        label: typeof display === 'string' && display ? display : code,
        description: typeof definition === 'string' ? definition : undefined,
      },
    ];
  });
}
