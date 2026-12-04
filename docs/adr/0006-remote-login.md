---
status: proposed
---

# Remote login, account and sync (stage 13)

Proposed, not accepted. Written early so the context is not lost. This stage breaks the Phase 1 promise (no server, no network requests), so it needs the most decisions.

## Prototype frames

My Account and its modals: edit profile, switch account, sign out, end session, revoke Google access, export account data, confirm identity, delete account, session expired, account deleted (`RwGlE gZsWu FYQU6 doqLh M7fl3x GK43j QdYz2 x6tv7 f7n6H oXxb8 ssRTq`); connect Google, data conflict, migrating data, back to Local Mode (`D9VKM Md5bZ jI6hE VjHdb`). Every frame has a dark twin.

## What the current rules forbid

Local only, no server, no analytics, no network request, hostname only, and the permission list in `AGENTS.md`. All of those change in this stage.

## Open questions

- The server: what it is, who runs it and where data is stored.
- What leaves the device (hostname totals, intervals, settings) and what never does.
- Authentication with Google: the permission or identity API needed and the manifest changes.
- Conflict handling when local and remote data differ, and what "migrating" moves.
- Account deletion and data export, and what the privacy policy must say.
- Whether the product remains usable fully offline and in Local Mode.
