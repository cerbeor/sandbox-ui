/*
 * The NIST immunization codebase as the sandbox backends serve it: the
 * `codebase-client` classes (`org.immregistries.codebase.client.generated`)
 * serialized to JSON. Optional fields are `null` rather than absent when the
 * backend serializes with Jackson (IIS); EHR's Gson omits them.
 */

/** One code of a codeset, e.g. CVX `08`. */
export interface Code {
  value: string;
  label: string;
  description?: string | null;
  codeStatus?: CodeStatus | null;
  reference?: CodeReference | null;
  useDate?: CodeUseDate | null;
  useAge?: CodeUseAge | null;
  conceptType?: string | null;
  testAge?: string | null;
}

export interface CodeStatus {
  /** e.g. `Valid`, `Deprecated`, `Invalid`, `Ignored`. */
  status?: string | null;
  deprecated?: CodeDeprecation | null;
}

export interface CodeDeprecation {
  newCodeValue?: string | null;
  reason?: string | null;
  effectiveDate?: string | null;
}

/** Links to related codes in other codesets (e.g. a CVX code's MVX codes). */
export interface CodeReference {
  linkTo?: CodeReferenceLink[] | null;
}

export interface CodeReferenceLink {
  value: string;
  codeset: string;
}

/** Dates as the codebase writes them (`yyyyMMdd`), not parsed. */
export interface CodeUseDate {
  notBefore?: string | null;
  notExpectedBefore?: string | null;
  notExpectedAfter?: string | null;
  notAfter?: string | null;
}

export interface CodeUseAge {
  notBeforeMonth?: number | null;
  notAfterMonth?: number | null;
}

/** The codes of one codeset, keyed by code value. */
export interface CodeSet {
  [value: string]: Code;
}

/**
 * Every codeset, keyed by codeset type (see `CODESET_TYPES`), e.g.
 * `map['VACCINATION_CVX_CODE']['08']`. Build it with `toCodeBaseMap`.
 */
export interface CodeBaseMap {
  [codesetType: string]: CodeSet;
}

/** A code as a select option. */
export interface CodeOption {
  value: string;
  label: string;
  description?: string;
}
