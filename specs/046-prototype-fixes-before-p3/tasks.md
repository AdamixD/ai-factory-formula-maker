---

description: "Tasks of T-03 #46: the product owner's fixes of prototype v1 before P3"
---

# Tasks: The product owner's fixes of prototype v1 before P3

**Input**: Design documents from `specs/046-prototype-fixes-before-p3/`

**Prerequisites**: plan.md, spec.md, research.md, quickstart.md

**Tests**: unit tests for the domain changes (red before the change where it fixes a defect), e2e
assertions in the existing stories' tests, changed baselines (research R5).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

None – the feature, its tests and the container exist.

## Phase 2: Foundational

None.

## Phase 3: User Story 1 – The comparison shows that the totals differ (Priority: P1) 🎯 MVP

**Goal**: "inna suma ±x,xxx" in the row "Suma % w/w" (spec FR-001, FR-002; FR-36).

**Independent Test**: quickstart step 1.

- [x] T001 [P] [US1] Unit tests of the different total (both signs, `identical` false) in `web/src/domain/comparison.test.ts`
- [x] T002 [US1] `totals.difference` and `identical` with equal totals in `web/src/domain/comparison.ts`
- [x] T003 [US1] The badge "inna suma" in the footer's column "Różnice", one signed-text helper with "inny udział", in `web/src/features/formulas/ComparisonPage.tsx`
- [x] T004 [US1] Assert "inna suma +0,020" and, swapped, "−0,020" in `web/e2e/formula-variants.spec.ts`

## Phase 4: User Story 2 – The line dialog keeps its content inside the card (Priority: P1)

**Goal**: the error summary wraps (spec FR-003; #15 R7-1, #17 R3-1).

**Independent Test**: quickstart step 2.

- [x] T005 [US2] Measure the overflow on the dev server (research R2: 14.4 px before)
- [x] T006 [US2] Wrap the summary item in `web/src/features/formulas/FieldMessage.tsx`; measure again (0 px)
- [x] T007 [US2] Assert the form within the dialog card (red before T006) and capture the form for "second q.s. refused" in `web/e2e/formula-editor.spec.ts` (research R2)

## Phase 5: User Story 3 – The "W toku" filter finds a version with a pending deviation request (Priority: P2)

**Goal**: a variant's work values are its state and "deviation" (spec FR-004; #27 R3-3).

**Independent Test**: quickstart step 3.

- [x] T008 [P] [US3] Unit tests in `web/src/domain/formula.test.ts`, red before T009: KN-07 with a request on the draft v3 A (AC US3/1); ŻM-04 with a request on its only, submitted variant (AC US3/2)
- [x] T009 [US3] `workStatesOf` and the formula's `states` in `web/src/domain/formula.ts`
- [x] T010 [US3] Filter "Szkic" after the request and capture the list ("list filtered by drafts with a deviation to decide") in `web/e2e/formula-approval.spec.ts` US3

## Phase 6: User Story 4 – The editor's acceptance test is stable (Priority: P2)

**Goal**: US4 waits for every section before the phase menu (spec FR-005, FR-006; #43).

**Independent Test**: quickstart step 4.

- [x] T011 [US4] `sectionsLoaded` before "Akcje: faza B" in `web/e2e/formula-editor.spec.ts`
- [x] T012 [US4] The loading-wait rule in `docs/tech.md`, row "End-to-end"

## Phase 7: Polish and baselines

- [x] T013 Render the changed region baselines in the pinned container, twice (research R5)
- [x] T014 Checks: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`; the changed e2e files on the host
- [x] T015 One CI run of `react.yml` on the branch; take the changed page baselines (`npm run e2e:accept -- <run>`), look at them, commit once
- [ ] T016 A confirming CI run: green with no rerun (SC-004)

## Dependencies

- T001 before T002; T008 before T009 (red first). T013 after T003, T006; T015 after T011 and T013.
- User stories are independent of each other.
