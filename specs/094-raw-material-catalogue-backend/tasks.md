# Tasks: Raw material catalogue with inactive raw materials and the initial load, on the backend

**Input**: Design documents from `specs/094-raw-material-catalogue-backend/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: requested by the spec (SC-001 to SC-005) and core `af-fastapi`: `db` endpoint tests per
user story asserting the vectors' and problems' codes, a test of the initial load, the vector
runner.

**Organization**: setup and the foundation (contract, models' wording, vector, migration), then the
user stories in priority order, then polish. Done in the first commit: the roadmap (`6ff2007`).

## Phase 1: Setup

- [x] T001 Start the local database and issuer with an own compose project (quickstart.md)

## Phase 2: Foundation (blocks every story)

- [x] T002 Correct the four `changed_by_user_account_key` definitions in `docs/data-model.md` and regenerate `docs/generated/schema.sql` and `docs/generated/data-model/` with `af-derive-model` (Q10, research R7)
- [x] T003 [P] Correct the four relationship notes in `docs/domain-model.md` (Q10)
- [x] T004 Move `contracts/openapi.yaml` to 0.3.4: markers, 409 on `createRawMaterial`, the 409 codes in the descriptions, `x-invariants: [raw-material-text]` on the three texts of `RawMaterialInput`, "System for the initial load", the named components `RawMaterialComposition` and `RawMaterialUsage`, the description of `setRawMaterialStatus`, "Changes from 0.3.3" (research R7)
- [x] T005 [P] Write `tests/vectors/raw-material-text.json` (Q4, research R6)
- [x] T006 Write `api/migrations/versions/0003_initial_load.py`: the load of research R2 signed by System, the sequence `raw_material_code_seq` from 17, the four column comments; downgrade (research R1, R3)
- [x] T007 Restart the code sequence in the tests' reset and add helpers for formulas and lines in `api/tests/api_support.py`

## Phase 3: User Story 1 – the initial load (P1)

**Goal**: a new database holds the catalogue and limits of FR-03. **Independent test**: `api/tests/test_initial_load.py`.

- [x] T008 [US1] Test the load on a freshly migrated database against research R2 (counts, values, sources, dates, System as signer, one `saved` change per limit, no S-017/Panthenol/Allantoin) and that a repeated upgrade keeps a user's change, in `api/tests/test_initial_load.py`

## Phase 4: User Story 2 – the catalogue (P1)

**Goal**: list, read, create, change and delete raw materials with their refusals. **Independent test**: `api/tests/test_raw_materials_api.py` (catalogue).

- [x] T009 [US2] Write `RawMaterialText` (trim, `raw-material-text-blank`), `RawMaterialInput`, `RawMaterialSummary`, `RawMaterial`, `RawMaterialStatusInput` in `api/app/raw_materials/schemas.py` and the registry entry `raw-material-text` in `api/app/invariants.py`
- [x] T010 [P] [US2] Write `version_name` in `api/app/formulas/versions.py` (research R4)
- [x] T011 [US2] Write the repository (by uid with lock, ordered list, usage, next code, ingredient by uid) in `api/app/raw_materials/repository.py`
- [x] T012 [US2] Write the service (create, update, delete, reads; 404, 409 codes; R3, R5) in `api/app/raw_materials/service.py`
- [x] T013 [US2] Write the router (`listRawMaterials`, `createRawMaterial`, `getRawMaterial`, `updateRawMaterial`, `deleteRawMaterial`) in `api/app/raw_materials/router.py` and include it in `api/app/routes.py`
- [x] T014 [US2] Test the catalogue end to end (roles, trimming and 422 codes at their pointers, codes never given again, 409 `ingredient-unknown`, `raw-material-composition-locked`, `raw-material-in-use` with lines of draft, discarded and superseded versions, `usedIn` names, list order past S-999, 404) in `api/tests/test_raw_materials_api.py`

## Phase 5: User Story 3 – inactive raw materials (P2)

**Goal**: mark inactive or active. **Independent test**: `api/tests/test_raw_materials_api.py` (status).

- [x] T015 [US3] Write `setRawMaterialStatus` in the service and router of `api/app/raw_materials/` (Q8, research R8)
- [x] T016 [US3] Test status changes (used and unused, same status records nothing, inactive edited and deleted) in `api/tests/test_raw_materials_api.py`

## Phase 6: Polish

- [x] T017 Update `docs/structure.md` (the `raw_materials` slice, `formulas/versions.py`, migration `0003`)
- [x] T018 Pass ruff, format, mypy, lint-imports, `pytest`, `db_checks`, `gates all` in `api/`; `check_vectors`, `check_contract`, `data_model_ddl --check`, `check_doc_ids`, `check_spec_artifacts` at the root
- [ ] T019 Review with `af-code-review` (`specs/094-raw-material-catalogue-backend/review.md`) and prepare the pull request with `af-pr`

## Dependencies

T002–T007 before the stories; T004 before T013 (gate 1 compares the router with the canon); T009
before T012; US1 needs only T006; US3 after T012.
