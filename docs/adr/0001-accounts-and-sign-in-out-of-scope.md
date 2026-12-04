---
status: superseded by 0003
---

# Accounts and sign-in are out of scope

The product promise is local-only: no account, no server, no network requests (see `AGENTS.md`). The pen.dev prototype (`prumo.pen`) also contains about 22 screens that assume the opposite: Google sign-in, My Account, Local Mode, and data connect, migration and conflict flows. We decided not to implement any of them. They stay in the prototype as parked, so nobody builds them by accident. If accounts ever become wanted, the privacy rules in `AGENTS.md` must be changed first, in a new ADR that supersedes this one.
