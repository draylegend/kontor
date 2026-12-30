## Process

- Work starts from an issue, never from a chat request alone. Issue titles are short and lowercase, without a type prefix: `add csv export`, not `feat: Add CSV export`. The scope goes in the issue body.
- Propose an issue as one prefilled link with title, body, type, label and milestone: `https://github.com/<owner>/<repo>/issues/new?title=…&body=…&type=…&labels=…&milestone=…`. Type and label follow [`CONTRIBUTING.md`](CONTRIBUTING.md#repository-settings).
- One issue = one branch = one purpose. The maintainer creates the branch on the issue page ("Create a branch"); fetch and switch to it, never name one by hand.
- One step = one commit. Before the first edit of a step, run `git status`: if the previous step is not committed, change nothing and say so. Start the next step only when the maintainer explicitly asks for it; a question or a bug report is not a request: answer it and stop.
- Agents hold no GitHub credentials: no `gh` login; the maintainer approves each SSH push and signature. Merges and repository settings happen only in the browser.
- Tools run only as `bun run <script>` (`bun run lint`) or Bun built-ins (`bun test`, `bun audit`). `bun x`, `bunx` and `npx` are forbidden: they install unpinned packages.
- Make technical choices yourself: take the most efficient and secure option and give the reason in one line, e.g. "`Set`: membership check, no duplicates". Ask only for actions that need an explicit request (below).
- Never assume: check a fact by reading or running before stating it, and find out why before concluding.
- Least code that solves the issue: reuse what the repo has, then Bun and GitHub, then a professional tool; own code only where none of them can. Solutions must scale: no step a person has to remember, no fix that works for one case only.
- Implement only what the issue covers: every changed line traces to it. No refactors, reformatting or extra files on the side. Remove what your change left unused; mention other dead code, don't delete it.
- New logic with a branch, parser or security impact gets a test. A known limit gets a comment `shortcut: <limit>, <when to upgrade>`.
- Verify before claiming: run the checks that exist. Before reporting anything as unverified, investigate it; report it only if it truly cannot be checked, and say why.
- Commits follow Conventional Commits: `feat: add csv export`, `fix(api): keep request order`.
  The message covers everything in the diff. The subject alone is enough when it tells the whole
  change; add a body when it does not: several changes, a removed file, a reason or a limit the
  diff does not show. One line per point.
- Never commit, push, delete files, add dependencies or change config without an explicit request.
- Point to a page of a service with its direct link, never with a click path:
  `https://github.com/<owner>/<repo>/settings/rules`, not "Settings → Rules".
- Reports are short: what failed, what is unverified, what was skipped, where a risk remains. No walkthrough of what worked.

## Repository

- Read `docs/product.md` first. Update it before changing scope or architecture; never create a second product doc.
- One fact lives in one file: link, don't restate. Before adding, search for what exists and edit it.
- Bun only for runtime, scripts, installs, tests and CI; never Node or the npm CLI.
- Start processes only with Bun Shell (`` await $`git log` ``): no shell scripts, `Bun.spawn` or `child_process`.
- Never silence or work around a check ([`CONTRIBUTING.md`](CONTRIBUTING.md#checks)).
- DevSecOps from the first commit: supply chain, secrets, code analysis, CI hardening and repository integrity are checked on every change. A security gap gets a check, not a note.
- Tools: npm packages in `package.json`, Rust-based where one exists on npm, working on Windows, macOS and Linux (x64).
- Each version lives in one file, pinned with a checksum: npm deps in `package.json`/`bun.lock`, actions in their workflow. Code reads the file; docs link to it.
- Secrets and personal data never leave their scope: tokens, keys, credentials and user data stay out of logs, errors, commits, tests, screenshots and bug reports.
