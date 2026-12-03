---
description: "Tasks of 014 formula editor"
---

# Tasks: Formula editor – create a formula, phases, lines, live total and water q.s.

**Input**: `specs/014-formula-editor/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Install dependencies from the lockfile (`npm ci` in `web/`) and confirm `npm run lint`, `npm run typecheck` and `npm test` pass on the branch before changes

---

## Phase 2: Foundational

- [X] T002 [P] Composition schemas in `src/domain/composition.ts` (data-model.md Composition.number, Composition.version, Composition.phases, Phase.letter, Phase.description, Phase.lines, Line.id, Line.rawMaterial, Line.share, Line.qs, LineInput.phase, LineInput.rawMaterialCode, LineInput.share, LineInput.qs, PhaseInput.description, Total.total, Total.qs, Total.status, Total.difference) with `toThousandths`, `fromThousandths`, `totalOf`, `nextLetter`, `isWater`, `inactiveLines` (research.md R1, R2, R5) and unit tests in `src/domain/composition.test.ts` (99.990 and 100.010 within, 99.989 missing, 100.011 excess, 72.23 + … = 99.980 exactly, q.s. share and overflow, q.s. at 0, no lines, first free letter after removing B, share > 0 and ≤ 100 with at most 3 decimals, share null exactly when q.s.)
- [X] T003 [P] Formula input in `src/domain/formula.ts` (data-model.md FormulaInput.number, FormulaInput.name, FormulaInput.productType; number trimmed and in capitals before the format check) with tests in `src/domain/formula.test.ts`; right `formulas.edit` for technologist and senior technologist in `src/domain/user.ts` with its test (research.md R9)
- [X] T004 Sample compositions in `src/mocks/data/compositions.ts` (research.md R8; the header says KN-07 v1 and v2 are reconstructed and v3 is SRC-06@v1 rows 3–16), parsed with the domain schemas; remove `src/mocks/data/usage.ts`; update the note of `src/mocks/data/formulas.ts`
- [X] T005 Mock store `src/mocks/store.ts` (formulas, compositions with line ids, raw materials, ingredients, highest code and line number; `resetStore()`), and move `src/mocks/handlers/catalogue.ts` onto it with usage derived from the lines (research.md R4); `src/test/setup.ts` resets the store with `resetStore()` (the per-handler reset functions are gone); `src/mocks/handlers/catalogue.test.ts` still passes unchanged in its expectations of "Używany w recepturach"
- [X] T006 Formula mock in `src/mocks/handlers/formulas.ts`: `POST /api/formulas`, `GET …/versions/:version/composition` (403 for marketing), `POST/PATCH/DELETE …/phases`, `POST/PUT/DELETE …/lines`, `POST …/lines/:id/move`, each answering the whole composition, with the rules of data-model.md › Rules the mock enforces and `changedAt` today; scenario `composition` in `src/mocks/scenario.ts` use and `e2e/scenario.ts`; unit tests in `src/mocks/handlers/formulas.test.ts` (rights, author, state, duplicate number, BR-24, q.s. rules, inactive, last phase, five phases, moves at the ends, changedAt)
- [X] T007 [P] API client in `src/api/formulas.ts`: `createFormula`, `getComposition`, `addPhase`, `describePhase`, `removePhase`, `addLine`, `changeLine`, `removeLine`, `moveLine`, parsing every answer with the domain schemas

**Checkpoint**: the mock answers every change of a composition; the catalogue still shows where raw materials are used.

---

## Phase 3: User Story 1 – Build a composition with a live total (Priority: P1) 🎯 MVP

**Goal**: the author of a draft sees the composition by phase, adds, changes, moves and removes lines, and sees the total after every change.

**Independent Test**: spec.md US-1 (KN-07 v3 as the sheet, "Brakuje 0,020 %", water to 72,25 → "W tolerancji").

- [X] T008 [P] [US1] Version choice kept in the address (`?version=`) in `src/features/formulas/search.ts` and the route `/formulas/$number` in `src/app/routes.tsx` with `routeSearch`
- [X] T009 [US1] `src/features/formulas/useComposition.ts`: loads the composition of the chosen version, applies every change through `src/api/formulas.ts`, keeps the last answer, reports a failed change by toast and leaves the composition as it was
- [X] T010 [US1] `src/features/formulas/CompositionTable.tsx` (one `TableBody` per phase with its header row; line rows with code and trade name, the function as a muted second line, INCI, share with 3 decimals right-aligned; row `DropdownMenu` "Zmień", "Przesuń w górę", "Przesuń w dół", "Usuń" for the author, moves not offered at the ends) and `src/features/formulas/Total.tsx` (total with 3 decimals and `StatusBadge` "W tolerancji", "Brakuje …", "Nadmiar …")
- [X] T011 [US1] `src/features/formulas/RawMaterialPicker.tsx` (search `InputGroup` over a `RadioGroup` of active raw materials in a `ScrollArea`, matching code, trade name or INCI ignoring case) and `src/features/formulas/LineDialog.tsx` (phase `Select`, raw material, share accepting a comma or a dot; every error at its field from the domain schema and from a 409 of the mock, and in a "Wystąpił problem" summary that takes the focus; "Odrzucić wpisane zmiany?" before typed changes are dropped, no close on an outside click, the same question before a link or the browser's Back leaves the page and the browser's question before the tab is closed; the raw material list loading with skeletons and, when it fails, "Lista surowców jest niedostępna." with a retry; add and change modes)
- [X] T012 [US1] `src/features/formulas/Composition.tsx`: the "Skład" section with the version `Select`, the table, the total, "Dodaj surowiec" per phase, removal with a toast; `src/features/formulas/FormulaPage.tsx` puts it before "Wersje" (default version: the open one, otherwise the one in force)
- [X] T013 [US1] Feature tests in `src/features/formulas/Composition.test.tsx` (KN-07 v3 lines and total, change a share, add with errors, duplicate in a phase refused, move, remove)
- [X] T014 [US1] End-to-end `e2e/formula-editor.spec.ts` story 1 with `checkState` on: KN-07 v3 composition, line dialog with errors, duplicate refused, total within tolerance, after a removal

**Checkpoint**: US-1 works on its own (MVP).

---

## Phase 4: User Story 2 – Water q.s. (Priority: P1)

**Goal**: one water line as q.s. closes the total by itself; an overflow is an error.

**Independent Test**: spec.md US-2.

- [X] T015 [US2] q.s. in `src/features/formulas/LineDialog.tsx` (a `Checkbox` only for water; ticking hides the share; unticking fills the computed share; a second q.s. refused at the field) and in `CompositionTable.tsx`/`Total.tsx` (the computed share with a "q.s." badge, "–" and the red error "Pozostałe składniki przekraczają 100 % o …" on overflow)
- [X] T016 [US2] Feature tests for q.s. in `src/features/formulas/Composition.test.tsx` (mark, follow a change, overflow, second q.s. refused, unmark)
- [X] T017 [US2] End-to-end story 2 in `e2e/formula-editor.spec.ts` with `checkState` on: q.s. marked, overflow error, second q.s. refused

---

## Phase 5: User Story 3 – Create a formula (Priority: P1)

**Goal**: technologists create a formula and land on its draft v1 with phases A, B, C.

**Independent Test**: spec.md US-3.

- [X] T018 [US3] `src/features/formulas/NewFormulaPage.tsx` (`FormPage` with number and hint "Np. KN-08", name, product type `FormRadioGroup`; the domain's `FormulaInputSchema`; 409 at the number; on success navigate to the formula and a toast) and the route `/formulas/new` with `RequireRight right="formulas.edit"` in `src/app/routes.tsx` (before `$number`)
- [X] T019 [US3] "Nowa receptura" as the primary action of `src/features/formulas/FormulasPage.tsx` and in its empty state, for `formulas.edit` only (#9 R4-2)
- [X] T020 [US3] Feature tests in `src/features/formulas/NewFormulaPage.test.tsx` (the list's action per role and on the empty list, errors, duplicate, success opens the formula, no access)
- [X] T021 [US3] End-to-end `e2e/formula-new.spec.ts` with `checkState` on: empty form errors, duplicate number, the new formula's page, the empty list with the action, no access for other roles

---

## Phase 6: User Story 4 – Phases A–E (Priority: P2)

**Goal**: the author describes, adds and removes phases.

**Independent Test**: spec.md US-4.

- [X] T022 [US4] `src/features/formulas/PhaseDialog.tsx` (description `Input`, 0–60 characters; the error summary that takes the focus and the discard question as in the line dialog) and the phase menu "Zmień opis", "Usuń fazę" (not offered for the last phase; a phase with lines refused with the reason) and "Dodaj fazę" (not offered with five phases; opens the description dialog for the new phase) in `Composition.tsx`/`CompositionTable.tsx`; a phase without a description shows "bez opisu"
- [X] T023 [US4] Feature tests for phases in `src/features/formulas/Composition.test.tsx` and end-to-end story 4 in `e2e/formula-editor.spec.ts` with `checkState` on: TN-03 after removing B, phase D added with its dialog, refusal for a phase with lines

---

## Phase 7: User Story 5 – Read-only composition and inactive raw materials (Priority: P2)

**Goal**: everyone else reads compositions; inactive raw materials are marked and warned about.

**Independent Test**: spec.md US-5.

- [X] T024 [US5] Read-only rendering for non-authors and non-draft versions, no section for marketing, the "Nieaktywny" badge on lines and the `Alert` naming inactive raw materials on a draft in `Composition.tsx`/`CompositionTable.tsx`
- [X] T025 [US5] Feature tests per role in `src/features/formulas/Composition.test.tsx` (author, senior technologist on another's draft, regulatory, marketing; approved version read-only; inactive warning)
- [X] T026 [US5] End-to-end story 5 in `e2e/formula-editor.spec.ts` with `checkState` on: read-only composition (regulatory), another version chosen, inactive warning and its removal, composition loading and error

---

## Phase 8: Polish & Cross-Cutting Concerns

- [X] T027 [P] `docs/structure.md`: the store, the composition files and the new route
- [X] T028 [P] Core gaps (grouped table, dialog form, combobox) in the notes folder `core-observations.md` (outside the repository)
- [X] T029 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` in `web/` and the quickstart walkthrough; mark the tasks done

---

## Dependencies & Execution Order

- Setup → Foundational (T002–T007) → US1 → US2 (extends the dialog and the total) → US3 (independent of US1/US2 after Foundational) → US4 → US5 → Polish.
- US3 may run in parallel with US1 (different files) once T003, T006 and T007 are done.
- Within Foundational: T002 and T003 in parallel; T004 → T005 → T006; T007 after T002.

## Parallel Example

```text
T002 composition schemas  ‖  T003 formula input and right
T018 new formula page     ‖  T010 composition table (after Foundational)
```

## Implementation Strategy

MVP is US-1 (a composition with its total on KN-07); then q.s. (US-2) and creation (US-3) make
the story complete for the walkthrough; phases (US-4) and read-only and inactive (US-5) finish
it. Each user story ends with its end-to-end states checked.
