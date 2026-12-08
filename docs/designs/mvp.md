# Kontor MVP

- **Author:** Vladimir Drayling
- **Date:** 2026-12-07

## Overview

Kontor is one app for a solo freelancer's two areas of work: projects (client work, email with clients, contract terms, payments in and out, taxes) and content (social posts, videos, YouTube). The same Angular UI runs in an Electrobun desktop window and as a web build. It is keyboard-first and opens on a home screen of dated items, colored by urgency. Projects link to their email threads, their contract terms and their payments. New events (email, payment) arrive in real time as in-app notifications.

The owner's MVP priority: data is shown, can be edited and saved.

This brief collects a multi-lens brainstorm by seven reviewers. Every claim about Gmail, Holvi, SurrealDB, Cloudflare or browser limits below is UNVERIFIED: the reviewers could not reach the web. Each claim needs checking against vendor docs or a spike before it becomes a decision.

## Analysis

### What exists today

- A shell only: a title bar, a sidebar from `apps/kontor/src/app/sections.ts` (Leads, Inbox, Contacts, Tasks, Content, Calendar, Payments) and one `Placeholder` page per section. The `**` route redirects to the first section. Routing uses hash URLs.
- No data layer: no database, no services, no HTTP clients, no runtime secrets, no logging. `package.json` has no SurrealDB SDK.
- One Electrobun RPC schema (`apps/kontor/main/window-schema.ts`), used for window control only. In the web build it falls back to no-ops (`apps/kontor/src/app/window/window-controls.ts`, an InjectionToken with a browser fallback).
- Installed ui-sdk modules cover the concept with no new dependency: `command` (palette, pages, shortcut labels), `shortcuts` (`useShortcut`, `useShortcutHint`), `toast` (with `ToastAction`), `field`, `input`, `number-input`, `date-input`, `date-picker`, `select`, `combobox`, `textarea`, `dialog`, `timeline`.
- Electrobun SDK limits on Windows (from its source in `.hutch/`): native notification clicks are handled on macOS only (`Utils.ts`, around line 113), and `urlSchemes` deep links are "Windows: Not yet supported" (`ElectrobunConfig.ts`, around line 122).
- The concept and the repo disagree on the module list: `sections.ts`, README.md line 3 and the `package.json` description list leads, mail, contacts, tasks, calendar. The concept names Home, Projects, Content and Payments.

### Main findings (deduplicated)

Blockers:

1. **Where the data lives is undecided** (all seven lenses). The page can reach data through Electrobun RPC (desktop only: the web build gets nothing), or talk to SurrealDB directly (same path in both builds; LIVE queries give real time). Workers cannot write into a database that lives only inside a desktop app behind NAT. Every feature depends on this choice, and "save" is the whole MVP.
2. **No owner per fact.** "Editable" clashes with "one source of truth": an email belongs to Gmail and a bank transaction to Holvi. Editable local copies are second truths, and every sync becomes a conflict.
3. **Scope contradicts the owner's priority.** Show, edit and save need none of Gmail, Holvi, push, notifications or Workers. Each integration brings OAuth, consent renewal and error states of its own, and would block the core loop.
4. **Schema versioning from the first record.** Releases roll back by tag, and Electrobun has an updater. An older build that opens data a newer build has migrated can corrupt it.
5. **Holvi may not offer real-time payments at all** (UNVERIFIED). No public Holvi customer API is known to the reviewers. Options are a PSD2 aggregator (reported limits of about 4 unattended reads a day and 90 to 180 day consent, UNVERIFIED), Holvi notification emails parsed through the Gmail path, or CSV import.

Majors:

