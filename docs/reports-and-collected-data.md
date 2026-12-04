# Reports and collected data — Screen Time

Reference for people and AI agents who want to propose improvements to the current reports or new
ones. It describes what the extension **collects**, how it is **stored**, what the **current
reports** show, and the **limits** (privacy and technical) any proposal must respect.

State described: `develop` after the prototype-fidelity redesign of the Reports tab (December 2026).
Code is the source of truth; paths below point to it.

---

## 1. Product constraints a proposal must respect

Binding rules live in `AGENTS.md` ("Product rules"). The ones that shape reports:

- **Local only.** No account, server, analytics or network request. Reports read IndexedDB
  directly (Dexie `liveQuery`); there is no message bus and no backend.
- **Hostname only.** Never a URL, page title or query string. A report can never show _which page_
  of a site, only the site.
- **No new permissions** without approval (`storage`, `idle`, `alarms`, `tabs`, `unlimitedStorage`
  only). No `host_permissions`, no content scripts. So no per-page signals (scroll, video title,
  tab count over time, etc.).
- **Rule, display name and category are resolved at query time**, never stored on the interval.
  Renaming a site or recategorising it regroups the **whole history** in every report.
- **Timestamps are UTC epoch ms; the local day is derived at query time** (time zone passed in,
  intervals clipped at local midnight, split by local hour). `src/core` is pure and never reads the
  clock.
- Observed (non-listed) sites exist **only as hourly totals**, never as intervals, and are never
  added to monitored totals.

## 2. What is collected

### 2.1 Counting rule (when time is recorded)

Time counts only while: browser window focused AND tab is the active one of that window AND
hostname is monitored (enabled rule) — or observed, in "monitor everything" mode — AND
`chrome.idle` is `active`. Idle/locked never counts, even with media playing. Full screen has a
three-valued setting (`normal`, `counts-when-idle`, `never-counts`). Incognito is off by default.
Intervals shorter than 1 second (`MINIMUM_INTERVAL_MS`) are treated as noise and discarded/merged (`interval-noise`). A heartbeat
alarm (1 min) closes orphaned intervals after a browser crash.

### 2.2 Stored data (IndexedDB, `src/storage/database.ts`)

| Table                                                      | Shape                                                                                                   | Notes                                                                                                                                                                                             |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `intervals` (monitored time)                               | `{ id, hostname, startedAt, endedAt }` — epoch ms UTC, `endedAt > startedAt`                            | One row per stretch of attention. Index on `startedAt`, `hostname`, `[hostname+startedAt]`. The finest-grained data in the product.                                                               |
| `observedBuckets` (outside the list, only with mode "all") | `{ day: 'YYYY-MM-DD' (local), hour: 0–23 (local), hostname, milliseconds }` — key `[day+hour+hostname]` | Hourly totals only. Never for localhost, IPs, single-label hosts, `.local/.internal/.lan/.home/.corp`, nor for monitored or excluded hosts. Deleted after the retention window (default 90 days). |

### 2.2.1 Configuration (`storage.local`, Zod-validated; included in the backup)

| Item                      | Shape / meaning                                                                                 |
| ------------------------- | ----------------------------------------------------------------------------------------------- |
| Monitoring rules          | `{ id, hostnamePattern (covers subdomains), displayName (1–80), enabled, categoryId? }`         |
| Categories                | `{ id, name (1–40, unique ignoring case), color '#rrggbb' }`                                    |
| Limits                    | `{ id, target: {kind: 'rule'                                                                    | 'category', id}, allowanceMinutes (1–1440), mode 'soft'                           | 'hard', extraMinutes (1–120), warningMinutes? (1–1440; absent = warn at 80 % of the allowance), enabled }` |
| Limit overrides (per day) | `{ limitId, day, kind: 'extra-minutes'                                                          | 'ignore-for-today' }` — soft-block decisions; kept 31 days; **not** in the backup |
| Excluded hostnames        | list of hostnames never recorded (cover subdomains)                                             |
| Settings                  | `idleThresholdSeconds`, `language`, `theme`, `trackIncognito`, `monitoringMode` ('allowlist'    | 'all'), `fullscreenBehavior`, `observedRetentionDays`                             |
| AI prompt options         | switches, context text and goal of the "Análise com IA" card (`aiPromptOptions`, Zod-validated) |

### 2.2.2 Ephemeral state (`storage.session`, not reportable history)

Focused tab (window/tab ids, monitored/observed hostname), idle/locked flags, window full-screen
flag, the open interval (hostname, start, last heartbeat) and the open observed session.

