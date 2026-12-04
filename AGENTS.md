# Screen Time — Chrome extension

Measures time spent on monitored websites (social networks and others). Local-only: no account,
no server, no analytics, no network requests. Targets Chrome and Edge (MV3).

## Stack

WXT, TypeScript (strict), React, shadcn/ui, Tailwind CSS, Recharts, TanStack Table, Dexie
(IndexedDB), Zod, Vitest, pnpm.

## Product rules (do not change without asking)

- Time counts only when: browser window focused AND tab is the active one AND hostname is monitored
  (an enabled rule covers it) or, in "monitor everything" mode, observed AND `chrome.idle` state is
  `active`. Idle/locked never counts, even with media playing. Full screen has a three-valued
  setting: "normal" (the default, a full-screen window counts like any other), "counts-when-idle"
  (it keeps counting while the system reports idle) and "never-counts" (a full-screen window never
  counts, even while the user is active). A locked screen never counts in any of them.
- Store the hostname only. Never store URL, title or query string.
- Hostnames that match no rule: with the monitoring mode "allowlist" (the default) they are never
  persisted. With the mode "all" (explicit opt-in, behind a confirmation warning) they are persisted
  only as hostname totals per local day and hour, never as intervals, never with an address or
  title, and never for automatically skipped hosts (localhost, IP addresses, single-label names,
  `.local`, `.internal`, `.lan`, `.home`, `.corp`). A monitored hostname is never observed.
- No `host_permissions`, no `<all_urls>`, no content scripts, no network requests (in both modes).
  Incognito is off by default (observed time follows the same incognito setting).
- Permissions: `storage`, `idle`, `alarms`, `tabs`, `unlimitedStorage`. Adding one needs approval.
- Rule, display name and category are resolved at query time, never stored on the interval.

## Code style

- Functions: 4-20 lines. Split if longer.
- Files: under 500 lines. Split by responsibility.
- One thing per function, one responsibility per module (SRP).
- Names: specific and unique. Avoid `data`, `handler`, `Manager`.
- No abbreviations in variable, function, key or file names. Single-letter names only for conventional
  loop indexes and trivial callbacks.
- No code duplication. Early returns over nested ifs. Max 2 levels of indentation.
- Exception messages include the offending value and the expected shape.
- Validate every external value (imported JSON, stored settings) with Zod; derive types with `z.infer`.
- Generated shadcn code in `src/ui/components/ui/` is exempt from these rules (regenerating overwrites edits).

## Architecture rules

- `src/core/` is pure: no `browser.*`, no IndexedDB, no `Date.now()` (receive time as an argument).
- Only `src/platform/` calls browser APIs. Always import `browser` from `wxt/browser`, never `chrome`.
- The background entry only registers listeners (synchronously, at top level) and delegates.
- Popup/options read Dexie directly (`liveQuery`); there is no message bus. Config goes through
  `storage.local`; the background reacts to `storage.onChanged`.
- Timestamps are epoch UTC; the local day is derived at query time, clipping intervals at midnight.

## Workspace structure

