# Spec: Popup

Stage 1 of `docs/roadmap.md` (issue #62). Extracted from `prumo.pen` on **2026-12-04**. The `.pen` stays
the source; this file is its text mirror. If the prototype changes, extract again before the stage.

## How to read this file

- Every line has a stable id (`S-01`...). Subtasks cite these ids.
- **Status** is one of `done`, `visual`, `feature`, `PENDING(reason)` or `DIVERGENCE`.
  - `done`: the app matches the prototype **by measurement**. On 2026-12-04 I read the computed style of
    every element of the gallery popup states (radius, border, padding, gap, size, weight, colour) and
    compared it with the prototype's resolved values. The "App today" column holds that measurement.
  - `visual`: the feature exists but looks or reads differently (the difference is written in the row).
  - `feature`: the prototype shows something the app cannot do yet.
  - `PENDING(reason)`: cannot be built now, for one of the three allowed reasons (later stage,
    waiting for a user decision, needs a rule change).
  - `DIVERGENCE`: app and prototype disagree on a product decision (the user decides).
- Values are the prototype's, resolved from its variables (light theme). Dark uses the same
  structure with the dark tokens.

## Frames

All 360 wide. The prototype (`prumo.pen`) is the only reference: read a frame with
`Get(id, {resolveVariables: true, resolveInstances: true})`. No images are kept in the repository, they
would go stale. The two exhausted frames had no dark twin; I created both on 2026-12-04 by copying the
light frames with the dark theme. The same day I drew the four app-only states (S-40 to S-43); the
the pause frames you drew were removed again the same day.

| View                  | Light  | Dark   | Height |
| --------------------- | ------ | ------ | ------ |
| Active limit          | Kjjrs  | CL8yo  | 523    |
| Near the limit        | HKusX  | pl5Co  | 523    |
| No limit              | B6KVeM | unxqi  | 524    |
| Not monitored         | Iwp49  | VVVi0  | 488    |
| Editing the limit     | cXAQo  | jYvHs  | 569    |
| Limits tab            | WpD2O  | njTyJ  | 528    |
| Exhausted, soft limit | w6NBP6 | x9L4wA | 568    |
| Exhausted, hard limit | eQo2N  | rgfmk  | 523    |
| Today, no data (new)  | YVpvz  | Xt8Jc  | 415    |
| Limits, none (new)    | ZVZFx  | GLIWR  | 379    |
| No active site (new)  | C8IsC  | NFXhC  | 338    |
| Load error (new)      | H66jH  | J6jck  | 396    |

The extension popup stops at 600 px; `tests/visual/popup-height.spec.ts` already asserts it.

## A. Frame and header

| Id   | Element          | Prototype                                                                                                                                    | App today (measured)                                                                                                                                                | Status                                                                                   |
| ---- | ---------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- |
| S-01 | Popup container  | 360 wide, fill `#F5FAF5`, 1 px border `#D5DDD8`, radius 12, padding 16, gap 14                                                               | padding 14, gap 16, content 332 wide. The gallery draws a 1 px border and radius 12 around the state; the real popup has none, because the browser draws the window | visual (padding 16, gap 14). Border and radius are a browser-window mock: not reproduced |
| S-02 | Brand and status | logo `Logo Mark` 66x22 on the left; on the right "● Monitorando" (dot 6 px `#2E7D5B`, text 11 px `#586361`, 82x14), pushed to the right edge | text "Tempo de Tela" 14 px 600 instead of the logo (header 18 px high); the status label sits next to it on the left                                                | visual (logo, status on the right, header 22 px; Q-D)                                    |
| S-03 | Settings icon    | **removed**: the header has no icon; "Abrir painel" is the way to the options page                                                           | 16 px gear icon that opens options                                                                                                                                  | visual (remove the gear; Q-F)                                                            |

## B. Active site card (all views)

| Id   | Element               | Prototype                                                                                                                                                                                                                                                                              | App today (measured)                                                        | Status                                                              |
| ---- | --------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| S-04 | Card container        | fill `#E7EFEA`, radius 10, padding 14, gap 12                                                                                                                                                                                                                                          | same                                                                        | done                                                                |
| S-05 | Hostname and category | no header row. Active-limit and no-limit views: a column on the right of the counter row (86 wide, right aligned): hostname 13 px 600 `#1F2937`, below it the category 11 px 500 `#586361`. Not monitored and editing views keep one row: hostname left, category right (editing only) | a header row: hostname left, badges right, above the counter                | visual (layout)                                                     |
| S-06 | Category              | plain text, no visible box (its fill equals the card, no padding), 11 px 500 `#586361`; absent when there is no category                                                                                                                                                               | `Badge` with padding 3/10, same fill as the card                            | visual (plain text, no padding)                                     |
| S-07 | Status badges         | **removed from every view**. The state shows only by colour: the counter and the bar (amber near the limit, red when exhausted)                                                                                                                                                        | badges "Monitorado", "Quase no limite", "Limite atingido", "Não monitorado" | visual (remove the four badges; keep a screen-reader text, see Q-F) |

## C. View: active limit and near the limit

| Id   | Element          | Prototype                                                                                                                      | App today (measured)                                                                                                 | Status                       |
| ---- | ---------------- | ------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------- | ---------------------------- |
| S-08 | Counter          | label "Restante hoje" 11 px `#586361`; value `MM:SS` 30 px 600 (`17:42`); near the limit `#904C00`                             | same sizes and colours                                                                                               | done                         |
| S-09 | Progress bar     | 6 px, track `#D5DDD8`, radius 3, fill `#2E7D5B`; near the limit `#D67606`; exhausted `#D13530`                                 | same colours; fully rounded (equal to radius 3 at 6 px)                                                              | done                         |
| S-10 | Four stats       | Usado `42:18`, Limite `1 h`, Visitas `3`, Sessão `12:40`; label 11 px, value 13 px 600; gap 8; at exhaustion Usado reads `1 h` | same sizes and gap; Limite reads "1h", Usado at exhaustion "1:00:00"; columns 70 wide (container 332, prototype 328) | visual (duration style, Q-B) |
| S-11 | Scope footer     | left "Limite do site · 1 h · Flexível" 11 px; right link "Editar limite" with 12 px pencil, 12 px 500, `#2E7D5B`               | same sizes and colours; the text reads "1h"                                                                          | visual (duration style, Q-B) |
| S-12 | Edit link action | opens the editor for a site limit; for a category limit the app opens the options page (the prototype does not show it)        | `rule` opens the editor, `category` opens options                                                                    | done (Q-E: kept as it is)    |

## D. View: no limit

| Id   | Element          | Prototype                                                                                                            | App today (measured)                                                 | Status                                 |
| ---- | ---------------- | -------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | -------------------------------------- |
| S-13 | Counter          | label "Hoje neste site"; value "42 min" 30 px 600 `#1F2937`; hostname and category on the right as in S-05; no badge | "42min"; the badge reads "Monitorado"                                | visual (duration style, S-05 and S-07) |
| S-14 | Three stats      | Visitas `3`, Sessão `12:40`, **Média 7 dias `35 min`**, three equal columns                                          | two columns (148 wide): Visitas and Sessão                           | feature (the 7-day average per site)   |
| S-15 | Set-limit button | full width 328x34, fill `#F5FAF5`, border 1 px `#D5DDD8`, radius 8, padding 9/14, gap 6 13 px 500                    | 304x34, same fill, border and radius; padding 8/16, gap 8, 14 px 500 | visual (13 px, padding 9/14, gap 6)    |

## E. View: not monitored

| Id   | Element        | Prototype                                                                                                 | App today (measured)                                        | Status                    |
| ---- | -------------- | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- | ------------------------- |
| S-16 | Header         | one row: hostname `news.ycombinator.com` 13 px 600, no badge, no category                                 | hostname plus the neutral "Não monitorado" badge            | visual (remove the badge) |
| S-17 | Notice         | "Este site não está sendo contado. Monitore para ver tempo, visitas e definir um limite." 12 px `#586361` | same text and size                                          | done                      |
| S-18 | Monitor button | full width 34 px, primary `#0F5132`, radius 8, padding 9/14, gap 6, 13 px 500                             | 304x34, `#0F5132`, radius 8; padding 8/16, gap 8, 14 px 500 | visual (button metrics)   |

## F. View: editing the limit

| Id   | Element      | Prototype                                                                                                 | App today (measured)                                                                | Status                                     |
| ---- | ------------ | --------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- | ------------------------------------------ |
| S-19 | Title        | "Limite diário deste site" 12 px 500                                                                      | same                                                                                | done                                       |
| S-20 | Quick chips  | 15 min, 30 min, 1 h, 2 h; 71x29, radius 6, padding 7/0, 12 px 500; selected filled `#0F5132`              | 72x29 (selected 70), radius 8, padding 0/12; labels "15min", "30min", "1h", "2h"    | visual (radius 6, size, labels with space) |
| S-21 | Stepper      | 300x34 field, radius 8, padding 8/12, minus icon, "60 min" 14 px 600, plus icon                           | 304x34, border 1 px, radius 8, padding 4/6 around 24x24 buttons, "60 min" 13 px 500 | visual (padding, value 14 px 600)          |
| S-22 | Summary      | "Usado hoje 42:18 · restarão 17:42 com este limite" 11 px                                                 | same                                                                                | done                                       |
| S-23 | Mode row     | left "Limite flexível · 5 min extras" 11 px; right link "Mais opções" with `external-link` icon 12 px 500 | same                                                                                | done                                       |
| S-24 | Actions      | "Cancelar" outline and "Salvar" primary, 146x34 each, 13 px 500, padding 9/14, gap 6                      | 149 and 147 wide, 14 px 500, padding 8/16, gap 8                                    | visual (button metrics)                    |
| S-25 | Remove link  | "Remover limite" with `trash-2` icon, `#AF2220`, 12 px 500                                                | same                                                                                | done                                       |
| S-26 | Hourly chart | hidden while editing, to keep the popup short                                                             | hidden while editing                                                                | done                                       |

## G. View: exhausted, soft and hard

| Id   | Element        | Prototype                                                                                                                                 | App today (measured)                                                       | Status                                    |
| ---- | -------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- | ----------------------------------------- |
| S-27 | Exhausted look | counter `00:00` `#AF2220`; progress full, fill `#D13530`; stats as S-10 (Usado `1 h`); no badge                                           | colours match; Usado reads "1:00:00"; the badge "Limite atingido" is drawn | visual (Usado "1 h", Q-B; no badge, S-07) |
| S-28 | Soft actions   | "Mais 5 min" primary and "Ignorar por hoje" outline, 146x34; note "Limite flexível · escolha como continuar hoje." 11 px; no scope footer | 147 and 149 wide, 14 px 500; note 11 px; no footer                         | visual (button metrics)                   |
| S-29 | Hard footer    | no action buttons; footer "Limite rígido · volta à meia-noite" with the "Editar limite" link                                              | same                                                                       | done                                      |

## H. Tabs and the Today tab

| Id   | Element      | Prototype                                                                                                                   | App today (measured)                                 | Status                           |
| ---- | ------------ | --------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------- |
| S-30 | Tabs         | "Hoje" and "Limites" 12 px, gap 20; active 600 `#1F2937` with a 2 px underline `#0F5132`; inactive 500 `#586361`            | same sizes and gap; the active tab is **weight 500** | visual (active weight 600)       |
| S-31 | Day total    | "3h 12min" 18 px 600 and "hoje" 12 px `#586361`, on the left                                                                | same                                                 | done                             |
| S-32 | Comparison   | right: icon `trending-down` 12 px `#2E7D5B` and "6% vs ontem" 11 px `#586361`                                               | icon 12 px and "6% a menos que ontem" 11 px          | visual (copy "X% vs ontem", Q-C) |
| S-33 | Hourly chart | 24 bars 11 wide, gap 3, max 40; past `#91D6B3`, current `#16724E`, future 2 px `#D5DDD8`, radius 1; axis 0h to 24h at 10 px | same                                                 | done                             |
| S-34 | Top sites    | title "Mais usados" 11 px 500; three rows 12 px, gap 6; times `1h 05min`, `48 min`, `42 min`                                | same sizes and gap; times "1h 5min", "48min"         | visual (duration style, Q-B)     |

## I. Limits tab

| Id   | Element        | Prototype                                                                                                                                                                  | App today (measured)                                                           | Status                                       |
| ---- | -------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | -------------------------------------------- |
| S-35 | Limit rows     | name 13 px 500, "Site atual" badge (`#CDF9E2`) on the current site's limit, "restam 17:42" 12 px on the right, 6 px bar, scope 11 px; a category row reads "restam 40 min" | name 13 px 600; same badge, bar and scope; a category row reads "restam 40:00" | visual (name weight 500, category remaining) |
| S-36 | Near-limit row | remaining `#904C00` 600 and bar `#D67606`                                                                                                                                  | same                                                                           | done                                         |
| S-37 | Gap            | rows spaced 12 px; the active site card stays above the tabs                                                                                                               | same                                                                           | done                                         |

## J. Footer actions

| Id   | Element      | Prototype                                                                        | App today (measured)                              | Status                              |
| ---- | ------------ | -------------------------------------------------------------------------------- | ------------------------------------------------- | ----------------------------------- |
| S-38 | Open panel   | the only footer button: primary 328x34, radius 8, padding 9/14, gap 6, 13 px 500 | one 332x34 button, padding 8/16, gap 8, 14 px 500 | visual (13 px, padding 9/14, gap 6) |
| S-39 | Pause button | **removed on 2026-12-04**: there is no pause in the popup                        | does not exist                                    | done (nothing to build)             |

## K. States that exist in the app, now drawn in the prototype

Drawn on 2026-12-04 from copies of the existing frames (decision Q-E).

| Id   | State                                            | Prototype                                                                                                          | App today (code)                                          | Status                      |
| ---- | ------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- | --------------------------- |
| S-40 | Today tab with no time recorded                  | `YVpvz`: total "0 min", no chart or list, text "Nada registrado hoje ainda. Abra um site monitorado para começar." | `popupEmptyNoData` replaces the top sites; chart is drawn | visual (measure when built) |
| S-41 | Limits tab with no limits                        | `ZVZFx`: "Nenhum limite ainda. Defina um para o site em que você está." 14 px `#586361`                            | `popupLimitsEmpty`                                        | visual (measure when built) |
| S-42 | No active site (a tab the extension cannot read) | `C8IsC`: no site card; tabs and the Today content only                                                             | the card is not drawn (`site === null`)                   | visual (measure when built) |
| S-43 | Load or action failure                           | `H66jH`: danger alert "Não foi possível ler os dados agora. Tente abrir o popup de novo." above the footer         | `popupLoadFailed`, `popupActionFailed` (an `alert` line)  | visual (measure when built) |

## L. Pause (dropped)

On 2026-12-04 you drew a pause flow and then removed it from the prototype. Nothing is built: no pause
in the popup and no rule in AGENTS.md (I had added one and reverted it). Leftovers in the prototype to
delete: the dark frames `zWPUb` and `P50yF`. The Settings card "Desligar monitoramento apenas hoje"
(stage 9) still needs its own decision, because it has no mechanism behind it.

## Decisions

- **Q-A (reversed):** no pause. Removed from the prototype on 2026-12-04; the footer is one "Abrir painel" button.
- **Q-B (approved):** durations follow the prototype ("1 h", "42 min", "1h 05min"), changed once in the shared formatter during this stage.
- **Q-C (approved):** comparison copy "X% vs ontem", the icon carries the direction.
- **Q-D (approved):** the logo (node `B56bSR`) is exported once in this stage and reused in stage 2.
- **Q-E (approved):** keep and draw the app-only states (section K); S-12 stays as the app does it.

## Open questions

None. The decisions of 2026-12-04 are below.

## Corrections

- The `plus` icon I listed on the buttons (S-15, S-18, S-38) does not exist: the button component has it
  switched off (`enabled=false`), and I read it without checking that flag. No button draws an icon.
- Q-G (approved): "Média 7 dias" is the 7 local days before today divided by 7, zero days counted (no data gives "0 min"); "restam" is a clock (`MM:SS`) for site rows and a duration ("40 min") for category rows.
- Q-F (approved): remove the gear and the status badges from the app, keeping a screen-reader-only text where a badge carried the state.
- Q-H (approved): the shared formatter changes other screens and their baselines; I regenerate them, list
  what changed and you approve at the end of the stage.

## Fidelity summary (measured, before the prototype change of 2026-12-04)

The radii of the card (10), badges (6), buttons (8) and bars match. What differs: the chip radius (8
against 6), the container padding and gap (14/16 against 16/14), the button metrics (14 px with padding
8/16 against 13 px with 9/14), the active tab weight (500 against 600), the duration style, the missing
logo, the missing 7-day average and, since the redraw, the card layout (hostname and category beside the
counter), the removed badges, the removed gear and the status on the right. The 1 px border and radius
12 around the prototype frame mock the browser window.

## Not in this stage

- The page header, sidebar and buttons of the options pages are stage 2.
- The Phase 2 popup frames (blocked site, PIN, temporary release) belong to stage 11.