### 2.3 What is NOT collected (cannot back a report)

URLs, titles, search terms, page counts, clicks/keystrokes, media titles, scroll depth, tab counts,
referrers, number of visits/sessions _per page_, anything about sites outside the list **in
allowlist mode**, and the fine timeline (intervals) of observed sites in any mode.
Derived (already built): **visits per site** (intervals less than 5 minutes apart are one visit,
`site-activity.ts`) and **session counts, averages and the short/long split** (`session-summary.ts`).
Still only possible, not built: switching frequency (gaps between intervals), first/last activity
of the day.

### 2.4 Backup

Versioned JSON (format v4; v1 to v3 still import): rules, categories, settings, intervals (no row
ids), limits (with `warningMinutes`), excluded hostnames, observed buckets. Local export/import
only.

## 3. Common building blocks (reuse in any new report)

- `resolveSite(input, hostname)` → `{ siteKey (rule id or raw hostname), displayName, categoryId|null }`
  — **the single place** that regroups history after renames/recategorisation
  (`src/core/reporting/range-report.ts`). Uncategorised = no rule, rule without category, or deleted
  category.
- Range presets: today, yesterday, last 7 days, last 30 days, this month, custom
  (`report-range.ts`); the week (Sunday first, `local-week.ts`, `week-selection.ts`).
- Filters (`report-filters.ts`): sites, categories (including "uncategorised"), weekdays; AND between
  criteria, OR inside a list.
- Hour splitting (`hour-splitting.ts`) and DST-safe day handling; open interval included up to "now"
  (`open-interval-span.ts`), refreshed every 15 s in reports (1 s in the popup).
- Duration formatting: `formatReportDuration` ("2h 55min", used by the Reports tab) and
  `formatDurationWithSeconds`; `formatClockDuration` (HH:mm:ss) and `formatClockAxisDuration`
  (HH:mm) remain for the popup and the heatmap readout (`report-duration.ts`, `format-duration.ts`).

## 4. Current reports

### 4.1 Reports tab (`src/ui/features/reports`, core in `src/core/reporting`)

Controls: range picker (presets + custom dates) and filter bar (site, category, weekday toggles,
clear). Filters apply to everything below except where noted. Reading order: summary cards, the
weekly heatmap, the stacked daily chart with category share, site ranking and share, the weekly
comparison, sessions, limit adherence, and the AI analysis card. Before those:

0. **Summary cards and insights** — `ReportSummaryCards`, `summary-badges.ts`, `site-insights.ts`:
   total, daily average, today against yesterday, delta badges against the previous period, and
   notes (uncategorized time, share of the top 3 sites, new sites).

1. **Weekly heatmap** — `weekly-heatmap.ts`, `WeeklyHeatmapSection`/`Grid`.
   7 days × 24 local hours, 5 intensity levels relative to the busiest cell, peak cell, total, week
   selector (can only go back to the oldest recorded interval). Uses the site and category filters
   but **ignores the weekday filter and the range picker** (it has its own week). DST: always 24
   cells; a repeated hour is summed.
2. **Time per day, by category (stacked bars)** — `StackedDailyChart`, data `RangeReport.days` +
   `categoryDays`. One bar per day in the range (zero days included), stacked by category colour
   (uncategorised is its own segment), total label per day, legend, period total in the header.
   Clicking a segment/legend item/list row dims the other categories (local selection, not a filter).
3. **Category share list** — beside the stacked chart: colour, name, progress bar, percentage of the
   period total; linked to the stacked chart's selection.
4. **Time per site (horizontal bars)** — `TotalsBarChart`, data `RangeReport.sites` (largest
   first; key = rule id or hostname). Hidden accessible table with HH:mm:ss and share.
5. **Site share (pie)** — `ShareChart`; top 6 sites, the rest folded into a non-selectable
   "Other"; linked to the site bars' selection.
6. **Weekly comparison, sessions and limit adherence** — `weekly-comparison.ts` (this week against
   the previous one, per day and per category), `session-summary.ts` (count, average, short and
   long split) and `limit-adherence.ts` (days within each limit). Limits are measured against the
   limit as it is today: there is no version history.
7. **AI analysis (copy and paste)** — `core/ai-prompt`, `AiPromptCard`: builds a text prompt of
   aggregates in ten blocks (hostnames only with the "site names" switch, off by default) and
   copies it on click. No network request; the options persist through `aiPromptOptions`.
