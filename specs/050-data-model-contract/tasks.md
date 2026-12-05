---

description: "Tasks of T-06 #50: the P3 logical data model, its DDL and the API contract 0.x"
---

# Tasks: The P3 logical data model, its DDL and the API contract 0.x

**Input**: Design documents from `specs/050-data-model-contract/`

**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: the generator's check, the DDL loaded into PostgreSQL 16, the pinned OpenAPI validator,
the contract check and the documentation checks (quickstart). No application code changes, so no
unit or end-to-end tests.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [x] T001 Create the branch `feat/50-data-model-contract` and the spec directory (speckit-ai-factory-feature)

## Phase 2: Foundational – the conceptual model complete (af-derive-model Derive step 2)

- [x] T002 [US3] Make the user a stored concept as a user account and add the concept version event with its relationships in `docs/domain-model.md`
- [x] T003 [P] [US3] Add the glossary terms user account, version event and ingredient total and widen user in `docs/GLOSSARY.md`
- [x] T004 [US3] Propose ADR-0001 (users and roles from the company user directory) in `docs/adr/` and its index

## Phase 3: User Story 1 – The backend team builds against one data model and one contract (Priority: P1) 🎯 MVP

**Goal**: the logical model, the DDL and the contract 0.x (spec FR-001–FR-004, FR-009).

**Independent Test**: quickstart steps 1–3 and 5.

- [x] T005 [US1] Write `docs/data-model.md`: 16 tables, 35 relationships, 5 computed values (research R1–R6)
- [x] T006 [US1] Generate `docs/generated/schema.sql` with `python3 scripts/data_model_ddl.py` and pass `--check`
- [x] T007 [US1] Load the DDL into a `postgres:16-alpine` container without an error (quickstart step 2)
- [x] T008 [US1] Write `contracts/openapi.yaml` 0.1.0 with 41 operations; pass the pinned validator and `check_contract.py --base origin/develop`
- [x] T009 [US1] Compare every prototype schema with its contract schema and record the decisions (research R8)
- [x] T010 [P] [US1] Update the contract row of `docs/tech.md`

## Phase 4: User Story 2 – report-service gets the formula sheet data (Priority: P1)

**Goal**: the sheet with the raw material column (spec FR-006; CR-007).

**Independent Test**: the `FormulaSheet` and `SheetLine` schemas of the contract carry FR-38's data.

- [x] T011 [US2] Record CR-007 (FR-19 → FR-38) in `docs/requirements/changes.md` and `requirements.md` with the product owner's acceptance quoted verbatim
- [x] T012 [US2] Give `SheetLine` the raw material code, trade name and INCI names, and the computed value `formula_sheet` its fields, citing FR-38
- [x] T013 [US2] Cite FR-38 in BR-20 and the formula sheet relationship of `docs/domain-model.md`

## Phase 5: User Story 3 – Roles come from the company user directory (Priority: P2)

**Goal**: user accounts without roles (spec FR-005).

**Independent Test**: no role table; `GET /me` returns `roles[]`; BR-09 holds whatever roles a user has.

- [x] T014 [US3] Table `user_account` and the person foreign keys; `CurrentUser` with `roles[]` and the `companySignOn` scheme
- [x] T015 [US3] BR-09 holds whatever roles a user has (`docs/domain-model.md`)

## Phase 6: User Story 4 – The documents agree with each other (Priority: P3)

**Goal**: the folded findings (spec FR-007, FR-008).

**Independent Test**: the findings of #7, #25, #32 R3-2, #35 R3-1 and #39 R3-5 no longer apply.

- [x] T016 [US4] #7: BR-04 and BR-16 use the ingredient total (`docs/domain-model.md`); FR-31 stays unchanged: its "each ingredient's total in the version" is the newly defined term (no change request needed)
- [x] T017 [P] [US4] #25: the "variant" definition (R2-1, R2-2) in `docs/GLOSSARY.md`; BR-11's sources (R2-3)
- [x] T018 [P] [US4] #32 R3-2 and #35 R3-1: the domain model diagram's label and cardinality
- [x] T019 [US4] #39 R3-5: CR-006 (FR-25 → FR-37) with the product owner's acceptance quoted verbatim
- [x] T020 [US4] BR-19 without a below-1 % rule (Clarification 3)

## Phase 6b: The history of limits (Clarifications 5 and 6)

- [x] T024 Table `limit_change`, concept and glossary term limit change, BR-27; `GET /ingredients/{ingredientId}/limit-changes`
- [x] T025 Record CR-008 (FR-39) with the product owner's acceptance quoted verbatim; FR-39 on T-06 in the roadmap

## Phase 7: Polish

- [x] T021 Move T-06 to in progress with the roadmap's follow-ups (US-04, US-08 notes; T-04 gets the sheet's raw material column) through af-roadmap
- [ ] T022 Run every check of quickstart and AGENTS.md "Checks"; then af-code-review
- [ ] T023 Comment on #7, #25, #32, #35, #39 what this pull request fixed (after the merge)
- [ ] T026 After the merge: set T-06 and E3 done through af-roadmap and record that the proof of concept stops after P3 (E4 stays deferred) (spec FR-010)
- [x] T027 Record the checks of every user story in quickstart steps 7–9 and their results

## Dependencies

T002–T004 before T005; T005 before T006–T008; T011 needs the product owner's acceptance of CR-007;
T022 after every other task but T023.
