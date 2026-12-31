# Contributing

The process in [`AGENTS.md`](AGENTS.md#process) applies to people and agents alike.

## Setup

You need Bun (version in `package.json`) and an SSH key on your GitHub account,
added as both authentication and signing key: every commit is signed. Any key
manager works if it asks before each use.

```bash
bun install --frozen-lockfile
```

`bun install` registers the git hooks ([`prek.toml`](prek.toml)); dependency install scripts never
run ([`bunfig.toml`](bunfig.toml) says why).

## Checks

```bash
bun run check    # every check, as listed in package.json
bun run fix      # fixes lint errors and formatting where a tool can
```

The scripts are in [`package.json`](package.json). The hooks scan staged changes for secrets, run
`check` and check the commit message. [CI](.github/workflows/ci.yml) runs on every push and pull
request; its steps are listed there.

`typecheck` lists the folders, so each one is checked with its nearest `tsconfig.json`; add a new
top-level folder with code to that list.

The checks are files in this repo, so a pull request can weaken them, e.g. add
`preload` to `bunfig.toml`, a package to `trustedDependencies`, change a pinned digest or drop a
step from CI. Read such changes before merging. Secret patterns are not kept here: betterleaks and
GitHub push protection maintain them.

### Agent rules

[Claude Code](.claude/settings.json) and [Codex](.codex/rules/project.rules)
ask before risky actions. An agent can still get around them, but cannot reach
`dev`: CI and rulesets reject it, and it cannot sign or push without you.

## Repository settings

Code cannot set these; a maintainer does, in this order: the rulesets require CodeQL results.

- [Security](../../settings/security_analysis):
  - private vulnerability reporting (for [`SECURITY.md`](SECURITY.md));
  - secret scanning with push protection;
  - Dependabot alerts, malware alerts and security updates;
    [auto-triage](../../settings/dependabot_rules)
    for development dependencies off (all dependencies here are);
  - CodeQL default setup (Actions, JavaScript/TypeScript), failing on any
    security alert, error or warning.
- [Rulesets](../../settings/rules), none with bypass:
  - `dev`: pull request, checks
    `check` and code scanning, signed commits, linear history, no force push or deletion;
  - `signed commits` (all branches): signed commits only, so work branches can
    be rebased and deleted;
  - `locked tags` (all tags): signed, no update, deletion or force push.
- [Actions](../../settings/actions):
  - only `actions/checkout`, `oven-sh/setup-bun` and `github/codeql-action/*`,
    pinned to full SHAs;
  - read-only default permissions; Actions cannot create or approve pull requests;
  - approval for workflows from external contributors;
  - a [policy](../../settings/actions/rules) allowing only `push` and `pull_request`.
- Issues mirror Conventional Commits: the
  [issue type](https://github.com/settings/issue-types) (set on the account, for all its
  repositories) is the commit type (`feat`, `fix`, …); [labels](../../labels)
  are scopes (`lint`) plus `breaking` for `!`. Add a scope label when the scope first appears.
- [General](../../settings): SHA-256 object format (chosen at creation, cannot change), default
  branch `dev`, squash merge only, auto-merge off, delete head branches, wiki and projects off,
  release immutability on.
- Your account: [2FA with a passkey or security key](https://github.com/settings/security),
  [push protection](https://github.com/settings/security_analysis), and an
  [SSH signing key with vigilant mode](https://github.com/settings/keys).
  Locally: `origin` over SSH, `gpg.format ssh`, `commit.gpgsign true`, and
  `user.signingkey` in an agent that asks before each use (e.g. 1Password).
