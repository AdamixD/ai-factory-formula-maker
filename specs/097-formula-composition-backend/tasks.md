# Tasks: Formulas, versions and variants with the draft composition, the live total, water q.s. and the limit check, on the backend

**Input**: Design documents from `specs/097-formula-composition-backend/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: requested by the spec (SC-001 to SC-005) and core `af-fastapi`: unit tests of the rules
against the prototype's cases, `db` endpoint tests per user story asserting the vectors' and
problems' codes, the vector runner, the contract gates.

**Organization**: setup and the foundation (contract, vector, rules, schemas, authz), then the user
stories in priority order, then polish. Done in the first commit: the roadmap (`790c202`).

## Phase 1: Setup

- [x] T001 Start the local database and issuer with an own compose project `fm-us12` (quickstart.md)

## Phase 2: Foundation (blocks every story)

- [x] T002 Move `contracts/openapi.yaml` to 0.3.5: remove `x-planned: US-12` from the thirteen operations, `x-invariants: [formula-name]` on `FormulaInput.formulaName`, the 409 codes in the operations' descriptions, the named components `FormulaInForce`, `FormulaInProgress`, `FormulaCopySource`, `RelatedFormulaVersion`, `ExceededLimit`, "Changes from 0.3.4" (research R10, R11, R12)
- [x] T003 [P] Write `tests/vectors/formula-name.json` (Q8, research R11)
- [x] T004 [P] Write the rules without a database in `api/app/compositions/rules.py` (total, q.s. share, water, `qs_refusal`, `twice_in_phase`, next phase letter, limit check and its order) and `api/app/formulas/rules.py` (`number_taken`, next variant number and letter) (research R2, R3, R4, R7, R8)
- [x] T005 [P] Test the rules against the prototype's cases (`web/src/domain/composition.test.ts`, `limit-check.test.ts`, `variant.test.ts`) in `api/tests/test_composition_rules.py`
- [x] T006 Write the canon's schemas in `api/app/formulas/schemas.py` and `api/app/compositions/schemas.py`, with `FormulaName` and `FormulaLineInput`'s `line-share` refusals (research R10, R11)
- [x] T007 Add the rule `change-draft` to `api/app/authz.py` with its tests in `api/tests/test_authz.py` (Q1, research R5)
- [x] T008 Add the six registry entries to `api/app/invariants.py` (research R11)
- [x] T009 Add a catalogue with limits and helpers for the formula tests in `api/tests/formula_support.py` (versions in other states through `api/tests/api_support.py`'s seeds and SQL)

## Phase 3: User Story 1 – create a formula and compose its draft (P1)

**Goal**: a technologist creates a formula and composes its draft with the live total and q.s. **Independent test**: `api/tests/test_formulas_api.py`, `api/tests/test_compositions_api.py`.

- [x] T010 [US1] Write the formulas repository and service for `createFormula` (v1 A, phases A–C, editor, `created`, `formula-number-taken`) in `api/app/formulas/repository.py`, `service.py` (research R6, R8)
- [x] T011 [US1] Write the compositions repository and service: the composition read, `addPhase`, `updatePhase`, `deletePhase`, `addFormulaLine`, `updateFormulaLine`, `deleteFormulaLine`, `moveFormulaLine`, with the row lock, the author rule and the refusals of research R12, in `api/app/compositions/repository.py`, `service.py` (research R4 to R7)
- [x] T012 [US1] Write the routers `api/app/formulas/router.py`, `api/app/compositions/router.py` and include them in `api/app/routes.py`
- [x] T013 [US1] Test creation, phases, lines, order, q.s. and their refusals (spec US1 scenarios 1–11) in `api/tests/test_formulas_api.py` and `api/tests/test_compositions_api.py`

## Phase 4: User Story 2 – the live limit check and the product type (P1)

**Goal**: the composition shows each ingredient's check; the author changes the product type. **Independent test**: `api/tests/test_compositions_api.py`.

- [x] T014 [US2] Add the limit check to the composition read and `updateFormulaVersion` (same type records nothing) (research R3, Q10)
- [x] T015 [US2] Test the check, its order, warnings, the applied limits of an approved version and the product type change (spec US2 scenarios 1–5)

## Phase 5: User Story 3 – parallel variants (P1)

**Goal**: start a variant from the version in force or an open variant. **Independent test**: `api/tests/test_formulas_api.py`.

- [x] T016 [US3] Add `startVariant` to the formulas service (source rules, next number and letter, the copy, `created` with the source) (Q7, research R8)
- [x] T017 [US3] Test variants (spec US3 scenarios 1–5)

## Phase 6: User Story 4 – the formula list and a formula's versions (P1)

**Goal**: list and read formulas with every field computed; marketing sees only approved work. **Independent test**: `api/tests/test_formulas_api.py`.

- [x] T018 [US4] Add `listFormulas` and `getFormula` (summaries, versions with editors, deviations, acknowledgements, history, compliance flag, the marketing view) (Q9, research R9)
- [x] T019 [US4] Test the list and the reads for a reader and for marketing, including that marketing gets no work detail in any field (spec US4 scenarios 1–5, Q9 note)

## Phase 7: User Story 5 – only the author changes a draft (P2)

**Goal**: 403 for others, 409 for non-drafts. **Independent test**: `api/tests/test_compositions_api.py`.

- [x] T020 [US5] Test every change by another technologist (403), on a non-draft (409) and without `Formula.Author` (403) (spec US5 scenarios 1–3)

## Phase 8: Polish

- [ ] T021 Run the gates (`uv run python -m scripts.gates all`, gate 3 several times), `db_checks`, ruff, format, mypy, lint-imports and the repository's checks; fix what fails
- [x] T022 [P] Update `docs/structure.md` (the `compositions` slice, the authz rule) and tick this file
- [ ] T023 Review with `af-code-review` into `specs/097-formula-composition-backend/review.md`; prepare the pull request with `af-pr`

## Dependencies

T002–T009 before every story; T010–T012 before T013–T020; T014 extends T011; T016 and T018 extend T010. The polish phase last.
