---
status: accepted
supersedes: 0001
---

# Two phases: local product first, then blocking and accounts

The prototype (`prumo.pen`) covers more than the local-only product. We build it in two phases.

**Phase 1 (popup, app shell, Sites, Reports, Categories, Limits, block page, Discover, Settings, Data):** the product rules of `AGENTS.md` apply unchanged: local only, hostname only, no new permission, no network request.

**Phase 2 (stage 11 Blocking, stage 12 local login, stage 13 remote login):** accounts, site blocking with a PIN and, for remote login, a server and network requests are in scope. Phase 2 lifts the Phase 1 rules one stage at a time: nothing is built until its own ADR states the rules it changes (permissions for blocking, what leaves the device and where it is stored for remote login, conflict handling, account deletion) and `AGENTS.md` is updated in the same change. Stage 12 keeps the "Continue with Google" button disabled and needs no network.

Supersedes ADR 0001, which parked those screens as out of scope.
