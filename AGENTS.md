# Kontor

Read [README.md](README.md) first.

## Stack

- TypeScript, Bun. No Node.js: everything runs on Bun.
- tsrs (type check, Rust port of TS 7), oxlint (type-aware via tsrs), oxfmt. Prefer the fastest tool.
- tsrs is beta, chosen for speed; Angular's build plugin (vite-plugin-ngp) supports tsrs for type checking.
- moon runs all tasks (`moon.jsonc` per project; the repo root is project `workspace`); `package.json` scripts are the only entry points, one list of every command (`bun run` prints it); names say the target: `web`, `desktop`. Tasks call tool bins as `bun run <bin>`: without its JS toolchain, moon puts no `node_modules/.bin` on PATH. Long-running tasks (preset `server`) run as `bun --no-orphans run ...` with `"shell": false`: on Windows moon 2 stops a task by terminating only the process it spawned, so its children (a dev server holding its port, the Electrobun build lock) kept running, when moon was killed or cancelled the task after a failed dependency. `--no-orphans` keeps Bun's tree in a kill-on-close job and exits when its parent dies; without a shell that parent is moon itself (a shell between them outlives a killed moon). Remove once moon 3 contains task trees itself (moonrepo/moon#2819). Telemetry off.
- Angular (Signals, zoneless, OnPush) in `apps/kontor`, built by Vite with vite-plugin-ngp on Bun (`bun run --bun vite`); client-side rendered. `@angular/localize` is a dev dependency only for the plugin's types (remove after push-based/vite-plugin-ngp#176); UI texts will switch language on the fly, so Angular build-time i18n is not used.
- UI components: ui-sdk (`@ui-sdk/angular`, beta): unstyled, accessible directives, imported per component (`@ui-sdk/angular/button`); only its `layer.css`, not `web.css` (all components' look, 87 KB): each component in use gets its look from Tailwind.
- Styles: Tailwind 4 (`@tailwindcss/vite`), utilities in templates; no default theme, only the app's tokens (draylegend.dev look, Inter) in `@theme` in `apps/kontor/src/styles.css`, so only those exist as utilities. A component that a parent styles from outside sets no styles of its own: they are unlayered and win over utilities (`kIcon` uses SVG presentation attributes instead).
- Icons: own, no icon library, `@kontor/icons` (`apps/kontor/src/app/icons`, until a shared library): all SVG path data (`d`, 24 grid) in one list, `icons.ts`, drawn by name, `<svg kIcon="minus">` (typed: a wrong name fails the build), no imports per icon. A Vite plugin (`scripts/icons/plugin.ts`, reasons there; set up in `apps/kontor/vite.config.ts`) bundles each icon with the modules that name it: a page brings its icons in its own lazy chunk (`loadComponent`), drawn at once, and unused icons are not bundled. An unused icon fails `verify`; `bun run fmt` comments it out (`scripts/icons/unused.ts`).
- A page (routed component) is its own landmark: `selector: 'main[feature=<name>]'`, so Angular renders `<main feature="<name>">`, no wrapper element; shared page styles target `main[feature]`.
- Electrobun 2 hosts the UI in a desktop window (system webview, no bundled Chromium); main process in `apps/kontor/main`, moon tasks `kontor:prepare`, `kontor:desktop-preview` (the build) and `kontor:desktop` (the Vite dev server: UI changes show without a rebuild; on Windows only after a page reload, because vite-plugin-ngp never applies HMR updates there, push-based/vite-plugin-ngp#181). Its npm package only bootstraps Hutch, pinned by the package version in `bun.lock` and checked by SHA-256 from the Electrobun GitHub release; Hutch downloads its own Bun and the Electrobun SDK into `HUTCH_HOME` (a cache in the root `node_modules`, never the user home). Not via `bun.lock`: Electrobun 2 ships no other way (1.x is outdated). Exception, temporary: `electrobun.config.ts` sits in the repo root, not in its app, because Hutch writes `.hutch/` (the SDK) and `.cottontail-tmp/` next to it and builds only into folders inside its own (`buildFolder` rejects `..`); in `apps/kontor` they would be generated inside `apps/`. Its SDK is TypeScript source, so the main process tsconfig adapts to it (reasons there); the page imports it too (`electrobun/view` for RPC): Vite resolves it with the SDK's `electrobunViteAliases`, the app tsconfig by `paths`.
- Data: SurrealDB with Sp00ky (local-first sync, beta; decision, findings and the `loro-crdt` override in [docs/designs/sp00ky.md](docs/designs/sp00ky.md)). The page keeps its own copy (SurrealDB WASM in a worker, IndexedDB) and syncs live through the Sp00ky server (SSP). `db` runs SurrealDB and the SSP in Docker (`spky dev`) from `apps/kontor/docker-compose.singlenode.yml` (name fixed by the CLI; reasons there). Schema in `apps/kontor/schema/src`, migrations by `spky migrate create`. No sign-in yet: live queries run anonymously, switched on in the SSP and the client together.
- All dependencies with exact versions in the root `package.json` only: one list, updated in one place; no Bun workspaces and no `package.json` inside `apps/` (simplicity first).
- Generated folders only in the repo root: one `node_modules` (`linker = "hoisted"` in `bunfig.toml`), build output in `dist/` mirroring the source path (`dist/apps/<app>`), caches in `node_modules/.vite/apps/<app>` and `.moon/cache`; nothing generated inside `apps/`. Exception, fixed by the tool: `spky` keeps local data in `.sp00ky/` next to `sp00ky.yml` (git-ignored) and writes the client types to `schema.gen.ts` (committed, as its docs say). Generated code is named `*.gen.ts`: lint, format and `ascii` skip its text.
- One type checker everywhere: tsrs (TypeScript 7), also inside vite-plugin-ngp (`typeChecker: 'tsrs'`). `typescript` 6.0 is installed only because the Angular compiler requires it.
- Tests: built-in `bun test` for `scripts/` (moon task `test`, in `verify`); `*.test.ts` next to the code. A rule script is tested as a process in a temporary git repo (`scripts/rules/test-helpers.ts`), the way Git and moon run it. Angular app: Vitest (supported by vite-plugin-ngp) with happy-dom, zoneless TestBed, `*.spec.ts` next to the code (Angular CLI naming); app moon task `test`.
- Add stack parts and their rules only when they enter the code.

## Rules

- English only, everywhere: files, names, comments, commits. Enforced: moon task `ascii` (non-ASCII fails).
- Words in file and folder names are separated only by hyphens (`title-bar.ts`): no underscores, spaces or camelCase; dots only for the role or format a tool reads (`.spec.ts`, `vite.config.ts`). Names a tool requires stay as it writes them (Sp00ky migrations; reason in `scripts/rules/names.ts`). Enforced: moon task `names`.
- No guesses:
  - Every question is researched first and answered second, no exceptions (advice and "how is it best" included): official docs, web search, the source, the repo, a command or a build, before the answer, not after a follow-up question; the answer lists its sources (command, its output, doc link). Repeated with every prompt by `.claude/hooks/user-prompt-submit.ts`.
  - Never answer from training data or memory about versions, features, options or support: these change.
  - Risks and counter-arguments are checked and named in the same answer, unasked.
  - What cannot be checked is marked as unverified, with what would check it.
- Every applied decision is recorded in the repo with its reason (here, or a comment next to the code).
- Git object format SHA-256 (`git init --object-format=sha256`), also on GitHub: security first; SHA-1 is broken for collisions. Fixed at repo creation, cannot be changed later.
- Only one long-lived branch, `dev` (no `main`); feature branches are short; releases are tags (roll back by tag).
- Flow: GitHub issue (title: the lowercase commit description, no type/scope prefix) -> branch created from the issue on GitHub -> check it out locally -> small PR into `dev`.
- Issue attributes, named as in Conventional Commits: issue type = commit type (the GitHub issue types mirror `TYPES` in `scripts/rules/commit-msg.ts`; account-wide), label = scope (created when a new scope appears, never in advance), issue title = description; so the PR title (= commit title) is `type(scope): description`. Issue and PR get an assignee.
- GitHub rulesets (Settings, Rules; nobody bypasses, admins included):
  - `dev`: changes only via PR; no approval needed (one dev, a PR author cannot approve their own); stale approvals dismissed; conversations resolved; signed commits (GitHub signs squash merges); linear history; no force-push or deletion.
  - tags (releases): signed (`git tag -s`), never deleted or moved, so a rollback by tag stays reliable.
- Squash merge only, branch deleted after merge: one PR is one commit in `dev`. The PR title becomes the commit title, so it follows Conventional Commits (the commit-msg hook does not run on GitHub). The Update branch button is on.
- GitHub Actions: only GitHub-owned actions plus `oven-sh/setup-bun` (from the Bun authors, already trusted for the runtime), each pinned to a full commit SHA (a tag can be moved) and allowed in the repo settings by that SHA; the workflow token is read-only and cannot approve PRs.
- GitHub security: secret scanning, push protection, Dependabot alerts and security updates, private vulnerability reporting on; non-provider patterns and validity checks are not available on the current plan.
- GitHub wiki and projects off: docs and plans live in the repo (one place per fact). Description and homepage come from `package.json`.
- One focus per branch: the working tree holds only that change, so all of it can be committed; the smaller the scope, the easier the PR review. Enforced: pre-commit rejects unstaged or untracked files and path commits (`git commit <path>`).
- Conventional Commits, checked by `scripts/rules/commit-msg.ts`.
- Local first, CI second: `.github/workflows/ci.yml` runs the same `verify` and checks the PR title on every PR into `dev` (required check); CD later.
- Keep docs short, factual, in the owner's voice.
- Max strictness/security in every config, latest options of current versions.
- Configs in TypeScript wherever supported: `export default {...} satisfies XConfig`. Type-only: import only types (`import type`) unless a config really needs a function or value; so no `defineConfig` (a runtime function that only adds types, `satisfies` checks the same). Not possible: `tsconfig.json`, `bunfig.toml`, `package.json` (formats fixed by their tools); moon configs are JSONC with `$schema` (moon has no TypeScript config; Pkl needs an extra binary), schemas created by `moon sync` in `prepare`.
- When unsure: check real docs/source, compare options, propose the best.
- New deps: ask first, then the latest version; the release-age gate in `bunfig.toml` applies, and the owner may lift it for one install (`bun add --minimum-release-age=0`).
- No exception lists: derive from a source of truth (e.g. `package.json`) so rules scale.
- Zero dev setup beyond `bun i`; never require or change global/user git config (some devs use `includeIf`).
- Hooks run `bun run verify` on commit (only projects with staged changes) and push (all); run it yourself before a handoff without a commit. Never `--no-verify`.
- TypeScript config: root `tsconfig.json` holds the options shared by all parts (strictness) and type-checks every `.ts` outside `apps/`, so new files are never skipped. Each app has its own environment (e.g. Angular app: DOM types; Worker: Workers types): a `tsconfig.json` in its folder that extends the root and sets only its own `lib`/`types`/`include`, checked by the app's moon task `check`.
- Cross-platform (Windows, macOS, Linux): scripts and hooks in Bun (TS + Bun shell), no sh-only tools.
- Git hooks: `.githooks/<hook>` (no extension, Git needs it) imports `hooks.ts`, which runs that hook. `bun i` runs `prepare`, which sets repo-local `core.hooksPath` and runs `moon sync`. Git is required: no `.git`, no install (`prepare` fails). No hook manager such as moon `vcs.hooks`: those generate bash/PowerShell scripts that are not type-checked and are wired only after their own run.
- Editor: OpenIDEA runs the project oxlint (`.openidea/settings.toml`); restart its oxlint server after changing `oxlint.config.ts` (no config reload).
- DRY: one place per fact, in code and docs; never list what code or `package.json` already says. A reason sits next to the code it explains; elsewhere, point to it.
- `scripts/`, `.githooks/` and tool configs stay project-agnostic (reusable in other repos): no project names or paths; project specifics live in `package.json`, README, AGENTS.md.
- A file description only when it adds what the name and code do not (a reason, a non-obvious rule); it goes first (before imports) as `//` comments, followed by a blank line; `/** */` only for JSDoc of functions.
- Small focused files: one responsibility per file, short name after it (e.g. `scripts/rules/commands.ts`); files run by Git or package managers are named after their hook (`commit-msg.ts`, `preinstall.ts`).
- Two entry points: README.md for people (what the project is, setup), AGENTS.md for agents (README first, then rules). All rules live here only.

## Security

- Shift left: every stage checks: editor (oxfmt on save), git hooks (`.githooks/hooks.ts`), CI (`.github/workflows/ci.yml`). Add a tool when its stage arrives.
- Secrets only via 1Password (`op`), never in repo; `.env` only as last resort.
- Only `bun i` and `bun run`; never `bun x` (= `bunx`), npm, npx, pnpm, yarn: they fetch packages outside `bun.lock`. Enforced: `preinstall`, moon task `commands` (package.json scripts, moon tasks and Bun shell calls may run only bun, git or direct-dependency bins).
- `bun.lock` committed; dependency lifecycle scripts blocked: `trustedDependencies: []` also disables Bun's default allowlist; add a package only after review.
- `bun audit` on every commit (needs network: security first); findings: fix or justify.
