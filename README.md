# Screen Time

A Chrome/Edge extension (Manifest V3) that measures how long you spend on the websites you choose to monitor, such as social networks.

Everything stays on your machine: no account, no server, no analytics and no network requests. Only the hostname is stored, never the URL, title or query string, and sites you did not add to your list are never recorded.

> **Status:** early development. The extension is not usable yet. The plan lives in issue [#1](https://github.com/antonionarcilio/screen-time/issues/1) and its sub-issues.

## How time is counted

Time counts only while all of these hold:

- the browser window is focused and the tab is the active one;
- the hostname matches one of your monitoring rules;
- the system is not idle or locked (the idle threshold is configurable).

## Planned features (v1)

- Popup with today's total and top sites.
- Reports page with charts, filters and a sortable table.
- Monitored sites and editable categories.
- Language (pt-BR and en), theme and incognito settings.
- JSON export, import and data deletion.

## Stack

WXT, TypeScript, React, shadcn/ui, Tailwind CSS, Recharts, TanStack Table, Dexie (IndexedDB), Zod, Vitest and pnpm.

## Development

The project is not scaffolded yet (see issue [#2](https://github.com/antonionarcilio/screen-time/issues/2)). Once it is, the scripts will be:

```bash
pnpm install
pnpm dev        # run the extension in a development browser
pnpm test       # Vitest
pnpm lint       # ESLint
pnpm typecheck  # tsc --noEmit
pnpm build      # production build
```

## Contributing

Read `AGENTS.md` for the product rules, code style and architecture rules before changing anything.