6. **Gmail auth cost** (UNVERIFIED): read scopes are "restricted". In "Testing" mode refresh tokens may expire after 7 days, and publishing may need a security assessment. Push via `users.watch` needs a GCP Pub/Sub topic, renewal about every 7 days, and still a `history.list` call. Polling `history.list` every minute is simpler and well inside quota (UNVERIFIED).
7. **Where OAuth refresh tokens live.** There are two choices. With Worker-held tokens, sync runs while the app is closed, but the Worker can read all mail and becomes the trust boundary. With desktop-held tokens in the OS credential store (`Bun.secrets`; works in the Bun the app ships, 1.4.4 on Windows), there is no sync while the app is closed. On Windows the Worker cannot hand a token back through a custom URL scheme. A loopback redirect to `Bun.serve` on 127.0.0.1 (RFC 8252) is the desktop pattern (UNVERIFIED for Google's client types). The 1Password rule in AGENTS.md covers developer secrets, not runtime tokens.
8. **The home screen is undefined.** Read literally, "everything that has a date" includes every received email. Rules still to state: which field counts per type; local time zone; date-only values; a re-sort at local midnight while the app is open (zoneless Angular needs a timer-driven signal). Urgency should not rely on color alone (accessibility): pair each color with a group label.
9. **Undated actionable items vanish.** A new client email or an unassigned payment has no due date, so it never appears on home.
10. **"Latest contract terms" implies history.** Overwriting fields loses earlier terms and leaves no clean slot for later AI extraction. "Hours" next to the unit "hour" is ambiguous (budget, per week, cap?). Currency, VAT and valid-from are missing.
11. **Events, notifications and dedup.** A push and a poll can deliver the same event twice. Without a shared ingest path, each source grows its own notification code. Notifying for every email, newsletters included, is noise. The first import must not notify.
12. **Silent sync failure** is the main operational risk for a solo user. An empty home screen looks the same as "nothing is due".
13. **Web build security.** Contract, bank and tax data in a browser with no login. The page bundle must never hold root DB credentials.
14. **Keyboard conflicts.** Browsers reserve keys such as Ctrl+W, Ctrl+T and Ctrl+N, and WebView2 has its own (Ctrl+R, F5) (UNVERIFIED per browser).
15. **Money and taxes.** Floats are wrong for money. "Taxes" has no behavior defined: reminders, a reserve share, VAT per payment, or reports?
16. **Dev builds must not touch real data.** The database belongs in the user app-data folder, with one database per Electrobun channel.

Nits:

- Use "client project" or a glossary entry, because "project" also means a moon project. Owner: a glossary entry; "project" stays the domain word (see Owner decisions).
- Red and yellow must be tokens in `@theme` in `apps/kontor/src/styles.css`.
- Entity file names: hyphenated and matching the glossary (`contract-terms.ts`, `dated-item.ts`).
- Content items should store the target network now, so later social posting needs no schema change.
- English-only UI strings in the MVP. Language switching comes later.

### Contradictions and resolutions (inventive lens)

| Contradiction                                           | Resolution                                                                                                                                                                                                                                                                                                                                                 |
| ------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Real time vs a desktop app that is often closed         | Sources never push to the app. An always-on part (Worker or sync loop) writes event records with a cursor. On open, the app catches up from its last cursor, then follows a LIVE query. Option: close to tray, so "closed" means "hidden".                                                                                                                 |
| One source of truth vs local copies of Gmail/Holvi data | Segment facts by owner. Mirrored records are read-only and keyed by the source id (`gmail_message:<id>`, `holvi_tx:<id>`), written by upsert, and can always be rebuilt. Kontor never edits a field another system owns; it links to it. One exception: a short excerpt saved when an email becomes a content idea or a terms source, as a dated snapshot. |
| Manual terms now vs AI extraction later                 | Terms are immutable versions with `author` (owner or agent) and `status` (proposed or confirmed). In the MVP they are always owner and confirmed. Later the agent writes proposals into the same table, with no migration.                                                                                                                                 |
| Keyboard-first vs thumb-reach mobile later              | One command registry (id, label, keys, scope, handler), a plain array. The palette, shortcuts, buttons and the later mobile bottom bar all run commands. No shortcut-only or hover-only actions.                                                                                                                                                           |
| Dated home screen vs undated items that need action     | An untriaged incoming item could take its arrival time as an implicit date and stay until it is handled (then notification and home item are one record). Lighter alternative: an "undated" command in the palette. Owner to choose.                                                                                                                       |
| One email linked to a project and a content idea        | Links are edges, not containers: SurrealDB `RELATE` (email -> project, email -> idea, payment -> project).                                                                                                                                                                                                                                                 |

## Goals vs. Non-Goals

**Goals (MVP)**

- Track email threads with potential clients and recruiters: Gmail threads labeled `Kontor`, listed and readable in Kontor, linked to projects.

- Show, edit and save Kontor-owned records by hand: client projects, versioned contract terms, payments (in and out, recorded only), content items and ideas.
- A home screen of dated items: buckets overdue, today, tomorrow (red), in 2 days (yellow), later (no color). Buckets are computed at render time, labeled as well as colored, and re-sorted at local midnight.
- Keyboard-first: the ui-sdk command palette over one command registry and a small fixed shortcut set (palette, go home, new item, save, cancel).
- Real time on Kontor's own data: a change made in one client shows at once in another (LIVE queries).
- A link from a project or terms to its source email, typed in as a Gmail thread URL or id.
- Schema version, numbered forward-only migrations, a backup before each migration, and a refusal to open a newer schema.

**Non-Goals (MVP)**

- Holvi connector, Gmail push, Cloudflare Workers. Gmail itself (threads labeled `Kontor`) is MVP core (see Owner decisions).
- OS-native notifications (click handling is macOS-only in Electrobun).
- Paying other freelancers from Kontor (payment initiation): only recording such payments.
- A tax rule engine; stored tax totals (derived from payments instead).
- Leads, Contacts (a plain-text counterparty is enough), Tasks, Calendar, unless the owner keeps them.
- A deployed web product with financial data (the web build stays a dev view unless a login and hosted DB exist).
- Mobile layout, social posting, AI agents, UI library extraction, multi-device sync engine, custom keymaps, undo history, i18n.

## Alternatives Weighed

**Where SurrealDB runs (the main open decision)**

| Option                                                                                                        | For                                                                                                                                 | Against                                                                                             |
| ------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------- |
| A. Hosted (VPS or SurrealDB Cloud); both builds connect over WebSocket                                        | One truth for desktop, web and later mobile; Workers can write events into it                                                       | No offline use; a server to run and secure; hosting cost (UNVERIFIED pricing)                       |
| B. Embedded in the Electrobun main process, reached over RPC                                                  | Offline, local data                                                                                                                 | Web build has no data; a second data path later; embedded engine under Bun UNVERIFIED               |
| C. A local `surreal` server started by the main process on localhost; the page uses the JS SDK over WebSocket | One connection path for desktop and web dev; offline desktop; moving to hosted later only changes the URL plus an export and import | Bundling `surreal.exe` (size, UNVERIFIED); a child process to manage; Workers still cannot reach it |

The reviewers split: design and inventive favor A (mobile web on Cloudflare makes B a dead end), and implementation readiness favors C. All agree on the access pattern: the page talks to SurrealDB directly behind one Angular InjectionToken, like `WINDOW_CONTROLS`, with an in-memory stand-in for tests. Electrobun RPC stays for window and OS work only. Synthesis: start with C, keep the URL configurable, and move to A when the first Worker or the web product arrives. Owner decides, after the spike.

**Real-time events per source**

- Gmail: poll `history.list` (desktop timer or Worker cron, about 1 minute) vs `users.watch` through Pub/Sub to a Worker. Decided (owner, 2026-12-08): real time only, no polling: IMAP IDLE with the `https://mail.google.com/` scope (https://developers.google.com/workspace/gmail/imap/xoauth2-protocol); IMAP also serves other providers. Pub/Sub was dropped: it needs a billing account and IAM changes in every user's own project.
- Holvi: API or PSD2 aggregator (UNVERIFIED availability) vs notification emails parsed through Gmail vs CSV import. Recommended: CSV import with upsert first. Check whether the export has a stable transaction id; otherwise dedup by a hash, and identical same-day payments collide.

**Refresh token holder**: the Worker (sync while closed, a bigger trust boundary) vs the desktop OS credential store (smaller exposure, no sync while closed). The choice follows the database location. Decided (owner, 2026-12-08): the Electrobun main process (`apps/kontor/main/gmail`) holds it, in the OS credential store (`Bun.secrets`), with the OAuth client each user enters in the app (owner, 2026-12-08: an open source app ships no client; 1Password would be one more paid app for every user). Not a separate service: with no server yet it would run on the same machine anyway; the main process keeps the token out of the page, and can keep running with the window closed (`runtime.exitOnLastWindowClosed`, a tray). Sync stops while Kontor is not running; a server would bring the service back.

**Contract terms**: fields on the project (simple, loses history) vs versioned terms records with "latest" as a query (chosen by all lenses).

## Key Decisions & Staging for Next Steps

**Owner decisions (2026-12-07)**

- The main goal is tracking email threads with potential clients and recruiters: Gmail threads with the label `Kontor`. Other email (view, process, delete) comes later. This moves Gmail from a post-MVP stage into the MVP core. Changed (owner, 2026-12-08): labels are picked and edited in the app (create, rename and delete reach Gmail, Gmail's changes reach the app), and the threads of the picked label are shown, not only `Kontor`.
- SurrealDB is the main database; Sp00ky syncs it (`@spooky-sync/client-angular`, https://github.com/mono424/sp00ky). Sp00ky is local-first: the page keeps data in IndexedDB, works offline and syncs with a server SurrealDB through its SSP sidecar (Docker). This answers "where the data lives": a server SurrealDB plus a local copy in each client. Risks: its README says "not production-ready. APIs may change without notice"; version 1.0.0-beta.14 (`bun info`); it needs hosted SurrealDB and SSP.
- Production OAuth from the start, no test tokens. For one Google account the "Personal" user type fits: no verification, no 7-day token expiry; it is set once at creation and only its creator can authorize it (https://support.google.com/cloud/answer/15549945, https://support.google.com/cloud/answer/13464323). `https://mail.google.com/` (full mail access, needed for IMAP) is a restricted scope (https://developers.google.com/workspace/gmail/api/auth/scopes); no scope limits access to one label, so the app can read all mail and filters by label itself. Serving other users later needs a new External project with verification and an annual security assessment.
- First everything runs locally (SurrealDB and the Sp00ky server parts on the dev machine) to see how it works; where the server runs later is decided after that.
- Login, logout, sign-up and the rest of web security come with the web build, not before.
- Step by step, smallest first.
- Glossary: domain terms (project, lead, contract) are separate from development tooling terms (moon project), so "project" stays the domain word.

**Decisions proposed (record each in the repo with its reason when it enters the code)**

1. A fact ownership table in the design doc: per fact, the owner, whether it is editable in Kontor, and the stored key.
2. One data-access contract in the UI: direct SurrealDB access via an InjectionToken, with no Electrobun imports in feature code.
3. A dated-item contract: each module provides (kind, ref, title, date, dateKind), and home only sorts and buckets. The bucket rule is a pure function with a clock argument, tested at midnight, at a DST change and at the 2-day edge. Date-only values are `YYYY-MM-DD`; instants are UTC.
4. Money is integer minor units plus an ISO currency code.
5. Contract terms are append-only versions (project, amount, currency, unit, hours, valid-from, source email id, author, status).
6. Ingest contract (post-MVP connectors): a connector emits (source, externalId, kind, occurredAt, ref), stored once and deduplicated by (source, externalId), with one cursor per source. A notification is a view over events plus read state in the DB; a click routes to `ref`. In-app toasts only.
7. One command registry as a plain array; Ctrl+K opens the palette; sequence shortcuts (for example `g h`) avoid reserved browser keys.
8. Per-source sync health (last success, last error, cursor) is shown in the app, with a visible "stale" state; the main process logs to a file in app data.
9. The MVP sections replace `sections.ts`, README.md line 3 and the `package.json` description in one PR; Home is the default route.

**Staging (each a small PR)**

0. Spike, not merged: SurrealDB with Sp00ky on Windows. Write a record from the page in the desktop and web builds, see it sync, check `trustedDependencies: []` and bundle size. Output: a decision note.
1. Gmail (owner's main goal): OAuth (Personal user type), real-time mirror of threads labeled `Kontor` (bodies fetched on demand), a thread list and a thread view.
2. Persistence token, migration v1 (meta version, backup), Project CRUD linked to threads, home screen buckets, palette commands "New project" and "Open".
3. Contract terms as versions, linked to their source email.
4. The notifications table and live subscription: a new message in a `Kontor` thread shows a toast.
5. Payments by hand, then Holvi (CSV import or its MCP connection, if a custom client is allowed).
6. Content items and ideas, email to content idea.
7. Later: a Worker for OAuth callbacks, web login and security, mobile, other email.

**Open questions for the owner**

- Where does the server SurrealDB with the Sp00ky SSP run (VPS, SurrealDB Cloud), and who holds the Gmail refresh token: that server or the desktop?
- Which date field per type puts an item on home, and how do undated actionable items surface?
- Do terms need history now? What does "hours" mean per unit? Which currencies, and is VAT handled?
- Is Taxes a record type in the MVP, or derived later?
- Are Leads, Contacts, Tasks and Calendar in the MVP?
- Is a payment always tied to a project, and can it be split across projects?
- Personal Gmail or Google Workspace (Workspace allows the "Internal" user type instead of "Personal")?
- Is a one-minute delay acceptable as "real time" for polled sources? Is close-to-tray acceptable?

**Must verify before deciding (UNVERIFIED)**

- The SurrealDB JS SDK under Bun and in WebView2, LIVE SELECT over WebSocket, and bundling `surreal.exe` in Electrobun.
- Holvi: no public API or webhooks found. Holvi offers a read-only MCP connection over OAuth with PKCE (accounts, balances, transactions, invoices, contacts; https://www.holvi.com/ai-assistant-connection/); whether a custom app can be its client, and the CSV export fields, are still open.
- Gmail, checked 2026-12-07: an external app in "Testing" gets refresh tokens that expire in 7 days (https://developers.google.com/identity/protocols/oauth2); a "Personal" app has no 7-day expiry and needs no verification, is set once at creation and only its creator can authorize it (https://support.google.com/cloud/answer/15549945); `users.watch` must be renewed at least every 7 days, and for installed apps Google still recommends polling (https://developers.google.com/workspace/gmail/api/guides/push). Still open: whether `gmail.readonly` is a restricted scope, and quotas.
- The Electrobun app-data path API (`Bun.secrets` in the Hutch-bundled Bun verified on Windows, 2026-12-08).
- Whether wrangler runs under `bun run --bun`; reserved shortcuts in browsers and WebView2.

## Reviewer Status

| Reviewer                       | Status    |
| ------------------------------ | --------- |
| `egm-design`                   | completed |
| `egm-codebase-details`         | completed |
| `egm-zoom-out`                 | completed |
| `egm-comprehension`            | completed |
| `egm-implementation-readiness` | completed |
| `egm-structural`               | completed |
| `egm-inventive-catalyst`       | completed |
