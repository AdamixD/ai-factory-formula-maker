---
description: "Tasks of 017 limit check"
---

# Tasks: Live limit check per ingredient with warnings, product type changes and the compliance flag

**Input**: `specs/017-limit-check/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/` unless they start with `docs/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Confirm `npm run lint`, `npm run typecheck` and `npm test` pass in `web/` on the branch before changes

---

## Phase 2: Foundational

- [X] T002 [P] Move the limit terms and `EffectiveLimitText` from `src/features/ingredients/labels.ts` and `LimitText.tsx` to `src/lib/limit-terms.ts` (terms) and `src/lib/limit-text.tsx` (`EffectiveLimitText`, `LimitFormText`) (research.md R6: `KIND` with the full words "prawny" and "wewnętrzny", `MISSING`, `NOT_RESTRICTED`, `WITH_CONDITION`, `PRODUCT_TYPE`, `percentText`); the dictionary imports them and its screens stay as they are
- [X] T003 [P] Product type on the version in `src/domain/formula.ts` (data-model.md FormulaVersion.productType, Formula.productType removed, FormulaSummary.productType of the version in force, otherwise of the open version) with tests in `src/domain/formula.test.ts`
- [X] T004 [P] `src/domain/limit-check.ts` (data-model.md Ingredient check inci, total, limit, exceeded, warning; Compliance issue inci, total, applied, current): `checkLimits`, `exceededByInci`, `complianceIssues` (research.md R1, R4), with unit tests in `src/domain/limit-check.test.ts` (sum over phases and raw materials, q.s. share and overflow, equal is within, internal exceeded, legal exceeded above both, number with a text condition, missing, text only, not restricted only, order of rows; flag when the limit is lower than the applied one, none at the same limit with a deviation, flag when the applied limit was not a number, none when raised back)
- [X] T005 Composition answer in `src/domain/composition.ts` (data-model.md Formula composition.ingredients, Formula composition.appliedLimits)
- [X] T006 Mock data and store: versions with their product type and no stored flag in `src/mocks/data/formulas.ts`; BL-05 v1's earlier Xanthan Gum limit in `src/mocks/data/applied-limits.ts` (marked as invented); `src/mocks/store.ts` seeds the applied limits of approved and superseded versions, answers compositions with `ingredients` and `appliedLimits`, and gives `withFlags(formula)` computing `notCompliant` on read
- [X] T007 Formula mock in `src/mocks/handlers/formulas.ts`: the list and a formula with the computed flag, `PATCH /api/formulas/:number/versions/:version` (data-model.md Product type input; 403, 409, same type unchanged, `changedAt` today), `POST /api/formulas` gives v1 the chosen type; tests in `src/mocks/handlers/formulas.test.ts`
- [X] T008 [P] API client: `changeProductType` in `src/api/formulas.ts`

**Checkpoint**: the mock answers compositions with their limits and computes the flag on every read.

---

## Phase 3: User Story 1 – Limit check of a composition (Priority: P1) 🎯 MVP

**Goal**: everyone who sees a composition sees "Limity składników"; the author of a draft sees it change with every change, and lines over a limit are marked.

**Independent Test**: spec.md US-1 (KN-07 v3: Phenoxyethanol first, "Przekroczony limit wewnętrzny o 0,100 %", 0,8 → "W limicie", 1,2 → legal).

- [X] T009 [US1] `src/features/formulas/LimitTable.tsx`: columns Składnik, Suma % w/w, Limit, Stan; states and hints by version state (spec FR-001…FR-005, research.md R7); empty message without lines
- [X] T010 [US1] Line marks in `src/features/formulas/CompositionTable.tsx` and the table under the total in `src/features/formulas/Composition.tsx`, computed for the chosen version's product type
- [X] T011 [US1] Feature tests in `src/features/formulas/LimitCheck.test.tsx` (KN-07 v3 rows and order, warnings, marks, share to 0,8 and 1,2, a submitted version keeps hints)

---

## Phase 4: User Story 2 – Product type of a version (Priority: P1)

**Goal**: the author of a draft changes its product type and the check follows at once.

**Independent Test**: spec.md US-2 (KN-07 v3 to rinse-off → Phenoxyethanol "W limicie" at 1,000 %).

- [X] T012 [US2] `src/features/formulas/ProductType.tsx`: the version's type under "Wersja" and, for the author of a draft, "Zmień typ produktu" with a `ConfirmDialog` naming both types; the page's formula is replaced by the answer and a toast confirms
- [X] T013 [US2] `src/features/formulas/FormulaPage.tsx`: the header without a type, the version history with each version's type under its number; `src/features/formulas/NewFormulaPage.tsx` and the list keep working with the version's type
- [X] T014 [US2] Feature tests in `src/features/formulas/LimitCheck.test.tsx` and `FormulaPage.test.tsx` (change and cancel, read-only for others and other states, list type of the version in force)

---

## Phase 5: User Story 3 – Compliance flag after a limit change (Priority: P1)

**Goal**: the approved current version that exceeds a lowered limit carries the flag, explained on its page.

**Independent Test**: spec.md US-3 (BL-05's message; Xanthan Gum back to 2,0 → no flag).

- [X] T015 [US3] `src/features/formulas/ComplianceAlert.tsx`: the red message per flagged ingredient with the applied limit (a number with its kind or the dictionary's term) and the current limit, and the note that a fix is a new version; shown in "Skład" for the approved version only; the flagged row says "niezgodny z aktualnym limitem"
- [X] T016 [US3] Feature tests (BL-05 message and row, KR-15 "zatwierdzono z odstępstwem" and no flag, KN-07 v1 superseded without a flag, the list after raising the limit)

---

## Phase 6: User Story 4 – Effect of lowering a limit before saving (Priority: P2)

**Goal**: the confirmation of a lower limit names the approved formulas it will flag.

**Independent Test**: spec.md US-4 (Phenoxyethanol leave-on internal 0,7 → "KN-07 v2 i KR-15 v1").

- [X] T017 [US4] Impact in the catalogue mock `src/mocks/handlers/catalogue.ts` (`POST …/limits/:kind/:productType/impact`, data-model.md Impact of a lower limit) with tests in `src/mocks/handlers/formulas.test.ts` (next to the flag they predict); `limitImpact` in `src/api/ingredients.ts`
- [X] T018 [US4] `src/features/ingredients/LimitForm.tsx`: the confirmation names the formulas ("BL-05 v1 i KN-07 v2"), says when there is none, and says when they could not be read; tests in `src/features/ingredients/LimitForm.test.tsx`

---

## Phase 7: Polish & Cross-Cutting

- [X] T019 End-to-end `e2e/formula-limits.spec.ts` with `checkState` on KN-07 v3's table, the product type confirmation, the rinse-off table, BL-05's message and KR-15's deviation; the lowering confirmation in `e2e/ingredient.spec.ts`; adjust `e2e/formula.spec.ts` and `e2e/formula-editor.spec.ts` to the new header and the table
- [X] T020 [P] `docs/structure.md`: `lib/limit-terms.ts` and `lib/limit-text.tsx` and the limit check
- [X] T021 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run e2e` in `web/` and the quickstart walkthrough; mark the tasks done

---

## Dependencies & Execution Order

- Setup → Foundational (T002–T008) → US1 → US2 → US3 → US4 → Polish.
- Within Foundational: T002, T003 and T004 in parallel; T005 after T004; T006 after T003–T005; T007 after T006; T008 after T003.
- US4 depends only on Foundational and may run in parallel with US1–US3 (different files).

## Parallel Example

```text
T002 limit terms to lib  ‖  T003 product type on the version  ‖  T004 limit check
T017 impact mock (after Foundational)  ‖  T009 limit table
```

## Implementation Strategy

MVP is US-1 (the check on KN-07 v3); the product type (US-2) and the flag (US-3) complete the
story for the walkthrough; the confirmation (US-4) finishes it. Each user story ends with its
end-to-end states checked.