```
src/
  entrypoints/   background.ts, gallery/ (component gallery and visual seed; exists only in the `visual` build), popup/ (today's total and top sites), limit-blocked/ (block page of an exhausted limit), options/ (tabs: Reports, Monitored sites, Categories, Limits, Discover, Settings, Data)
  core/          pure logic:
                 monitoring-rules/ (hostname normalization, rule matching, rule-coverage, exclusion-conflicts)
                 display-name-suggestion/ (bundled dictionary of known sites, suggestDisplayName, chooseRuleDisplayName for the popup)
                 limits/ (limit usage today, targets, enforcement decision and first-to-exhaust rule, overrides, near-limit warning (limit-warning: the per-limit `warningMinutes`, or 80% of the allowance when absent), block page address and return address)
                 observation/ (observed buckets per local day and hour, totals, period and retention maths)
                 session-tracking/ (counting state machine incl. idle, lock, fullscreen and the monitored/observed/ignored tier, automatic skips, URL to hostname, orphan-recovery, interval-noise)
                 reporting/ (local-day and range math, hour splitting, report-filters, local-week and week-selection, weekly-heatmap (7 by 24 matrix), per-day, per-site and per-category totals, today-summary, format-duration)
  schemas/       Zod schemas and derived types: monitoring-rule, category, interval, tracking-state, settings, limit, limit-override, observed-bucket, excluded-hostnames, backup-document (format versions 1 to 4; each older version must keep importing), retention-days and the *-draft-check form checks
  storage/       repositories: monitoring-rule, category, limit (+ limit-store queue), limit-override, exclusion-list, settings, tracking-state (session storage); Dexie database.ts (intervals, observed buckets) with interval-repository (atomic discard and merge of noise) and observed-bucket-repository; queries (range-report, weekly-heatmap, oldest-interval); backup-export/backup-import; interval-deletion, exclude-observed-site, observed-data-controls; mutation-queue (serialized writes)
  tracking/      wiring between browser events and the core: event listeners, serial queue, session tracker, tracking-policy, idle-tracking, heartbeat-tracking (re-reads focus each minute), focus-recheck (second focus read after a "no window" event), orphan-controls/orphan-storage, observed-recording and observed-retention-cleanup, limit enforcement (limit-decision-reader, limit-enforcer, block-tab, limit-enforcement-registration) and the near-limit badge (limit-warning-badge)
  platform/      browser API adapters: tabs, windows (focus, bounds and fullscreen state), idle, alarms (heartbeat, limit and cleanup alarms), action-badge, extension-pages, time-zone, lifecycle, session-storage, local-storage, active-tab, options-page, translate, message-catalog
  ui/            components/ui/ (shadcn), ErrorBoundary.tsx, PreferencesBoundary.tsx (language and theme), features/ (popup, reports, options-navigation, monitored-sites, categories, limits, limit-blocked, discover, excluded-sites, settings, data), hooks/, lib/ (translate-duration, apply-theme, download-text-file), mount.tsx
  testing/       gallery-leak-check.ts (production-absence check), test harness: setup.ts (fake browser), fake-clock.ts, memory-database.ts, memory-screen-time-database.ts, simulated-browser.ts (windows, fullscreen state, tabs and redirects, incognito, idle, lock, alarms, action badge), tracking-world.ts, limit-world.ts, category-limit-world.ts, seed-backup-data.ts, stub-resize-observer.ts
public/_locales/ i18n (pt_BR, en)
```

Tests sit next to the code as `*.test.ts`. Visual specs (Playwright) live in `tests/visual/` with their baselines in
`tests/visual/__screenshots__/`; `scripts/` holds `check-production-absence.ts`.

## Tooling

- `pnpm lint` (ESLint + typescript-eslint), `pnpm format` / `pnpm format:check` (Prettier), `pnpm typecheck` (`tsc --noEmit`),
  `pnpm test` (Vitest). No pre-commit hook.
- `pnpm test:visual` builds in WXT mode `visual` and runs the Playwright specs in `tests/visual/` against the real
  extension; `pnpm test:visual:update` does the same and regenerates the baselines in
  `tests/visual/__screenshots__/`. `pnpm check:production` builds normally and fails if the gallery or its seeding
  code leaked into `.output/chrome-mv3`. See `docs/adr/0002-visual-tests-on-the-real-extension.md`.
- Every feature adds or extends a test; a bug fix gets a test that fails without the fix.
- `wxt build -b firefox` must keep compiling, but Firefox is not a supported target in v1.
- The visual prototype is `prumo.pen` (pen.dev); `docs/design-inventory.md` maps each of its frames to a phase and an issue.

## Git Workflow

- Git operations are managed by the user through custom automation.
- Never execute Git write operations unless the user explicitly instructs you to do so.
- Never generate or suggest commit messages unless explicitly requested.
- Never stage files (`git add`) unless explicitly requested.
- Never create, delete, or switch branches unless explicitly requested.
- Never rewrite Git history without explicit approval.
- Always preserve uncommitted changes.
- Do not skip git hooks with `--no-verify` unless explicitly required.

### Git flow

The repository uses git flow with default settings: `master` holds production releases, `develop`
is the integration branch, and supporting branches use the prefixes `feature/`, `bugfix/`,
`release/`, `hotfix/` and `support/` (no version tag prefix). The configuration lives in the local
`.git/config`, so a fresh clone needs `git flow init -d`.

- Feature and bugfix work starts from `develop` and returns to it. Nothing is committed directly to `master`.
- Starting or finishing a git flow branch (`git flow ... start/finish`) is a branch operation: only when the user asks.

## Comments

- Keep existing comments; don't strip them on refactor.
- Write WHY, not WHAT.
- Docstrings (JSDoc) on public functions: intent + one usage example.
- Reference issue numbers / commit SHAs when a line exists because of a specific bug or upstream constraint.

## Agent skills

### Issue tracker

Issues and specs live in GitHub Issues (`antonionarcilio/screen-time`), via the `gh` CLI. See `docs/agents/issue-tracker.md`.

### Triage labels

Default vocabulary: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and `docs/adr/` at the repo root. See `docs/agents/domain.md`.
