# Kontor

Desktop freelance hub: leads, mail, contacts, tasks, content, payments.

### Requirements

- [Bun](https://bun.sh)
- Git
- Docker, for the local database (`bun run db`)
- Linux only: the desktop app's runtime libraries. Electrobun uses the system webview (WebKitGTK), not a bundled Chromium, so these come from the distro, not from `bun i`. Package names as the Electrobun 2.0.8 launcher prints them when they are missing (`package/src/launcher/linux_dependencies.zig`):
  - Debian/Ubuntu: `sudo apt install libgtk-3-0 libwebkit2gtk-4.1-0 libayatana-appindicator3-1 librsvg2-2`
  - Fedora/RHEL: `sudo dnf install gtk3 webkit2gtk4.1 libappindicator-gtk3 librsvg2`
  - Arch: `sudo pacman -S --needed gtk3 webkit2gtk-4.1 libayatana-appindicator librsvg`

### Get started

```bash
bun i
bun run verify
```

### Commands

All in `package.json` (`scripts`); `bun run` lists them. `db` starts the local database the app syncs with; start it first. `web` is the app in a browser, `desktop` in its own window; both run the Vite dev server, so a change shows without a rebuild (on Windows after a page reload: [AGENTS.md](AGENTS.md)).

### Rules, structure and decisions

[AGENTS.md](AGENTS.md).

Commits: stage everything first (`git add -A`); Git hooks format and check the rest.
