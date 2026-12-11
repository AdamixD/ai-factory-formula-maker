# Implementation Plan: Formula sheet through report-service, batch scaling and the marketing INCI list, on the backend

**Branch**: `feat/111-formula-sheet-backend` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/111-formula-sheet-backend/spec.md`

## Summary

US-14 builds the two operations of the canon marked `x-planned: US-14` and one new operation, on the
`fastapi` stack, in a new slice `api/app/outputs/` (research R1):
- `getFormulaSheet`: the sheet data of an approved or superseded version for a batch size, with the
  batch masses of BR-17 (R4);
- `getInciList`: the marketing INCI list (BR-19);
- `exportFormulaSheet` (new, R5): the sheet as a PDF for a batch size in whole grams (R6), rendered by
  report-service.

The export is the first call of formula-maker to another system:
- a new upstream `report_service` in `contracts/upstreams.yaml`, with client credentials, and its
  client in `api/app/integrations/report_service/` (R2);
- the card mapped from the sheet (R7, R8), refused before the call for a 0.0 g line or a total that
  is not exactly 100 % (R3);
- the wait of up to 60 s, a setting, for report-service's asynchronous card, then the PDF, 502 or
  504 (R9, R10).

Contract 0.5.0 removes the last two `x-planned` markers of US-14, lists `x-preconditions`, adds the
export and the invariant `export-batch-size` (R11, R6). Nothing is stored; the data model does not
change.

## Technical Context

**Language/Version**: Python 3.14 (`api/.python-version`), OpenAPI 3.1 YAML (the canon)

**Primary Dependencies**: FastAPI, Pydantic 2, SQLAlchemy 2, httpx2 through the managed upstream
factory, Authlib through the managed `oidc_client` (core's `fastapi` stack, v0.4.1); no new
dependency

**Storage**: PostgreSQL 16, read only; no migration, no table, no column

**Testing**: pytest:
- unit tests of `outputs/rules.py` (masses, INCI order, card, deviation text);
- `db` endpoint tests per user story with the in-process issuer, users of each role and a scripted
  fake of report-service (R12);
- the real client against `httpx2.MockTransport` in report-service's contract shapes;
- the vector runner, the contract gates (gate 3 with the fake of `tests/contract/overrides.py`) and
  `db_checks`.

**Target Platform**: Linux container (core's image), local compose for development and tests;
report-service is reached at `REPORT_SERVICE_URL` (not deployed yet: its T-05)

**Project Type**: web application. The react prototype `web/` keeps its mocks (T-12 switches it);
only its invariant registry gains `export-batch-size` (R6). The fastapi backend is `api/`.

**Performance Goals**: a sheet of tens of lines answers in one read of the composition; an export
answers within report-service's rendering time plus at most 2 s of polling, and never later than the
export wait plus one request timeout (SC-003)

**Constraints**:
- the canon changes only as R5, R6 and R11 say (0.5.0, `Not breaking:`);
- managed files of core are not edited (`app/core/*`, `scripts/`, `tests/contract/conftest.py`);
- every 409 carries a listed code, every 422 for a schema-valid body a vector's code;
- a 5xx problem holds only `type`, `title`, `status`, `trace_id` (GR-ERR-004);
- report-service is called only through `upstream.client("report_service")` (GR-AUTH-001);
- nothing about an export is stored (P6).

**Scale/Scope**: 3 operations, 1 new slice, 1 integration package, 1 upstream entry, 1 setting,
2 registry entries (api), 1 registry entry (web), 1 new vector file

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/111-formula-sheet-backend`, issue #111, spec with Sources | pass |
| II. Specs history, `docs/` living | in this pull request: `docs/roadmap.md` (US-14 in progress), `docs/domain-model.md` (BR-20's export refusals), `docs/structure.md` (the `outputs` slice, the integration), `docs/tech.md` (the upstream and its settings) (R13) | pass |
| III. Stable identifiers | no new FR, BR or ADR; BR-20 refined in place by the feature grilling (as US-13 did with BR-07); FR-17, FR-31, FR-38 unchanged | pass |
| IV. Sources | SRC-01 and SRC-02 read, not touched | pass |
| V. Stages and gates | P4 item; it removes the last `x-planned` markers of the canon, which the P5 gate counts | pass |
| VI. One API canon | only `contracts/openapi.yaml` changes (R11); no draft under `specs/111-…/contracts/`; report-service's contract is read, not copied: its input is a Pydantic model of the client (R2) | pass |
| VII. Core-managed layers | no managed file edited; `tests/contract/overrides.py`, `contracts/upstreams.yaml` and `app/integrations/` are the product's | pass |
| VIII. Decisions recorded | the PO proxy's answers in the spec's Clarifications; 502 and 504 follow core ADR-0063 (proposed), recorded in R10; no ADR of the product | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/111-formula-sheet-backend/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
├── tasks.md              # /speckit-tasks
└── review.md             # af-code-review
```

### Source Code (repository root)

```text
contracts/
├── openapi.yaml                     0.5.0: getFormulaSheet, getInciList built; exportFormulaSheet (R5, R11)
└── upstreams.yaml                   new: report_service (R2)
tests/vectors/export-batch-size.json new (R6)
api/
├── .env.example                     + REPORT_SERVICE_URL, REPORT_SERVICE_EXPORT_WAIT_SECONDS
├── app/
│   ├── routes.py                    + outputs
│   ├── invariants.py                + batch-size, export-batch-size (R6)
│   ├── core/settings.py             + report_service_export_wait_seconds (R9; the product's fields)
│   ├── integrations/report_service/ records.py, client.py (new; R2)
│   └── outputs/                     rules, schemas, repository, service, router (new; R1)
└── tests/
    ├── contract/overrides.py        new: the fake of report-service for gate 3 (R12)
    ├── output_support.py            approved and superseded versions, a deviation, the scripted fake
    ├── test_output_rules.py         masses, INCI order, card, deviation text (unit)
    ├── test_formula_sheet_api.py    getFormulaSheet (US1)
    ├── test_formula_sheet_export_api.py   exportFormulaSheet (US2)
    ├── test_inci_list_api.py        getInciList (US3)
    └── test_report_service_client.py      the client over MockTransport (R12)
web/src/domain/decimal.ts, invariants.ts   WholeGramBatchSizeSchema and its registry entry (R6)
docs/domain-model.md, docs/structure.md, docs/tech.md, docs/roadmap.md
```

**Structure Decision**: R1. One slice per canon tag; one integration package per upstream.

## Complexity Tracking

No violation.

## Stack react (`web/`)

One change: the new vector `export-batch-size` needs its entry in the prototype's registry, or
`web/src/domain/invariants.test.ts` fails (the US-13 lesson). `web/src/domain/decimal.ts` gains
`WholeGramBatchSizeSchema` (whole grams, 1 g to 1 000 kg, with the vector's codes) and
`web/src/domain/invariants.ts` its entry. No screen, mock or route changes: the prototype prints the
sheet through the browser until T-12 switches it to the backend.

## Stack fastapi (`api/`)

- **Contract**:

  | Method and path | operationId | Role | Statuses |
  |---|---|---|---|
  | `GET /v1/formula-versions/{formulaVersionId}/formula-sheet?batchSizeGramQty=` | `getFormulaSheet` | `Formula.Reader` | 200, 401, 403, 404, 409, 422 |
  | `GET /v1/formula-versions/{formulaVersionId}/inci-list` | `getInciList` | `Formula.Viewer` | 200, 401, 403, 404, 409, 422 |
  | `POST /v1/formula-versions/{formulaVersionId}/formula-sheet/export` | `exportFormulaSheet` (new) | `Formula.Reader` | 200 `application/pdf`, 401, 403, 404, 409, 422, 502, 504 |

  `x-planned` removed; `x-preconditions` as R3 and R11 say; version 0.5.0.
- **Domain slice**: `api/app/outputs/`; its router in `api/app/routes.py`. No per-object rule: the
  roles decide (FR-20), so `app/authz.py` does not change.
- **Upstreams**: `report_service` in `contracts/upstreams.yaml` (`oidc-client-credentials`,
  `in-idp: true`, audience `api://report-service`, base URL `REPORT_SERVICE_URL`); its client in
  `api/app/integrations/report_service/` (R2). `contracts/idp.yaml` declares the service's client (`private_key_jwt`, key id `formula-maker-1`) that makes the call, so the identity team registers it (review R1-4, FR-013).
- **Data**: no change. The sheet, the batch and the INCI list are computed values of
  `docs/data-model.md`.
- **Invariants**: registry entries `batch-size` (now reached) and `export-batch-size` (new vector).
- **Tests**: R12.
- **Checks**, in `api/`:
  - `uv run ruff check --ignore-noqa .`, `ruff format --check`, `mypy`, `lint-imports`;
  - `pytest`;
  - `python -m scripts.db_checks`;
  - `python -m scripts.gates all`.

  In `web/`: `npm run lint`, `typecheck`, `test`. Also the repository's `check_*` scripts
  (AGENTS.md), `check_upstreams.py` among them.
