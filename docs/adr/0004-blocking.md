---
status: proposed
---

# Blocking with a PIN (stage 11)

Proposed, not accepted. Written early so the context is not lost; the stage's grilling decides the open questions and turns this into `accepted`, in the same change that updates `AGENTS.md`.

## Prototype frames

Introduction, PIN creation, what to block, specific sites, done (`bhW7H X7Uku YnrRb PmM2h A5EDz1`); the Blocking screen, its disabled state and recent blocks (`f5mxv7 uWSOh NNoxL`); the block page for Blocking (`SN0Em`); the phase 2 popup (`gUACL fILgt FQ3Jj`); the PIN, category, adult-sites, disable and temporary-release modals (`H4zQ9 P1N0U vo0cn AU4dE AdFvW o938U g5z8W hCaQg JNTo2 jH0HW UA0dA W7LSU`). Every frame has a dark twin.

## What the current rules forbid

Phase 1 keeps the permissions at `storage`, `idle`, `alarms`, `tabs`, `unlimitedStorage`, with no `host_permissions` and no content scripts. The limit block page already redirects a tab with the `tabs` permission (`src/tracking/block-tab.ts`).

## Open questions

- Which mechanism blocks a site, and does it work with the permissions we have or need a new one?
- Where the PIN lives and how it is stored (hashing, reset, "forgot my PIN").
- What "adult sites" means: a bundled list, its source and how it is updated without a network request.
- How temporary release interacts with limits, overrides and the near-limit badge.
