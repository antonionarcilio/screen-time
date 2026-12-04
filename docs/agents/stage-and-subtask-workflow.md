# Stage and subtask workflow

How a prototype screen becomes code without guessing. A stage is one screen (or one group of screens)
of `prumo.pen`; the order and the frame ids are in `docs/roadmap.md`. The stage issue carries one
label, `etapa:especificacao`, `etapa:implementando` or `etapa:aguardando-aprovacao`; `pnpm roadmap`
prints the status of every stage.

## 1. Screen spec first

Write `docs/screens/<screen>.md` from the prototype before any code, and again whenever the prototype
changed since the last extraction. The spec is a text mirror; the `.pen` stays the source.

- One line per element, each with a stable id (`S-01`...), its text, size, tokens, states (normal, empty,
  exhausted, light and dark), the data it needs and a status. The file's own "How to read this file"
  defines the statuses.
- Read each frame with `Get(id, {resolveVariables: true, resolveInstances: true})`. Skip nodes whose
  `enabled` is `false`: an instance lists them, the canvas does not draw them.
- `done` means measured. Read the computed style of the running app (Playwright against the gallery)
  and compare radius, border, padding, gap, size, weight and colour with the prototype. A status taken
  from reading code is a guess.
- Keep no screenshots of the prototype in the repository; they go stale.
- Every product decision the prototype leaves open becomes a question for the user. The stage starts
  implementing when the spec has no open question.

## 2. Break a stage into subtasks

A subtask is a slice of the spec. Record the list as a comment on the stage issue.

- One subtask is 3 to 6 spec ids that belong together (a card, a dialog, a column group).
- It fits one agent run, one commit and one test.
- It names its spec ids and, for each, the observable result that proves it (text on screen, a value,
  a state). "Looks like the prototype" proves nothing.
- A subtask that needs a feature the app lacks becomes two: the feature first, then the visual. When the
  feature cannot be built now, use fake data only in the gallery and visual seed, and mark the id
  `PENDING(reason)`.
- Order by dependency: data and core, components, the screen, dialogs, dark mode.

## 3. Implement a subtask

- Implement only the spec ids of the subtask, test first (the `tdd` skill). An element missing from the
  spec is reported to the user.
- A value the spec lacks (text, size, colour, behaviour) stops that id: mark it `PENDING` and say what is
  missing.
- Work from the spec file and the code. Re-read the `.pen` only for an id the spec marks "unclear".
- The final report maps each spec id to the file, test or measurement that proves it, and lists the ids
  left unfinished. A claim without evidence counts as unfinished.
- The person reviewing compares the prototype with the rendered screen and approves the stage
  ("Approval of a stage" in `AGENTS.md`).
