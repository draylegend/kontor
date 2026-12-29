# Product

Kontor is a local-first desktop workspace for freelancers. It turns incoming mail into project
status. Creating content comes later.

Principles: real-time · human-in-the-loop · open source · local-first.

## Shape

- Desktop app on Bun and Electrobun (`apps/desktop`); its window opens the UI, an Angular web app
  (`apps/web`).
- UI components live in `libs/ui` and import nothing from the rest of the repo.
- Data moves only in real time: mail arrives by push, the UI updates on events, no polling.
  After a reconnect, one sync fetches what changed since the last known state.
- AI is local, off by default and enabled by the user.
- No telemetry, analytics or hidden network calls.

## Security

What is trusted, what is not, and where data may go.

- **Trusted:** the maintainer's signed commits, GitHub as host of the code, and the npm registry.
- **Not trusted:** every new version until its quarantine ends
  ([`minimumReleaseAge`](../bunfig.toml)), install scripts of dependencies (none run), any pull
  request, since it can change the checks themselves ([`CONTRIBUTING.md`](../CONTRIBUTING.md#checks)),
  and mail, files and model output, which are input like any other.
- **Pinned:** each version with its checksum in one file ([`AGENTS.md`](../AGENTS.md#repository)).
- **Network:** the UI has no network and no direct system access. Every network call is explicit, lives in one place and follows an allowlist. The one exception is the dev build, whose window loads the Vite dev server on `localhost` for live reload.
- **AI:** its output is a suggestion; the user confirms before anything changes or is sent.
- **Data:** secrets never leave their scope; the scans run on every commit and in CI.

## Milestones

[GitHub link](https://github.com/draylegend/kontor/milestones).
