# Feature Specification: The prototype's deferred review findings before P5

**Feature Branch**: `refactor/104-web-review-findings`

**Created**: 2026-12-12

**Status**: Draft

**Input**: "#104 R4-1, R4-2, R4-3 (P3, standards, deferred from T-08 #102): tidy the prototype's code – use the end-to-end helper `closeToasts` instead of its repeated wait, put requirement lists in order in five comments, and move `decimalOfShare` to the module the limit words share, with `decimalOfThousandths` no longer exported from the approval words. R5-1 and R5-2 move to T-04 (PO proxy, coordinator 2026-12-12, Q2 A), outside this change."

## Clarifications

### Session 2026-12-12 (PO proxy through the coordinator)

- Q: What happens to #104 R5-1 and R5-2 (two end-to-end states that capture the composition table without the total or the warning area)? → A: They move to T-04, which is due before P5 and is where the prototype's UI and end-to-end findings collect, as #13 and #15 did on 2026-12-09. No container run now, because the disk is tight (PO proxy, coordinator 2026-12-12, "Q2 A"). The move is recorded in `docs/roadmap.md` outside this change. Here, R4-1…R4-3 are fixed.

### Technical decisions of this spec

- R4-1: the test "TN-03 without phase B" calls `closeToasts(page)` instead of repeating its wait. The capture and its comment about the composition table stay.
- R4-2: requirement lists in comments are in ascending order of their numbers: `formula.ts`, `formula.test.ts`, `mocks/handlers/formulas.ts`, `features/formulas/Composition.tsx`, `features/formulas/LimitCheck.test.tsx`.
- R4-3: `decimalOfShare` and the formatting it rests on, `decimalOfThousandths`, move from `lib/approval-terms.ts` to `lib/limit-terms.ts`, the module that the dictionary's limit form and the limit check share. `approval-terms.ts` imports `decimalOfThousandths` from there for its percentages. The export then serves two modules, where before it served only its own file. The limit form imports `decimalOfShare` from its new module.

## User Scenarios & Testing *(mandatory)*

The readers are the prototype's maintainers and T-12, which switches the prototype to the backend. Users see no change.

### User Story 1 - The prototype's code says what it does, once (Priority: P1)

A maintainer finds each wait once, requirement lists in order, and each helper in the module of the words it serves.

**Why this priority**: the findings block the P5 gate (`deferred-findings`).

**Independent Test**: lint, typecheck, the unit tests and the end-to-end tests pass; no screenshot baseline changes.

**Acceptance Scenarios**:

1. **Given** the end-to-end test "TN-03 without phase B", **When** it waits for the notices to leave, **Then** it uses the file's helper, and its capture is unchanged.
2. **Given** the five comments, **When** a maintainer reads their requirement lists, **Then** the IDs are in ascending order.
3. **Given** the ingredient limit form, **When** it fills a limit's share, **Then** it uses `decimalOfShare` from the limit words' module and shows the same value as before.

### Edge Cases

- A share with three decimals ("0,800") reads the same in the limit form after the move: the function is moved, not changed.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The end-to-end test MUST wait for the notices through `closeToasts(page)` (#104 R4-1).
- **FR-002**: The requirement lists of the five comments MUST be in ascending order (#104 R4-2).
- **FR-003**: `decimalOfShare` and `decimalOfThousandths` MUST live in `lib/limit-terms.ts`; `lib/approval-terms.ts` MUST NOT export either (#104 R4-3).
- **FR-004**: No screen, text or end-to-end baseline MAY change.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Lint, typecheck, every unit test and every end-to-end test pass, and 0 screenshot baselines change.
- **SC-002**: #104 R4-1…R4-3 have the resolution "fixed", naming this pull request; R5-1 and R5-2 have "moved to T-04".

## Assumptions

- The findings' wording is the scope; nothing else in `web/` changes.

## Sources *(mandatory)*

| Source | Used for |
|---|---|
| #104 (deferred review findings of #102, T-08), R4-1–R4-3, R5-1, R5-2 | the findings |
| specs/102-prototype-contract/review.md rounds 4 and 5 | where they were raised |
| PO proxy (coordinator) 2026-12-12, Q2 A | R5-1 and R5-2 to T-04 |
| core ADR-0054; docs/roadmap.md stage gate P5 | why now |
