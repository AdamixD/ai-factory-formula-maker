# Tasks: Submit, withdraw, approve and return a version with deviations; take over, discard and copy, on the backend

**Input**: Design documents from `specs/109-approval-lifecycle-backend/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: requested by the spec (SC-001 to SC-006) and core `af-fastapi`:
- unit tests of the approval rules and the authz rules;
- `db` endpoint tests per user story asserting the vectors' and problems' codes;
- the vector runner;
- the contract gates.

**Organization**: setup and the foundation (contract, vector, rules, schemas, authz, registry,
lapse), then the user stories in priority order, then polish. Already done in the first commit:
the roadmap (`34086b4`). Done with the spec: the domain model's BR-07 (`4b820fa`). Found during implementation: the prototype's registry needs the new vector's entry (plan, Stack react), done with T003.

## Phase 1: Setup

- [x] T001 Start the local database and issuer with a compose project of its own, `fm-us13` (quickstart.md)

## Phase 2: Foundation (blocks every story)

- [x] T002 Move `contracts/openapi.yaml` to 0.4.0:
  - remove `x-planned: US-13` from the nine operations;
  - add `x-preconditions` to the nine operations (research R2, R5) and to every built operation that answers a 409 over stored state (research R11; #98 R2-1);
  - add `x-invariants: [approval-text]` on `CommentInput.commentDesc` and `DeviationInput.justificationDesc` (research R12);
  - name the 409 codes in each operation's description;
  - add a "Changes from 0.3.5" section.
- [x] T003 [P] Write `tests/vectors/approval-text.json` (research R12)
- [x] T004 [P] Make `VersionStatus` in `api/app/formulas/schemas.py` the one set of status values and use it in `api/app/formulas/service.py` and `api/app/compositions/service.py` (research R14; #98 R2-3)
- [x] T005 [P] Write the approval rules without a database in `api/app/approvals/rules.py` (research R5, R7, R8):
  - the approval's blocks over the checks and the accepted deviations;
  - the warnings and the unknown acknowledgements;
  - the deviation request's refusal;
  - the deviations a change lapses;
  - the formula total's code.
- [x] T006 [P] Test the rules in `api/tests/test_approval_rules.py` with the prototype's cases (`web/src/domain/approval.test.ts`)
- [x] T007 Write the schemas in `api/app/approvals/schemas.py`: `ApprovalText`, `CommentInput`, `ApprovalInput`, `DeviationInput`, `DeviationDecisionInput` with the `decision-comment` refusal at `decisionCommentDesc` (research R12, R13)
- [x] T008 Add the rules `author-step` and `four-eyes` with `VersionEditors` to `api/app/authz.py`, and their tests to `api/tests/test_authz.py` (research R3, R4)
- [x] T009 Add the registry entries `formula-total`, `decision-comment` and `approval-text` to `api/app/invariants.py` (research R13)
- [x] T010 Write `api/app/approvals/repository.py` (research R6, R7, R9):
  - the locks of a formula and its versions;
  - deviations by uid;
  - editors' subjects;
  - `lapse`;
  - deleting a composition and deviations;
  - writing applied limits, acknowledgements, events and the reserved number.
- [x] T011 Lapse accepted deviations in `CompositionService.finish` (`api/app/compositions/service.py`) and on a product type change in `FormulaService.update_version` (`api/app/formulas/service.py`) (research R7; Q2)
- [x] T012 Give `number_taken` in `api/app/formulas/service.py` the reserved number's detail (research R10; Q3)
- [x] T013 Add helpers for the tests of this story to `api/tests/approval_support.py`: users of each role, a composed draft with an internal excess, a warning and water q.s., and steps through the API

## Phase 3: User Story 1 – submit and withdraw (P1)

**Goal**: the author submits a draft within ±0.01 % and may withdraw it. **Independent test**: `api/tests/test_approvals_api.py`.

- [x] T014 [US1] Write `submit` and `withdraw` in `api/app/approvals/service.py` (research R2) and their routes in `api/app/approvals/router.py`, included in `api/app/routes.py`
- [x] T015 [US1] Test spec US1 scenarios 1–4 in `api/tests/test_approvals_api.py`

## Phase 4: User Story 2 – approve or return (P1)

**Goal**: a reviewer who did not edit the version approves it (with warnings acknowledged, under the limits) or returns it. **Independent test**: `api/tests/test_approvals_api.py`.

- [x] T016 [US2] Write `approve` (research R5, R6) and `return_version` in `api/app/approvals/service.py`, and their routes
- [x] T017 [US2] Test spec US2 scenarios 1–9, the concurrent approval of two variants (T6) and the marketing view of the new history (spec Edge Cases) in `api/tests/test_approvals_api.py`

## Phase 5: User Story 3 – deviations (P1)

**Goal**: the author requests a deviation from an internal limit; a decider who did not edit the version decides it; an accepted deviation lapses. **Independent test**: `api/tests/test_deviations_api.py`.

- [x] T018 [US3] Write `request_deviation` and `decide_deviation` in `api/app/approvals/service.py` (research R8), and their routes
- [x] T019 [US3] Test spec US3 scenarios 1–8 in `api/tests/test_deviations_api.py`, including the lapse after a rise of the total and after a product type change (T011)

## Phase 6: User Story 4 – take over and discard (P2)

**Goal**: another technologist takes a draft over; its author discards it, and the formula with its last version. **Independent test**: `api/tests/test_drafts_api.py`.

- [x] T020 [US4] Write `take_over` and `discard` in `api/app/approvals/service.py` (research R9), and their routes
- [x] T021 [US4] Test spec US4 scenarios 1–6 in `api/tests/test_drafts_api.py`
- [x] T022 [P] [US4] Test a variant from a not-selected and from a discarded source (spec US4 scenario 7; #98 R2-2) in `api/tests/test_formulas_api.py`

## Phase 7: User Story 5 – copy (P2)

**Goal**: a technologist copies any version that keeps its composition into a new formula. **Independent test**: `api/tests/test_drafts_api.py`.

- [x] T023 [US5] Write `copy` in `api/app/approvals/service.py` (research R9, R10), and its route
- [x] T024 [US5] Test spec US5 scenarios 1–5 and the reserved number's detail on `createFormula` in `api/tests/test_drafts_api.py`

## Phase 8: Polish

- [x] T025 Update `docs/structure.md` with the `approvals` slice and the authz rules (plan, Constitution II)
- [x] T026 Run every check of the plan and AGENTS.md:
  - in `api/`: `ruff check`, `ruff format --check`, `mypy`, `lint-imports`, `pytest` with `db`, `db_checks`, `gates all`;
  - in the repository: the `check_*` scripts.
- [x] T027 Run the quickstart and record the result here. Result 2026-12-11:
  - `pytest -m "db or not db"`: 889 passed, 9 skipped;
  - `gates all`: ok; gate 1 leaves out only US-14's two planned operations;
  - `db_checks`: ok;
  - web: typecheck, lint and 701 unit tests pass;
  - the repository's `check_*` scripts pass.

## Dependencies

- T002–T013 before every story. T005, T006, T003 and T004 run in parallel. T007 before T009. T010 before T011.
- US1 (T014) before US2 (T016): approval needs a submitted version.
- US3 needs US1 (a request on a submitted version) and adds to US2's approval test (an accepted deviation).
- US4 and US5 need only the foundation. US4's T022 needs US2 (a not-selected variant).
- Polish last.

## Parallel examples

- Foundation: T003, T004 and T005 with T006 at once; then T007 and T008 at once.
- After US1: US3 (T018) and US4 (T020) touch different service methods of one file, so they run one after the other. Their tests (T019, T021) run in parallel.

## Implementation strategy

MVP: the foundation, then US1 and US2 (submit and approve). Then US3, US4 and US5. One pull request carries everything (Q1).
