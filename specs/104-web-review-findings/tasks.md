# Tasks: The prototype's deferred review findings before P5

**Input**: Design documents from `specs/104-web-review-findings/`
**Prerequisites**: plan.md, spec.md, research.md, quickstart.md

**Tests**: no new tests; the existing unit and end-to-end tests with unchanged baselines are the guard (spec FR-004, SC-001).

**Organization**: one user story; no setup or foundational work (the dependencies are installed by `npm ci` before the checks).

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

Prototype paths under `web/` (plan, Project Structure).

## Phase 1: User Story 1 - The prototype's code says what it does, once (Priority: P1) 🎯 MVP

**Goal**: close #104 R4-1…R4-3 without changing a screen.

**Independent Test**: quickstart.md steps 1–4.

### Implementation for User Story 1

- [x] T001 [P] [US1] Replace the inline wait for the toasts in the test "TN-03 without phase B" with `closeToasts(page)` in `web/e2e/formula-editor.spec.ts` (FR-001, research R1)
- [x] T002 [P] [US1] Put the requirement lists in ascending order in `web/src/domain/formula.ts`, `web/src/domain/formula.test.ts`, `web/src/mocks/handlers/formulas.ts`, `web/src/features/formulas/Composition.tsx` and `web/src/features/formulas/LimitCheck.test.tsx` (FR-002, research R2)
- [x] T003 [P] [US1] Move `decimalOfShare` and `decimalOfThousandths` from `web/src/lib/approval-terms.ts` to `web/src/lib/limit-terms.ts`; `approval-terms.ts` imports `decimalOfThousandths` from there; `web/src/features/ingredients/LimitForm.tsx` imports `decimalOfShare` from its new module (FR-003, research R3)

**Checkpoint**: quickstart.md passes.

## Phase 2: Polish & Cross-Cutting Concerns

- [x] T004 Run quickstart.md steps 1–4 in `web/` (SC-001). Result (2026-12-12): step 1 lint and typecheck pass; step 2 all 55 unit test files pass, with the pre-filled "0,800" asserted in `LimitForm.test.tsx`; step 3 all 200 end-to-end tests pass at `8c88db6` with `--workers=2` against unchanged baselines (the later commits change no end-to-end test, screen or baseline: one import statement and one unit test); step 4 `git grep -n "FR-31, FR-27\|FR-37, FR-27" web/src` finds nothing (AC US1/2)
- [ ] T005 Record the resolutions in #104 after the merge: R4-1…R4-3 fixed, R5-1 and R5-2 moved to T-04 (SC-002)

## Dependencies & Execution Order

### Phase Dependencies

Phase 1, then Phase 2 (T004 after T001–T003; T005 after the merge and the roadmap's T-04 change).

### User Story Dependencies

One story; none.

### Within Each User Story

T001, T002 and T003 touch different files.

### Parallel Opportunities

T001, T002, T003.

## Parallel Example: User Story 1

```text
T001 web/e2e/formula-editor.spec.ts
T002 the five commented files
T003 web/src/lib/*.ts and LimitForm.tsx
```

## Implementation Strategy

### MVP First (User Story 1 Only)

The one story is the whole change; one pull request.

### Incremental Delivery

Not needed.

### Parallel Team Strategy

Not needed.

## Notes

- R5-1 and R5-2 are not fixed here: they move to T-04 (spec Clarifications).

## Stack react: tasks per user story

US1: T001–T003.

## Stack fastapi: tasks per user story

Not affected.
