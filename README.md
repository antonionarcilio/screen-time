# Screen Time

A Chrome/Edge extension (Manifest V3) that measures how long you spend on the websites you choose to monitor, such as social networks.

Everything stays on your machine: no account, no server, no analytics and no network requests. Only the hostname is stored, never the URL, title or query string, and sites you did not add to your list are never recorded.

> **Status:** early development. The project scaffold is in place; the extension does not track anything yet. The plan lives in issue [#1](https://github.com/antonionarcilio/screen-time/issues/1) and its sub-issues.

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

Requires Node and pnpm.

```bash
pnpm install
pnpm dev             # run the extension in a development browser
pnpm build           # production build (Chrome/Edge) in .output/chrome-mv3
pnpm build:firefox   # Firefox build; must keep compiling, not a supported target
pnpm lint            # ESLint + typescript-eslint
pnpm format          # Prettier (write); pnpm format:check only verifies
pnpm typecheck       # tsc --noEmit
pnpm test            # Vitest (fake browser API, in-memory IndexedDB)
```

To load it unpacked, run `pnpm build` and select `.output/chrome-mv3` in `chrome://extensions`.

## Contributing

Read `AGENTS.md` for the product rules, code style and architecture rules before changing anything.
