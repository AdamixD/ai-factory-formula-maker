# Tasks: Every catalogue change has its signer

**Input**: Design documents from `specs/095-catalogue-signer-required/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: the spec's acceptance scenarios ask for a migration test (AC US1/1, US1/2) and a schema test in the prototype (AC US2/2).

**Organization**: the model change first (foundational: every later task reads it), then User Story 1 (database), User Story 2 (contract and prototype), then polish.

## Format: `[ID] [P?] [Story] Description`

## Path Conventions

Models under `docs/`, backend under `api/`, prototype under `web/`, contract `contracts/openapi.yaml` (plan, Project Structure).

## Phase 1: Setup (Shared Infrastructure)

- [x] T001 Install the prototype's dependencies (`npm ci` in `web/`) for its checks

## Phase 2: Foundational (Blocking Prerequisites)

- [x] T002 Set the four relations to `1` at the user end in `docs/domain-model.md` (data-model.md: raw_material, ingredient, ingredient_limit, limit_change)
- [x] T003 Set `raw_material.changed_by_user_account_key`, `ingredient.changed_by_user_account_key`, `ingredient_limit.changed_by_user_account_key` and `limit_change.changed_by_user_account_key` to Null "no" and their relationships to `1 : 0..n` in `docs/data-model.md` (data-model.md, all four rows)
- [x] T004 Regenerate `docs/generated/schema.sql`, `docs/generated/data-model/**` and the diagrams with `scripts/data_model_ddl.py`, `scripts/data_model_package.py`, `scripts/data_model_diagram.py`, and pass their `--check` (depends on T003)

**Checkpoint**: the models agree; the code follows.

## Phase 3: User Story 1 - The database refuses a catalogue change without its signer (Priority: P1) 🎯 MVP

**Goal**: the four columns are required in every database.

**Independent Test**: quickstart.md steps 3–5.

### Tests for User Story 1

- [x] T005 [US1] Write `api/tests/test_catalogue_signer_migration.py`: the migration refuses, naming the table, when a row of any of the four tables has no signer; it succeeds and the columns are NOT NULL otherwise (AC US1/1, US1/2)

### Implementation for User Story 1

- [x] T006 [US1] Write `api/migrations/versions/0005_catalogue_signer_required.py`: a static `DO` block that raises on rows without a signer, then `SET NOT NULL` on the four columns with Squawk's `adding-not-nullable-field` ignored per statement, and the four foreign keys' comments with the new cardinality (data-model.md, the four `changed_by_user_account_key`; research R2); downgrade restores both; `api/migrations/env.py` disposes its engine also when a migration refuses
- [x] T007 [P] [US1] Make `changed_by_user_account_key` `Mapped[int]`, `nullable=False` in `api/app/raw_materials/models.py` (data-model.md `raw_material.changed_by_user_account_key`)
- [x] T008 [P] [US1] Make `changed_by_user_account_key` `Mapped[int]`, `nullable=False` for `ingredient`, `ingredient_limit` and `limit_change` in `api/app/ingredients/models.py` (data-model.md, those three rows)

**Checkpoint**: the schema comparison passes; the migration test passes.

## Phase 4: User Story 2 - The contract promises a signer (Priority: P1)

**Goal**: contract 0.6.0, the backend's response models and the prototype treat the signer as always present.

**Independent Test**: quickstart.md steps 2, 5 and 7.

### Implementation for User Story 2

- [x] T009 [US2] Change `contracts/openapi.yaml` to 0.6.0: `changedBy` of RawMaterial, Ingredient, Limit and LimitChange a `$ref: UserRef` with its description, and a "Changes from 0.5.0" note naming the narrowing (responses only, research R1)
- [x] T010 [US2] Make `changed_by: UserRef` in `api/app/raw_materials/schemas.py` and `api/app/ingredients/schemas.py`, and read the signer with `users[...]` in `api/app/raw_materials/service.py` and `api/app/ingredients/service.py` (depends on T007, T008); the seeds of `api/tests/api_support.py` and `api/tests/test_ingredients_api.py` that insert catalogue rows directly sign them with the System user, as their docstring says
- [x] T011 [P] [US2] Make `changedBy` a `UserRefSchema` in `web/src/domain/raw-material.ts` and `web/src/domain/ingredient.ts` (RawMaterial, Limit, Ingredient; the prototype has no LimitChange schema); `isInitialLoad` in `web/src/domain/user.ts` and `changedBy()` in `web/src/lib/changed.ts` take a `UserRef` (research R4)
- [x] T012 [US2] Give every sample a signer in `web/src/domain/ingredient.test.ts` and `web/src/mocks/**`, and add a test that the schemas refuse a null `changedBy` in `web/src/domain/ingredient.test.ts` (AC US2/2; depends on T011)

**Checkpoint**: gates and prototype tests pass.

## Phase 5: Polish & Cross-Cutting Concerns

- [x] T013 Run quickstart.md steps 1–7 (SC-001, SC-002)
- [ ] T014 Record the resolution of #95 R2-1 and R2-2 after the merge (SC-003)

## Dependencies & Execution Order

### Phase Dependencies

Setup and Foundational first (T003 → T004); US1 and US2 after Foundational; Polish last.

### User Story Dependencies

US2's backend schemas (T010) depend on US1's models (T007, T008); the contract (T009) and the prototype (T011, T012) do not.

### Within Each User Story

T005 before T006 (test first); T011 before T012.

### Parallel Opportunities

T007 and T008; T009 and T011 (different stacks).

## Parallel Example: User Story 1

```text
T007 api/app/raw_materials/models.py
T008 api/app/ingredients/models.py
```

## Implementation Strategy

### MVP First (User Story 1 Only)

US1 alone closes the finding's core (the database refuses); US2 keeps the contract and prototype in step and lands in the same pull request, because the schema comparison and gates need both.

### Incremental Delivery

One pull request.

### Parallel Team Strategy

Not needed.

## Notes

- #95 R2-2 (a merged spec) closes as history; no task here beyond T014.

## Stack react: tasks per user story

US2: T011, T012 (with T001).

## Stack fastapi: tasks per user story

US1: T005–T008. US2: T010.
