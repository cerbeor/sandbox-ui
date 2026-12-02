# @cerbeor/sandbox-ui

Shared Angular UI code for the [EHR Sandbox](https://github.com/cerbeor/ehr-sandbox) (`ui/`) and the
[IIS Sandbox](https://github.com/cerbeor/iis-sandbox) (`iis-client/`). Built with Angular 21 and
PrimeNG 21, published to GitHub Packages.

The library holds no application state and no auth strategy. Apps plug in through injection tokens
(`AUTH_ADAPTER`, `CONTEXT_PROVIDER`, `API_BASE_URL`) and keep their own models.

## Layout

One package. Code is added to secondary entry points as it moves out of the apps:

| Entry point | Holds |
| --- | --- |
| `@cerbeor/sandbox-ui/core` | adapter tokens, interceptors, guards |
| `@cerbeor/sandbox-ui/layout` | shell: topbar, sidebar, breadcrumb |
| `@cerbeor/sandbox-ui/theme` | Aura preset, SCSS tokens, `ThemeService` |
| `@cerbeor/sandbox-ui/ui` | JSON viewer, QR card, code editor, error detail, loading spinner, data table, record tools, wizard select step |
| `@cerbeor/sandbox-ui/fhir` | immunization codebase (code map reader, deprecated filter, CodeSystem options), raw FHIR REST client and test page |
| `@cerbeor/sandbox-ui/testing` | http and component test harnesses, fake auth, codebase fixtures |

EHR's config-driven form engine stays in EHR for now; a `/forms` entry point is out of scope.

The sandboxes are testing systems and must be able to send deliberately wrong data, so nothing in
`/fhir` types, validates or rewrites what an app sends. Readers of served data take `unknown`, never
throw, and return plain view models; their specs include malformed input.

Rule for moving code in: copy it with its specs, publish a minor version, switch one app, delete its
copy, then switch the other app.

## Development

Use the Node version in `.nvmrc` (`nvm use`).

```bash
npm ci
npm test          # Karma, watch mode
npm run test:ci   # headless, coverage gate: 80% statements/lines, 70% branches/functions
npm run build     # → dist/sandbox-ui
```

Specs run in random order and a spec without expectations fails. Coverage thresholds in
`projects/sandbox-ui/karma.conf.js` only go up.

### Working on the library and an app together

Run `npm run build:watch` here, then point the app at the build output in its `tsconfig.json`:

```json
"paths": {
  "@cerbeor/sandbox-ui": ["../../sandbox-ui/dist/sandbox-ui"],
  "@cerbeor/sandbox-ui/*": ["../../sandbox-ui/dist/sandbox-ui/*"]
}
```

(adjust the relative path to where the app lives). Remove the mapping to go back to the published
version.

## Publishing

Bump `version` in `projects/sandbox-ui/package.json` and `src/lib/version.ts`, commit, then push a
matching tag:

```bash
git tag v0.2.0 && git push origin v0.2.0
```

The `Publish` workflow tests, builds and publishes to GitHub Packages.

## Installing in an app

GitHub Packages asks for a token on every install, even for public packages. Commit this `.npmrc`
next to the app's `package.json`:

```ini
@cerbeor:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${NPM_TOKEN}
```

and set `NPM_TOKEN`:

- **Developers and Maven builds**: a GitHub personal access token (classic) with `read:packages`,
  exported in the shell or the IDE run configuration.
- **GitHub Actions**: `NPM_TOKEN: ${{ secrets.GITHUB_TOKEN }}` (grant the consuming repo read
  access in the package settings).
- **Docker**: pass it as a build secret, never as a build arg.

```bash
npm install @cerbeor/sandbox-ui
```

`@cerbeor/sandbox-ui/ui` wraps third-party widgets, declared as optional peer dependencies. An app
that imports from `/ui` lists them in its own `package.json`. (GitHub Packages drops
`peerDependenciesMeta`, so npm installs them in every app anyway; an app that never imports `/ui`
leaves them out of its bundle.)

```bash
npm install ngx-json-viewer angularx-qrcode @lezer/highlight \
  @codemirror/state @codemirror/view @codemirror/commands @codemirror/language @codemirror/lang-json
```

## License

Apache-2.0
