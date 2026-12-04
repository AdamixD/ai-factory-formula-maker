---
description: "Tasks of 034 copy, take-over and discard"
---

# Tasks: Copy a formula, take over and discard a draft

**Input**: `specs/034-copy-take-over-discard/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/` unless named otherwise.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Confirm `npm run lint`, `npm run typecheck` and `npm test` pass in `web/` on the branch before changes

---

## Phase 2: Foundational

- [X] T002 `src/domain/formula.ts` (data-model.md Formula version.state, Formula version.letter): state `discarded`, refinements (a letter, no approver; at least one version not discarded); `findVersion` callers that choose or compare versions skip discarded ones; unit tests in `src/domain/formula.test.ts`
- [X] T003 [P] `src/domain/approval.ts` (data-model.md History events, Formula version.history): events `taken-over` (`from`), `discarded`, `copied` (`formula`, `version`); labels in `src/features/formulas/labels.ts` and details in `src/features/formulas/History.tsx` (research.md R3, R4), including "(odrzucony)" after a discarded source of `created`
- [X] T004 `src/domain/draft.ts` (data-model.md Rules): `mayTakeOver`, `mayDiscard`, `mayCopy`, `discardsFormula`, `reservedRefusal`; unit tests in `src/domain/draft.test.ts`
- [X] T005 `src/mocks/store.ts` (data-model.md Mock store.reservedNumbers) and `src/mocks/handlers/formulas.ts`: `POST /api/formulas` refuses a reserved number at the field `number` with `reservedRefusal`; summaries, the visible versions and the open-variant reads ignore discarded versions (spec FR-009); tests in `src/mocks/handlers/drafts.test.ts` and `src/features/formulas/NewFormulaPage.test.tsx`
- [X] T006 [P] `src/features/formulas/versions.ts` and `ComparisonPage.tsx`: the default and chosen version and the compared versions skip discarded ones (research.md R6); the version choice in `Composition.tsx` lists none

**Checkpoint**: the state exists and every reader of versions ignores it.

---

## Phase 3: User Story 1 – Take over a colleague's draft variant (Priority: P1) 🎯 MVP

**Goal**: a technologist becomes the author of someone else's draft variant.

**Independent Test**: spec.md US-1 (Kamil Duda takes over KN-07 v3 A).

- [X] T007 [US1] Mock `POST /api/formulas/:number/versions/:version/take-over` `{ state, author }` in `src/mocks/handlers/drafts.ts` (registered in `src/mocks/handlers.ts`; data-model.md Formula version.author, Formula version.editors): author and editors, event `taken-over`; refusals: rights, not a draft, stale state or author, one's own; client `takeOverVersion` in `src/api/formulas.ts`; tests in `src/mocks/handlers/drafts.test.ts`
- [X] T008 [US1] "Przejmij wariant" in `src/features/formulas/useApproval.tsx` and `Approval.tsx`: offered by `mayTakeOver`, a confirmation dialog "Przejąć wariant v3 A?" naming the previous author who stays among the editors, refusal in the dialog, success toast and the page updated; feature tests in `src/features/formulas/Drafts.test.tsx`

**Checkpoint**: the take-over works on its own.

---

## Phase 4: User Story 2 – Discard a draft variant (Priority: P1)

**Goal**: the author discards a draft variant; a trace stays; the last version discards the formula.

**Independent Test**: spec.md US-2 (KN-07 v3 C, then TN-03 v1 A).

- [X] T009 [US2] Mock `POST /api/formulas/:number/versions/:version/discard` `{ state }` in `src/mocks/handlers/drafts.ts` (data-model.md Formula version.state, Formula version.deviations, Formula version.acknowledgements, Mock store.reservedNumbers): composition removed, deviations and acknowledgements emptied, event `discarded`; when `discardsFormula`, the formula and its compositions removed and the number reserved, answer `{ formula: null }`; refusals: rights, not the author, not a draft, stale state; client `discardVersion`; tests in `src/mocks/handlers/drafts.test.ts` (including the next letter after a discard)
- [X] T010 [US2] "Odrzuć wariant" in `src/features/formulas/useApproval.tsx` and `Approval.tsx`: offered by `mayDiscard`, a destructive confirmation "Odrzucić v3 A? Tej operacji nie można cofnąć." with the formula warning when `discardsFormula`; after a variant, the page shows its default version; after a formula, the formula list opens with a toast; feature tests in `src/features/formulas/Drafts.test.tsx`
- [X] T011 [US2] The discarded row in `src/features/formulas/VersionsTable.tsx` (research.md R6): plain name, no tick box, badge "Odrzucony" with "odrzucenie: <who>, <date>", "–" in "Zatwierdzenie"; `VERSION_STATE.discarded` in `labels.ts`; feature tests in `src/features/formulas/Drafts.test.tsx`
- [X] T012 [P] [US2] `src/features/formulas/NewFormulaPage.tsx`: the reserved-number refusal shows at the number field (as an existing number does); test in `src/features/formulas/NewFormulaPage.test.tsx`

**Checkpoint**: discard and the reserved number work.

---

## Phase 5: User Story 3 – Copy a formula under a new number (Priority: P2)

**Goal**: the version shown becomes a new formula v1 A of the copier.

**Independent Test**: spec.md US-3 (KN-07 v3 B → KN-20).

- [X] T013 [US3] Mock `POST /api/formulas/:number/versions/:version/copy` `{ number, name }` in `src/mocks/handlers/drafts.ts`: new formula v1 A with the source's product type, phases and lines (new line ids), author and only editor the copier, event `copied` with the source's name; refusals: rights, discarded source, number in use or reserved (field `number`), invalid fields (`FormulaInputSchema` rules); client `copyVersion`; tests in `src/mocks/handlers/drafts.test.ts`
- [X] T014 [US3] `src/features/formulas/CopyDialog.tsx` and "Kopiuj recepturę" in `VersionsTable.tsx` (research.md R7): offered by `mayCopy`, dialog with the source named, number and name fields (name prefilled "Kopia – <name>"), field messages, the new formula's page opened with a toast; feature tests in `src/features/formulas/Drafts.test.tsx`

**Checkpoint**: all three stories work independently.

---

## Phase 6: Polish & cross-cutting

- [X] T015 `e2e/formula-drafts.spec.ts`: stories 1–3 end to end with `checkState` region captures (take-over dialog, history after a take-over, discard dialogs of a variant and of a formula, the discarded row, the reserved number refusal, the copy dialog, the copied formula's history), light and dark; region baselines rendered locally in the CI Playwright image, two identical runs (research.md R8)
- [X] T016 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in `web/`; push; take the changed page baselines from one CI run of `react.yml` (`npm run e2e:accept`) and review all diffs at once
- [X] T017 Docs: FR-22, FR-23 `implemented`; FR-24 deprecated → FR-35 `implemented` (CR-004) in `docs/requirements/requirements.md` (`af-requirements`); roadmap state stays `in-progress` until the merge; quickstart walked through in the browser preview

---

## Dependencies & execution order

- Phase 2 before every story; T004 before T007–T014.
- US-1 (T007–T008) and US-2 (T009–T012) are independent; US-2's discard of someone else's variant goes through US-1 only in the end-to-end flow.
- US-3 (T013–T014) depends only on Phase 2.
- T015–T017 after the stories.

## Parallel examples

- T003 and T006 beside T002/T004 (different files).
- T012 beside T009–T011.

## Implementation strategy

MVP is US-1 (take-over); then US-2 (discard) and US-3 (copy); one end-to-end file and one baseline wave at the end.
