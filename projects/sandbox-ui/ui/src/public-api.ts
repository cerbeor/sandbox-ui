/*
 * @cerbeor/sandbox-ui/ui: presentational building blocks shared by the apps.
 *
 * This entry point wraps third-party widgets declared as optional peer
 * dependencies of the package: an app importing anything from it installs
 * `ngx-json-viewer` and `angularx-qrcode`. Apps that never import `/ui` need
 * neither.
 */
export * from './json-viewer-dialog.component';
export * from './qr-code-card.component';
