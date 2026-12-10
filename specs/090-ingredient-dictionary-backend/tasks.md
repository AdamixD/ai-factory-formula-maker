# Tasks: Signed-in user and the ingredient dictionary with limits on the backend

**Input**: Design documents from `specs/090-ingredient-dictionary-backend/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: requested by the spec (SC-001 to SC-005) and core `af-fastapi`: unit tests of the rules,
`db` endpoint tests per user story asserting the vectors' and problems' codes, the vector runner.

**Organization**: setup and the foundation (migrations, models, shared types), then the user
stories in priority order, then polish. Done in the first commit: the roadmap (`db5d637`).

## Phase 1: Setup

- [x] T001 Add `tzdata` as a direct dependency in `api/pyproject.toml` and `api/uv.lock` (research R5)
- [x] T002 Start the local database and issuer with an own compose project (quickstart.md)

## Phase 2: Foundation (blocks every story)

- [x] T003 Write `api/migrations/versions/0001_baseline.py` with `uv run python -m scripts.baseline_migration` (research R10)
- [x] T004 Write `api/migrations/versions/0002_system_user_name.py` naming the System user `System` (research R10)
- [x] T005 [P] Model `user_account` in `api/app/accounts/models.py`
- [x] T006 [P] Model `ingredient`, `ingredient_limit`, `limit_change` in `api/app/ingredients/models.py`
- [x] T007 [P] Model `raw_material`, `composition` in `api/app/raw_materials/models.py`
- [x] T008 [P] Model the ten formula tables in `api/app/formulas/models.py`
- [x] T009 Pass `uv run python -m scripts.db_checks` (models = migrations = `schema.sql`)
- [x] T010 [P] Add `JsonDate` and `today()` (Europe/Warsaw, validation context) in `api/app/common/types.py` (research R5)
- [x] T011 Write `AccountService.ensure` with the name stand-in in `api/app/accounts/` (repository, service; research R1)

## Phase 3: User Story 1 – regulatory keeps the ingredient dictionary (P1)

**Goal**: list, read, create, rename and delete ingredients. **Independent test**: `api/tests/test_ingredients_api.py` (dictionary).

- [x] T012 [P] [US1] Write the BR-05 rules `effective_limit`, `oldest_verification`, `to_verify` in `api/app/ingredients/limits.py` with unit tests in `api/tests/test_ingredient_limits.py` (research R7)
- [x] T013 [US1] Write the schemas `IngredientInput`, `IngredientSummary`, `Ingredient`, `EffectiveLimit`, `Limit`, `UserRef` in `api/app/ingredients/schemas.py` and `api/app/accounts/schemas.py`
- [x] T014 [US1] Write the repository and service of the dictionary (name check, in-use check, 404, 409; research R9, R11) in `api/app/ingredients/repository.py`, `service.py`
- [x] T015 [US1] Write the router (`listIngredients`, `createIngredient`, `getIngredient`, `renameIngredient`, `deleteIngredient`) in `api/app/ingredients/router.py` and include it in `api/app/routes.py`
- [x] T016 [US1] Test the dictionary end to end (roles, trimming, 409 codes, 404, raw materials read from seeded rows) in `api/tests/test_ingredients_api.py`

## Phase 4: User Story 2 – limits, verification and history (P1)

**Goal**: save, verify, remove limits, history, refusals with the vectors' codes. **Independent test**: `api/tests/test_ingredients_api.py` (limits).

- [x] T017 [US2] Write `PositiveSharePercent`, `LimitForm`, `LimitInput`, `LimitChange` with the vectors' codes in `api/app/ingredients/schemas.py` (research R3–R5)
- [x] T018 [US2] Add the entries `share`, `limit-form`, `verification-date`, `inci-name`, `limit-source` and the vector files `tests/vectors/inci-name.json`, `limit-source.json` (Q9) to `api/app/invariants.py`; the vector runner passes
- [x] T019 [US2] Write `saveLimit`, `verifyLimit`, `deleteLimit`, `listLimitChanges` in the repository, service and router of `api/app/ingredients/`
- [x] T020 [US2] Test limits and history end to end, every refusal's code at its pointer, 404 records nothing, in `api/tests/test_ingredients_api.py`

## Phase 5: User Story 3 – impact preview (P2)

**Goal**: BR-16 rule and the preview. **Independent test**: `api/tests/test_limit_impact_api.py`.

- [x] T021 [P] [US3] Write `ingredient_totals` and `not_compliant` in `api/app/compliance/rules.py` with unit tests in `api/tests/test_compliance_rules.py` (research R8)
- [x] T022 [US3] Write `api/app/compliance/repository.py` and `service.py` (`affected_by`, `flags`)
- [x] T023 [US3] Write `previewLimitImpact` in `api/app/ingredients/` (schemas `LimitImpactInput`, `AffectedVersion`; router)
- [x] T024 [US3] Test the preview with approved versions seeded in the database (spec US3 scenarios) in `api/tests/test_limit_impact_api.py`

## Phase 6: User Story 4 – the signed-in user (P2)

**Goal**: `/me` and account creation. **Independent test**: `api/tests/test_accounts_api.py`.

- [x] T025 [US4] Write `CurrentUser` and `getCurrentUser` in `api/app/accounts/` (schemas, router; research R2) and include it in `api/app/routes.py`
- [x] T026 [US4] Test `/me` (creation, last sign-in, roles, 403) and an account created by a first write in `api/tests/test_accounts_api.py`

## Phase 7: Polish

- [x] T027 Remove `x-planned` from the eleven operations, bump `contracts/openapi.yaml` to 0.3.3 with "Changes from 0.3.2" (and Q9's `x-invariants`, the named components `EffectiveLimitCondition` and `IngredientRawMaterial`, the 409 codes in the operations' descriptions; research R12, R13)
- [x] T028 Pass `uv run python -m scripts.gates all` (gates 1–3; gate 3's NUL case is core-side, research R14)
- [x] T029 [P] Update `docs/structure.md` (the slices of `api/app/`) and `docs/tech.md` if a command changes
- [x] T030 Run every check of quickstart.md and the product CI checks of `AGENTS.md`; stop the containers with `--volumes`

## Dependencies

Phase 2 before every story; US1 before US2 (the ingredient exists); US2's schemas before US3's
`LimitImpactInput`; US4 only needs Phase 2. T027 before T028.
