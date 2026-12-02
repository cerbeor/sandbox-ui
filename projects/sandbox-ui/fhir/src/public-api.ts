/*
 * @cerbeor/sandbox-ui/fhir: immunization and FHIR domain shared by the
 * sandboxes.
 *
 * Rule for this entry point: the sandboxes are testing systems and must be
 * able to send deliberately wrong data. Nothing here types, validates or
 * rewrites what an app sends. Readers of served data take `unknown`, never
 * throw, and return plain view models.
 */
export * from './codebase';
export * from './codebase.model';
export * from './codeset-types';
export * from './fhir-rest';
export * from './fhir-rest-client.component';