8. **Time outside your list** — `OutsideListTotal` / `useOutsideListTotal`: one number, the sum of
   observed buckets over the range. Hidden when it is zero; with the mode off but kept data it is
   shown with a "not growing" note. It **does not include the session in progress** and is never
   added to monitored totals. Not affected by site/category filters.

`RangeReport` also exposes `siteOptions` (sites with time in the range, regardless of filters) to
feed the site filter.

### 4.2 Popup (`src/ui/features/popup`, `today-summary.ts`, `core/active-site`)

Today's total and the top sites (name, duration, share of the day), live per second, including the
open interval; and the active site: today's time, visits and sessions, its limit (set, edit, remove)
and the near-limit and exhausted states.

### 4.3 Discover tab (`src/ui/features/discover`, `observed-totals.ts`)

Only with mode "all". Table of observed hostnames with total time for the chosen period, a
4-week sparkline and the variation against the previous week; per row actions to start monitoring
the site (create a rule) or exclude it. Totals only, never a timeline.

### 4.4 Limits (derived reports, not charts)

`limit-usage.ts`: time used today per limit target (site rule or category) against the daily
allowance; near-limit warning (action badge) at the per-limit `warningMinutes` or 80 % of the
allowance (`limit-warning.ts`); block page when exhausted; soft limits allow extra minutes or
"ignore for today" (stored as overrides). `limit-adherence.ts` reports the days within each limit.

### 4.5 Export

- Reports tab: CSV or JSON of the figures the tab shows (`export-report.ts`, `report-export.ts`),
  built in memory and downloaded locally; the file carries site names and hours.
- Data tab: JSON backup of everything above and deletion controls for intervals and observed data.

## 5. Gaps and proposal prompts for AI agents

Ideas that fit the existing data (no new permission, no new collection). Check each against §1.

Already built (do not propose again): week-over-week comparison, daily average, delta badges, the
session summary, limit adherence, the Discover sparkline, CSV/JSON export and the AI prompt.

**Comparisons and trends (data: intervals, already queryable)**

- Median and weekday profile ("Mondays are your heaviest day") for a range.
- Streaks/consistency: days with zero time on a category, longest streak.
- Trend per site in the Reports site list and rank changes.

**Session-shaped reports (data: each interval is a session)**

- Session count per site and category (the summary exists only for the whole range); distribution
  of session lengths.
- Switching/fragmentation: number of intervals per hour, gaps between sessions, "doomscrolling
  index" (many short sessions vs few long ones).
- First and last activity of the day; active-hours window; late-night usage (e.g. after 23:00).

**Time-of-day analysis (data: hour splitting already exists)**

- Heatmap per site or per category (it already honours filters); hour-of-day profile aggregated over
  the range instead of one week; weekday × hour for 30+ days.

**Limits and goals (data: limits, overrides, intervals)**

- Limit history: days a limit was exhausted, how many extra-minute grants / ignores per limit
  (overrides are per day and may be kept only briefly — verify retention before relying on them).
- Usage vs allowance per day as a bar with a limit line; forecast "you will hit the limit at ~HH:mm".
- Weekly goal (target total) and progress.

**Discover (data: observed buckets, only totals)**

- Top observed sites by category suggestions; growth of an observed site (hourly buckets allow a
  day/hour profile, not sessions); "time outside list" as a share of all tracked time (keep the two
  figures separate unless the UI states otherwise).

**Presentation and export**

- Printable weekly summary (CSV/JSON export and the copyable AI text digest already exist).
- Per-chart improvements: bar value labels, empty-state copy, truncation/"Other" handling beyond
  the top 6 sites (currently unreachable from the pie by keyboard), range comparison overlays.

**Not feasible without changing product rules (needs approval)**: per-page/URL reports, title or
search-term analysis, anything about unlisted sites in allowlist mode, cross-device sync, cloud
insights, notifications requiring new permissions.

## 6. Implementation notes for proposals

- Put maths in `src/core/reporting` (pure, tested with the time zone passed in); queries in
  `src/storage` (`range-report-query.ts`, `weekly-heatmap-query.ts`, `observed-bucket-repository.ts`);
  UI in `src/ui/features/reports` with `liveQuery` hooks.
- New data fields need a Dexie `version(n)` block, Zod schema, backup-format bump and a migration
  test. Prefer **derived** metrics over new stored fields.
- Every feature adds tests; charts use Recharts (jsdom cannot lay them out: test through the
  accessible hidden tables and controls). Functions ≤ 20 lines, files < 500 lines, no abbreviations.
- i18n: every string goes through `public/_locales/{en,pt_BR}/messages.json`.
