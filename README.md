# Kontor

1. [`docs/product.md`](docs/product.md): what we build and how it is shaped.
2. [`CONTRIBUTING.md`](CONTRIBUTING.md): install, run the checks, open a pull request.
3. [`AGENTS.md`](AGENTS.md): the rules for every change, by people and AI agents.

# Map

Top-level folders only.

| Path                  | What it holds                            |
| --------------------- | ---------------------------------------- |
| `docs/`               | Product and architecture.                |
| `scripts/`            | Checks no tool covers, run by the hooks. |
| `.github/`            | CI and Dependabot.                       |
| `.claude/`, `.codex/` | What AI agents may do without asking.    |
| `.openidea/`          | Shared IDE settings: format on save.     |
| Root files            | Tool configs and the docs linked above.  |

# Other docs

- Security reports: [`SECURITY.md`](SECURITY.md)
- Code of conduct: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md)
- License: [`LICENSE`](LICENSE)
