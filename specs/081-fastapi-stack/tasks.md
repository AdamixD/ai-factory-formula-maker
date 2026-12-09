# Tasks: The fastapi stack with the identity provider manifest and planned operations

**Input**: Design documents from `specs/081-fastapi-stack/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: No new test tasks: the stack brings its own tests (`api/tests/`, managed and template),
among them `tests/test_audit.py` and `tests/test_idp_manifest.py`, which check this task's product
files. The checks are quickstart.md.

**Organization**: setup (the add), then one phase per user story of spec.md; the stories touch
different files after the setup.

## Phase 1: Setup (the stack from core)

- [x] T001 Run `factory_stack.py add fastapi` from the core worktree at v0.3.4 against this repository (research R1) and commit its output unchanged
- [x] T002 Run `uv sync --locked` and `uv run ruff check --ignore-noqa .`, `ruff format --check`, `mypy`, `lint-imports`, `scripts.check_licenses` in `api/` to confirm the untouched stack is green

## Phase 2: User Story 2 – every change has an author (P1)

**Goal**: the user account fits the stack's audit trail; the baseline seeds "System".
**Independent test**: quickstart.md expected 1.

- [x] T003 [US2] Change `user_account` in `docs/data-model.md` per data-model.md (subject_id, nullable user_name and last_sign_in_ts, the System user in the table definition)
- [x] T004 [US2] Regenerate with `python3 scripts/data_model_ddl.py`, `scripts/data_model_package.py`, `scripts/data_model_diagram.py`; pass the three `--check`; open both diagrams by eye (GR-DATA-020)
- [x] T005 [P] [US2] Update the `user account` row of `docs/GLOSSARY.md` (the subject, the System user)
- [x] T006 [US2] Set `USER_TABLE = "user_account"` in `api/app/core/db.py`
- [x] T007 [US2] Dry-run `uv run python -m scripts.baseline_migration` (it must not refuse), apply its schema and seed to a scratch database to see one "System" row, and delete the written file (research R7)
- [x] T008 [US2] Run `uv run pytest` and `uv run python -m scripts.db_checks` with the compose database

## Phase 3: User Story 3 – IT configures the identity provider from one file (P2)

**Goal**: `contracts/idp.yaml` and the local personas.
**Independent test**: quickstart.md expected 2; `tests/test_idp_manifest.py` passes.

- [x] T009 [P] [US3] Write `contracts/idp.yaml` (research R3)
- [x] T010 [P] [US3] Rewrite the personas of `api/idp/local.json` for both issuers (research R4)
- [x] T011 [US3] Run `OIDC_SMOKE=1 uv run pytest tests/test_oidc_smoke.py` and `uv run python -m scripts.dev_token regulatory` against the compose issuer

## Phase 4: User Story 1 – the backend team starts from a checked service (P1)

**Goal**: every operation owned by its story; all checks green.
**Independent test**: quickstart.md expected 3; CI green.

- [x] T012 [US1] Add `x-planned` to the 41 operations (research R5), set `info.version` 0.3.1 and a "Changes from 0.3.0" row in `info.description` of `contracts/openapi.yaml`
- [x] T013 [US1] Run `uv run python -m scripts.gates all`, `python3 scripts/ci/check_contract.py --base origin/develop`, the image build and `scripts.image_smoke`

## Phase 5: Review round 1 fixes

- [x] T016 Add `api/tests/test_product_baseline.py` and `api/tests/test_personas.py` (R1-5, R1-9)
- [x] T017 Make the GLOSSARY's `user account`, the table definition and the domain model's `user` agree; state how an account the API shows always has a name (R1-3, R1-4, R1-7)
- [x] T018 Reword the roadmap rows of T-11, US-10, US-12 and US-13 (R1-2, R1-8); fix `docs/tech.md` and the local development runbook (R1-10, R1-11); amend AC US1/2, quickstart.md and plan.md (R1-1, R1-6, R1-12)

## Phase 6: Polish

- [x] T014 Read the stack sections appended to `docs/tech.md` and `docs/structure.md` and the new `docs/runbooks/local-development.md`; make the product's own text around them agree (`docs/tech.md` stacks line, "no backend" statements)
- [x] T015 Run the repository checks of AGENTS.md ("Checks") and quickstart.md end to end

## Dependencies

T001 → T002 → (T003 → T004 → T005, T006 → T007 → T008) and (T009, T010 → T011) → T012 → T013 → T014 → T015.
