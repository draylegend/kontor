# Sp00ky spike

Step 0 of [the MVP brief](mvp.md) (issue #77): SurrealDB with Sp00ky, run locally on Windows, a record written from the page and synced between clients. The spike code became the app's data layer (page `#/spike`), see Decision.

Versions: `@spooky-sync/*` 1.0.0-beta.14, SurrealDB 4.0.2 (Docker), `@surrealdb/wasm` 3.2.0, Docker on Kiri (WSL2), 2026-12-07.

## Works

- `spky dev` runs SurrealDB, the SSP and the Aspire dashboard in Docker; `spky migrate apply` applies the schema.
- A write from the web page reaches SurrealDB (checked with `SELECT` over `/sql`).
- Live sync to the client: a record created directly in SurrealDB appears in open web tabs and in the Electrobun window (WebView2, its own IndexedDB) within seconds, without a reload.
- The desktop window shows what the web page wrote. Not checked: a write made in the desktop window (its form is the same code as the web page).

## Problems found

1. **Kiri bind mounts.** SurrealDB fails with a WAL "Operation not permitted": non-root containers cannot `chmod` in a bind mount from drive C:. Fix: own `docker-compose.singlenode.yml` with named volumes. `spky dev` picks this file by its fixed name.
2. **Generated files inside `apps/`.** `spky` writes `.sp00ky/` (local data) next to `sp00ky.yml` and the client types to `schema.gen.ts`, both inside the app (against "nothing generated inside `apps/`"). `.sp00ky` is ignored; Sp00ky docs commit `schema.gen.ts`.
3. **Types broke the build.** `@spooky-sync/core` pins `loro-crdt` 1.11.0, whose `.d.ts` has errors (TS2304, TS7010, TS7051) under `strict` with `skipLibCheck: false`; tsrs reports them through vite-plugin-ngp, so `build` failed. Loro fixed them in 1.18.0 (changelog, 43bcdcd). Fix: `overrides` in `package.json` pins `loro-crdt` 1.20.0, the latest. Safe for Sp00ky: it uses only the binary `export`/`import` and `EphemeralStore`, whose formats did not change; the breaking changes since 1.11 are in JSON updates (1.19.0) and `getDeepValueWithID` (1.16.0). Remove the override once Sp00ky pins 1.18.0 or later.
4. **No sign-in means anonymous live queries.** Without auth the SSP files views under no identity, and the client reads no rows. Both sides need the flag: `SPKY_SSP_ANON_LIVE_QUERIES=1` on the SSP and `enableAnonymousLiveQueries: true` in the client. Off again once sign-in exists.
5. **Old defaults.** The CLI defaults to SurrealDB v3.1.0-beta.3 (pinned to v4.0.2 in `sp00ky.yml`); `client-angular` pins the `surrealdb` SDK to 2.1.0 (latest 2.2.2).
6. **Migrations named with underscores** (`<version>_<name>.surql`); other names are skipped silently. Handled in `scripts/rules/names.ts`.
7. **Vite setup.** `optimizeDeps` must exclude the WASM packages and pre-bundle `pino` (CJS), and workers need `worker.format: 'es'`.
8. **Generated code fails lint.** `schema.gen.ts` breaks `sort-keys` and `group-exports`, so `verify` fails on it; fixed: generated code is named `*.gen.ts` and skipped by `oxlint.config.ts` and `oxfmt.config.ts`.
9. **Beta.** All Sp00ky packages are 1.0.0-beta; installing them needed `--minimum-release-age=0`.

## Checks from the brief

- `trustedDependencies: []`: no Sp00ky or SurrealDB package needs a lifecycle script (`bun pm untrusted` lists only esbuild, as before).
- Bundle (`vite build`, type check off): about 0.9 MB JS (about 0.3 MB gzip) plus 20.3 MB WASM (7.3 MB gzip): SurrealDB 13.8 MB (5.0 MB), Loro 3.2 MB (1.0 MB), SSP 2.4 MB (0.9 MB), SQLite 0.9 MB (0.4 MB, bundled although the store is IndexedDB). Loaded once and cached; heavy for a first mobile visit.

## Decision

Sp00ky is taken (owner, 2026-12-08): sync works on web and desktop with little code (`provideSp00ky`, `injectQuery`, `db.create`). Sign-in (4) and the first mobile load (bundle size) are decided when the web version arrives.
