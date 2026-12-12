# Tasks: The backend's deferred review findings before P5

**Input**: Design documents from `specs/098-api-review-findings/`
**Prerequisites**: plan.md, spec.md, research.md, quickstart.md

**Tests**: the spec asks for one test change, the persona assertion (FR-004); the existing endpoint tests cover the refactors (spec, Independent Test).

**Organization**: one user story (US1); no setup or foundational work, because the change sits in existing modules.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

Backend paths under `api/` (plan, Project Structure).

## Phase 1: User Story 1 - The backend's code says what it does (Priority: P1) 🎯 MVP

**Goal**: close #98 R2-4–R2-6 and #87 R2-2 without changing behaviour, the contract or the data model.

**Independent Test**: quickstart.md steps 1–5.

### Tests for User Story 1

- [x] T001 [P] [US1] Assert in `api/tests/test_personas.py` that `viewer` and `service` hold no formula-maker role (FR-004, #87 R2-2)

### Implementation for User Story 1

- [x] T002 [US1] Add `FormulaStatus`, `DeviationStatus` and the `TypeAdapter`s `FORMULA_STATUS`, `DEVIATION_STATUS`, `EVENT_TYPE` to `api/app/formulas/schemas.py`, listed in `__all__` (FR-001, research R1)
- [x] T003 [US1] Replace the three `cast(Any, …)` in `api/app/formulas/service.py` with the adapters' `validate_python` (FR-001, #98 R2-4; depends on T002)
- [x] T004 [US1] Replace `numbers` with `numbers_equal_to` in `api/app/formulas/repository.py` and use it in `FormulaService.add_formula` in `api/app/formulas/service.py` (FR-002, #98 R2-5, research R2)
- [x] T005 [P] [US1] Take `NamedDecimal`'s serialiser from `DecimalString` (`parent["serialization"]`) and comment its JSON-schema hook in `api/app/common/types.py` (FR-003, #98 R2-6, research R3)

**Checkpoint**: User Story 1 passes quickstart.md.

## Phase 2: Polish & Cross-Cutting Concerns

- [x] T006 Run quickstart.md steps 1–5 in `api/` (SC-001, FR-005)
- [ ] T007 Record the resolutions in #98 and #87 after the merge (SC-002)

## Dependencies & Execution Order

### Phase Dependencies

Phase 1, then Phase 2 (T006 after T001–T005; T007 after the merge).

### User Story Dependencies

One story; none.

### Within Each User Story

T002 before T003; T004 shares `service.py` with T003, so it follows it.

### Parallel Opportunities

T001 and T005 touch files no other task touches.

## Parallel Example: User Story 1

```text
T001 api/tests/test_personas.py
T005 api/app/common/types.py
```

## Implementation Strategy

### MVP First (User Story 1 Only)

The one story is the whole change; it ships in one pull request.

### Incremental Delivery

Not needed.

### Parallel Team Strategy

Not needed.

## Notes

- #98 R2-1–R2-3 were fixed by PR #110; #87 R2-1 (a refining ADR) and R2-3 (a merged spec's task order) are resolved outside this change.

## Stack react: tasks per user story

Not affected (plan, Stack react).

## Stack fastapi: tasks per user story

US1: T001–T005 in `api/app/formulas/`, `api/app/common/types.py` and `api/tests/`; no router, model or migration changes.
