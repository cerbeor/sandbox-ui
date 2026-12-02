/*
 * @cerbeor/sandbox-ui/ui: presentational building blocks shared by the apps.
 *
 * This entry point wraps third-party widgets declared as optional peer
 * dependencies of the package: an app importing anything from it installs
 * `ngx-json-viewer`, `angularx-qrcode` and the CodeMirror packages
 * (`@codemirror/{state,view,commands,language,lang-json}`, `@lezer/highlight`).
 * Apps that never import `/ui` need none of them. CodeEditorComponent also
 * needs provideSandboxTheme.
 */
export * from './code-editor.component';
export * from './data-table.component';
export * from './data-table.model';
export * from './error-detail.component';
export * from './json-viewer-dialog.component';
export * from './loading-spinner.component';
export * from './qr-code-card.component';
export * from './record-tools.component';
export * from './wizard-select-step.component';
