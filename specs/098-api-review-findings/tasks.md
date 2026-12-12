# Tasks: The backend's deferred review findings before P5

**Input**: `specs/098-api-review-findings/`
**Prerequisites**: plan.md, spec.md

## Phase 1: User Story 1 – the backend's code says what it does (P1)

- [x] T001 [US1] Type the formula, version event and deviation status codes with `TypeAdapter`s in `api/app/formulas/schemas.py` and use them in `api/app/formulas/service.py` (FR-001, #98 R2-4)
- [x] T002 [US1] Replace `repository.numbers` with `numbers_equal_to` and use it in `FormulaService.add_formula` (FR-002, #98 R2-5)
- [x] T003 [US1] Reuse `DecimalString`'s serialiser in `NamedDecimal` and comment its JSON-schema hook in `api/app/common/types.py` (FR-003, #98 R2-6)
- [x] T004 [US1] Assert in `api/tests/test_personas.py` that `viewer` and `service` hold no formula-maker role (FR-004, #87 R2-2)

## Phase 2: Polish

- [x] T005 Run ruff, mypy, lint-imports, pytest, `scripts.db_checks` and `scripts.gates all` in `api/` (SC-001)
- [ ] T006 Record the resolutions in #98 and #87 after the merge (SC-002)
