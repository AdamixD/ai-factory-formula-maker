# Tasks: Invariant vectors with x-invariants in the contract

**Input**: Design documents from `specs/082-invariant-vectors/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: No new test code: the vector files are the tests, run by the managed
`scripts/ci/check_vectors.py` and the stack's runner `api/tests/test_invariants.py`. The checks are
quickstart.md.

**Organization**: setup, then User Story 1 (the vectors and the contract), then User Story 2 (the
codes the client maps), then polish. Done in the first commit: the roadmap (spec FR-009, `a69ee3f`).

## Phase 1: Setup

- [x] T001 Add `tests/vectors/README.md` from core v0.3.4 (`stacks/common/template/tests/vectors/README.md`), unchanged (spec FR-008, research R7)

## Phase 2: User Story 1 – each backend story knows the rules of its operations (P1)

**Goal**: eleven vector files and their `x-invariants` in the canon.
**Independent test**: quickstart.md steps 1–4.

- [x] T002 [P] [US1] Write `tests/vectors/share.json` per data-model.md (R4)
- [x] T003 [P] [US1] Write `tests/vectors/line-share.json` (whole `FormulaLineInput` bodies, R3)
- [x] T004 [P] [US1] Write `tests/vectors/batch-size.json` (R4)
- [x] T005 [P] [US1] Write `tests/vectors/limit-form.json` (whole `LimitForm` bodies, blank condition, R6)
- [x] T006 [P] [US1] Write `tests/vectors/verification-date.json` (`{verificationDate, today}`, R3)
- [x] T007 [P] [US1] Write `tests/vectors/decision-comment.json` (whole `DeviationDecisionInput` bodies, R6)
- [x] T008 [P] [US1] Write `tests/vectors/formula-total.json` (R5)
- [x] T009 [P] [US1] Write `tests/vectors/qs-line.json` (water by INCI name, R6)
- [x] T010 [P] [US1] Write `tests/vectors/phase-letters.json`
- [x] T011 [P] [US1] Write `tests/vectors/raw-material-once-per-phase.json`
- [x] T012 [P] [US1] Write `tests/vectors/formula-number-unique.json` (a discarded formula's number stays taken, R6)
- [x] T013 [US1] Add `x-invariants` to `contracts/openapi.yaml`: the six request invariants on their schemas and property, the five state invariants on their six operations (data-model.md; research R1)
- [x] T014 [US1] Describe the refusals in `contracts/openapi.yaml`: the API description, `ValidationFailed` (422, `errors[].code` is the vector's error code) and `Conflict` (409, the problem's `code` is the vector's error code; research R2)
- [x] T015 [US1] Raise `info.version` to 0.3.2, update `info.summary` and add "Changes from 0.3.1" (spec FR-005; no shape change)
- [x] T016 [US1] Run quickstart.md steps 1–4: `check_vectors.py`, `check_contract.py`, `uv run pytest tests/test_invariants.py tests/test_vector_runner.py -rs` (the eleven files waiting), `uv run python -m scripts.gates all`

## Phase 3: User Story 2 – the same verdict and code everywhere (P2)

**Goal**: the codes are stable and each invalid case breaks one condition.
**Independent test**: quickstart.md step 6.

- [x] T017 [US2] Check every invalid case against data-model.md (one condition, its code) and that the 22 codes of spec FR-001 each appear at least once (a short script over `tests/vectors/*.json`, not committed). Outcome 2026-12-09: a reference implementation of each rule of data-model.md agrees with every case of the eleven files, each invalid case breaks one condition, and the 22 codes appear, none other (review R1-1)

## Phase 4: Polish

- [x] T018 [P] Add `tests/vectors/` to the product tree of `docs/structure.md` (R7)
- [x] T019 Run the remaining checks of `AGENTS.md` ("Checks") and `uv run pytest` in `api/`

## Dependencies

T001–T012 in any order; T013 after T002–T012 (`check_vectors.py` matches names with files);
T014–T015 after T013; T016 after T015; T017 after T002–T012; T018 any time; T019 last.
