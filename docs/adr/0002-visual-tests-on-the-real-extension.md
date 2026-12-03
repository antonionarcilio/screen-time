---
status: accepted
---

# Visual tests run on the real extension

Visual regressions are caught by Playwright loading the built extension (`--load-extension`, Chromium in its new headless mode) and comparing screenshots of a component gallery and of the Options pages, in light and dark. The gallery is an extension page that exists only in a build made with WXT mode `visual`; the normal build carries no gallery and no seeding code, and `pnpm check:production` fails if either shows up in it. Seed data enters through the real backup import, from the gallery page only.

## Considered Options

- Isolated pages with fakes (a dev server rendering components with a stubbed `browser` and database): rejected because the screenshots would not prove the real extension renders and stores what the product ships, and the fakes would need their own upkeep.
