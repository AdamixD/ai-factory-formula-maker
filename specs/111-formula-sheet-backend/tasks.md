# Tasks: Formula sheet through report-service, batch scaling and the marketing INCI list, on the backend

**Input**: Design documents from `specs/111-formula-sheet-backend/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: requested by the spec (SC-001 to SC-006) and core `af-fastapi`:
- unit tests of the output rules;
- `db` endpoint tests per user story asserting the problems' codes and the card sent;
- the client against report-service's contract shapes;
- the vector runner;
- the contract gates.

**Organization**: setup and the foundation (contract, vector, settings, upstream, client, rules,
schemas, registries), then the user stories in priority order, then polish. Already done in the
first commit: the roadmap's US-14 in progress (`9383d1e`). Found during implementation (research
R7, R11): the sheet's nested objects become named components and its total a `ShareSum`; an empty
phase description and a phase without lines on the card. The initial data holds no formulas, so
SC-005 (T023) is checked on the test versions against the composition's ingredient totals. The
web suite passes with two workers (701 tests); with the machine's default parallelism and the
backend suite running beside it, some screen tests time out, a different set on each run.

## Phase 1: Setup

- [X] T001 Start the local database and issuer with a compose project of its own, `fm-us14` (quickstart.md)

## Phase 2: Foundation (blocks every story)

- [X] T002 Move `contracts/openapi.yaml` to 0.5.0 (research R5, R6, R10, R11):
  - remove `x-planned: US-14` from `getFormulaSheet` and `getInciList` and add `x-preconditions: [version-not-approved]` to both;
  - add `exportFormulaSheet` (`POST /v1/formula-versions/{formulaVersionId}/formula-sheet/export`, `Formula.Reader`, tag `outputs`, 200 `application/pdf` with `Content-Disposition`, 401, 403, 404, 409, 422, 502, 504, `x-preconditions: [version-not-approved, batch-mass-zero, sheet-total-not-exact]`);
  - add the schemas `FormulaSheetExportInput` and `WholeGramBatchSize` (`x-invariants: [export-batch-size]`) (data-model.md Shapes);
  - name the 409, 502 and 504 answers in the descriptions;
  - add a "Changes from 0.4.0" section and the summary's US-14.
- [X] T003 [P] Write `tests/vectors/export-batch-size.json` (research R6; data-model.md Vector)
- [X] T004 [P] Add `WholeGramBatchSizeSchema` to `web/src/domain/decimal.ts` and its entry `export-batch-size` to `web/src/domain/invariants.ts` (plan, Stack react)
- [X] T005 [P] Write `contracts/upstreams.yaml` with the entry `report_service` (research R2), and declare the service's `client` in `contracts/idp.yaml` (review R1-4); add `REPORT_SERVICE_URL=` and `REPORT_SERVICE_EXPORT_WAIT_SECONDS=60` to `api/.env.example`
- [X] T006 [P] Add `report_service_export_wait_seconds` (default 60, 1..110) to `api/app/core/settings.py` (research R9)
- [X] T007 Write the client in `api/app/integrations/report_service/` (research R2):
  - `records.py`: `RecipeCardInput`, `Phase`, `PhaseItem`, `Deviation`, `BatchSize` of report-service's contract 0.5.0 and its `Report` as a `SourceRecord`;
  - `client.py`: `ReportServiceClient.create_recipe_card`, `get_report`, `download` through `upstream.client("report_service")`, the errors it raises (refused, unavailable, timed out), and the dependency `recipe_cards()`.
- [X] T008 [P] Test the client over `httpx2.MockTransport` with the token source of the in-process issuer in `api/tests/test_report_service_client.py`: paths, bearer token, 202 and 200 parsing, 422, 429, 401, a wrong shape, a transport error (research R12)
- [X] T009 [P] Write the output rules without a database in `api/app/outputs/rules.py` (research R4, R7, R8): the mass and the total mass, the INCI order, the first 0.0 g line, the exact total, the card from a sheet, the deviation text, the superseding version's label
- [X] T010 [P] Test the rules in `api/tests/test_output_rules.py`: masses at 1 g, 5 kg, 10 kg, 10.0001 kg and 1 000 kg (SC-001), the prototype's INCI cases (`web/src/domain/inci.test.ts`), the card and the deviation text
- [X] T011 Write the schemas in `api/app/outputs/schemas.py`: `BatchSize` with the `batch-size` codes, `WholeGramBatchSize` with the `export-batch-size` codes, `FormulaSheetExportInput`, `SheetLine`, `FormulaSheet`, `InciList` (data-model.md Shapes; research R6)
- [X] T012 Add the registry entries `batch-size` and `export-batch-size` to `api/app/invariants.py` (research R6)
- [X] T013 Write `api/app/outputs/repository.py`: the version with its formula, the superseding version, the accepted deviations with their INCI names and applied limits, the users' names (data-model.md Reads)
- [X] T014 Write `api/tests/output_support.py`: an approved version with phases, water q.s. and an accepted deviation; a superseded one; a version at 99.99 % without q.s.; a version in each other state; a scripted fake of report-service that records the card

**Checkpoint**: the foundation is ready; each story can be built and tested on its own.

## Phase 3: User Story 1 – The formula sheet data (P1) 🎯 MVP

**Goal**: a technologist reads the sheet of an approved version for a batch size.

**Independent test**: `uv run pytest -m db tests/test_formula_sheet_api.py`.

- [X] T015 [US1] Write `OutputService.sheet` in `api/app/outputs/service.py`: 404, 409 `version-not-approved`, the sheet from `compositions.service.build` and the repository (research R1, R3, R4)
- [X] T016 [US1] Write `getFormulaSheet` in `api/app/outputs/router.py` and include the router in `api/app/routes.py`
- [X] T017 [US1] Test User Story 1's scenarios 1–8 in `api/tests/test_formula_sheet_api.py`

## Phase 4: User Story 2 – The PDF export through report-service (P1)

**Goal**: a technologist exports the sheet as a PDF for a batch size in whole grams.

**Independent test**: `uv run pytest -m db tests/test_formula_sheet_export_api.py`.

- [X] T018 [US2] Write `OutputService.export` in `api/app/outputs/service.py`: the sheet for the batch, 409 `batch-mass-zero` and `sheet-total-not-exact`, the card, the call, the wait with an injected clock and sleep, the PDF, 502 and 504, the log events (research R3, R7, R9, R10)
- [X] T019 [US2] Write `exportFormulaSheet` in `api/app/outputs/router.py` with the PDF answer and its file name (research R5)
- [X] T020 [US2] Write `api/tests/contract/overrides.py`: the fake of `recipe_cards` for gate 3 (research R12)
- [X] T021 [US2] Test User Story 2's scenarios 1–10 in `api/tests/test_formula_sheet_export_api.py`, the card compared field by field, and that no row is added (SC-004)

## Phase 5: User Story 3 – The marketing INCI list (P2)

**Goal**: marketing reads the INCI list of an approved version.

**Independent test**: `uv run pytest -m db tests/test_inci_list_api.py`.

- [X] T022 [US3] Write `OutputService.inci_list` in `api/app/outputs/service.py` from `compositions.service.totals_of` and `getInciList` in `api/app/outputs/router.py`
- [X] T023 [US3] Test User Story 3's scenarios 1–5 in `api/tests/test_inci_list_api.py`, and SC-005 against the initial data's approved versions

## Phase 6: Polish

- [X] T024 [P] Update `docs/domain-model.md` (BR-20: the export's refusals), `docs/structure.md` (the `outputs` slice, `integrations/report_service/`, `tests/contract/overrides.py`) and `docs/tech.md` (the upstream, `REPORT_SERVICE_URL`, the export wait) (research R13)
- [X] T025 Run the checks of the plan in `api/` (ruff, format, mypy, lint-imports, pytest, db_checks, gates all) and in `web/` (lint, typecheck, test), and the repository's `check_*` scripts with `check_upstreams.py`; confirm no `x-planned` is left in `contracts/openapi.yaml` (SC-006)
- [X] T026 Walk through `specs/111-formula-sheet-backend/quickstart.md` where the local setup allows, and record what was not run: the automated checks ran; the manual export against a running report-service was not run (report-service is not deployed, its T-05; no local instance with formula-maker's client registered), the tests and gate 3 cover it with fakes of its contract

## Dependencies

- T002 before T011, T016, T019, T022 (the canon's shapes); T003 before T012; T005, T006 before T007; T007 before T014, T018, T020; T009 before T015; T011, T013, T014 before every story.
- US1 (T015–T017) before US2 (T018–T021): the export builds on the sheet. US3 (T022–T023) needs only the foundation.
- T024 any time after T002; T025, T026 last.

## Parallel opportunities

- Foundation: T003, T004, T005, T006 together; then T008 with T009/T010; T011 with T013.
- After the foundation: US3 alongside US1.

## Implementation strategy

MVP: the foundation and US1 (the sheet data, the batch scaling). Then US2, the export, which needs the
upstream and the client. Then US3. One pull request for the item, as every E4 story.
