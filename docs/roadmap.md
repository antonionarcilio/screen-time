# Roadmap

The order of the stages is fixed. The status of each one is not written here: it comes from its
issue (`pnpm roadmap` prints it). A stage issue is labelled `etapa` plus one of
`etapa:especificacao`, `etapa:implementando`, `etapa:aguardando-aprovacao`; a closed issue means
the user approved the stage. See `docs/agents/stage-and-subtask-workflow.md` for how a stage runs
and `docs/adr/0003-two-phases-local-first-then-accounts-and-blocking.md` for the two phases.

## Phase 1: local product (the product rules of `AGENTS.md` apply)

| Stage | Screen                                                                                                    | Prototype frames                                  |
| ----- | --------------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| 1     | Popup (pilot of the process)                                                                              | Kjjrs HKusX B6KVeM Iwp49 cXAQo WpD2O w6NBP6 eQo2N |
| 2     | App shell: sidebar with the Prumo logo (`B56bSR`), content area, header, buttons, toasts, rename to Prumo | D2Nj2 TeXld m2WyU1 uQu9m                          |
| 3     | Monitored sites                                                                                           | mKfCx ilZqd M3wovI njdMo Xpvg7                    |
| 4     | Reports (replaced entirely by the prototype)                                                              | ngFTc vRK5E OA6Iy Uh9yu                           |
| 5     | Categories                                                                                                | W4cg2S u4MD1m F00IV f9jZ2 p4eSlW                  |
| 6     | Daily limits (with the on/off switch)                                                                     | UqAxq zUOBX fvlCG smFT5                           |
| 7     | Limit block page                                                                                          | hOlcy                                             |
| 8     | Discover                                                                                                  | B1XGM                                             |
| 9     | Settings (with the Monitoring and Excluded sites cards)                                                   | c4l5Y                                             |
| 10    | Data                                                                                                      | XqZMV I2Ec8 xdzoU Dj9z5                           |

Each frame also exists in dark ("Tema escuro"); both themes belong to the same stage. First actions
before stage 1: lower the visual tolerance and regenerate every baseline.

## Phase 2: blocking and accounts (each stage starts only after its ADR is accepted)

| Stage | Scope                                                       | ADR                             |
| ----- | ----------------------------------------------------------- | ------------------------------- |
| 11    | Blocking (PIN, what to block, recent blocks, phase 2 popup) | `docs/adr/0004-blocking.md`     |
| 12    | Local login (Google button disabled) and Local Mode screens | `docs/adr/0005-local-login.md`  |
| 13    | Remote login, account, sync, migration and conflicts        | `docs/adr/0006-remote-login.md` |
