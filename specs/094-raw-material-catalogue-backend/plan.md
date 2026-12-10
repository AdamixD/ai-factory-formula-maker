# Implementation Plan: Raw material catalogue with inactive raw materials and the initial load, on the backend

**Branch**: `feat/94-raw-material-catalogue-backend` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/094-raw-material-catalogue-backend/spec.md`

## Summary

US-11 builds the six operations of the raw material catalogue (`listRawMaterials`,
`createRawMaterial`, `getRawMaterial`, `updateRawMaterial`, `deleteRawMaterial`,
`setRawMaterialStatus`) on the `fastapi` stack in the slice `api/app/raw_materials/`, and the
initial load of FR-03 as the data migration `0003_initial_load`: 16 raw materials, 15 ingredients,
32 limits and their 32 limit changes, all signed by the System user (research R1, R2). Codes come
from a sequence that never goes back (R3); a used raw material is guarded by row locks (R4, R5).
Contract 0.3.4 adds the invariant `raw-material-text`, a 409 on `createRawMaterial` and the
"System for the initial load" wording, which the data and domain models get too (R6, R7).

## Technical Context

**Language/Version**: Python 3.14 (`api/.python-version`), OpenAPI 3.1 YAML (the canon)

**Primary Dependencies**: FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, pg8000 (core's `fastapi`
stack, v0.3.5); no new dependency

**Storage**: PostgreSQL 16 (`api/compose.yaml`), schema from `docs/generated/schema.sql`

**Testing**: pytest – `db` endpoint tests per user story with the in-process issuer, a test of the
initial load on a freshly migrated database, the vector runner, the contract gates and `db_checks`

**Target Platform**: Linux container (core's image), local compose for development and tests

**Project Type**: web application (react prototype `web/` unchanged; fastapi backend `api/`)

**Performance Goals**: the catalogue holds tens of raw materials; each operation a handful of
queries (the list one query for the rows and one for usage)

**Constraints**: the canon changes only as research R7 says (0.3.4, not breaking); managed files
of core are not edited; every 422 for a schema-valid body carries a vector's code (core #403); no
table, column, type, key or constraint changes (Q10: wording only)

**Scale/Scope**: 6 operations, 1 slice completed, 1 migration, 1 vector file and registry entry

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/94-raw-material-catalogue-backend`, issue #94, spec with Sources | pass |
| II. Specs history, `docs/` living | `docs/roadmap.md` (US-10 done, US-11 in progress), `docs/structure.md` (the `raw_materials` slice, the migration), `docs/data-model.md`, `docs/domain-model.md` (Q10 wording) change in this pull request | pass |
| III. Stable identifiers | no new FR, BR or ADR; FR-03, FR-04, FR-30, NFR-02, FR-28, FR-39, BR-14, BR-15, BR-22, BR-23, BR-27 cited, none deprecated | pass |
| IV. Sources | SRC-02@v1 and SRC-03@v1 read, not touched | pass |
| V. Stages and gates | P4 item; the P5 gate counts the `x-planned` markers this story removes | pass |
| VI. One API canon | only `contracts/openapi.yaml` changes (R7); no draft under `specs/094-…/contracts/` | pass |
| VII. Core-managed layers | no managed file edited (`app/core/*`, `scripts/`, `tests/contract/`) | pass |
| VIII. Decisions recorded | the PO proxy's answers (Q1–Q10) in the spec's Clarifications; no ADR | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/094-raw-material-catalogue-backend/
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
api/
├── migrations/versions/
│   └── 0003_initial_load.py         the load (R2), the code sequence (R3), the comments (R7)
├── app/
│   ├── routes.py                    + raw_materials
│   ├── invariants.py                + raw-material-text
│   ├── raw_materials/               models (US-10), repository, service, schemas, router
│   └── formulas/versions.py         version_name (R4), reused by US-12
└── tests/
    ├── api_support.py               reset restarts the code sequence; helpers for formula lines
    ├── test_initial_load.py         the load on a freshly migrated database (US1)
    └── test_raw_materials_api.py    catalogue, refusals, usage, status (US2, US3)
contracts/openapi.yaml                0.3.4
tests/vectors/raw-material-text.json
docs/data-model.md, docs/generated/** (af-derive-model), docs/domain-model.md
docs/structure.md, docs/roadmap.md
```

**Structure Decision**: the slice `raw_materials` owns its tables (US-10 research R10); its
usage query reads the formula tables of `app/formulas/models.py`, and the version name rule goes
to `app/formulas/` where US-12 builds the formula operations.

## Complexity Tracking

No violation.

## Stack react (`web/`)

Not affected – the prototype stays on mocks until T-08 and T-12.

## Stack fastapi (`api/`)

- **Contract**: `GET /v1/raw-materials` `listRawMaterials` (200, 401, 403);
  `POST /v1/raw-materials` `createRawMaterial` (201, 401, 403, 409, 422);
  `GET|PUT|DELETE /v1/raw-materials/{rawMaterialId}` `getRawMaterial` (200, 401, 403, 404, 422),
  `updateRawMaterial` (200, 401, 403, 404, 409, 422), `deleteRawMaterial` (204, 401, 403, 404, 409,
  422); `PUT …/status` `setRawMaterialStatus` (200, 401, 403, 404, 422). Roles:
  `RawMaterial.Reader` (reads), `RawMaterial.Editor` (writes). `x-planned` removed; 0.3.4.
- **Domain slice**: `api/app/raw_materials/` (models, repository, service, schemas, router);
  `api/app/formulas/versions.py`; router included in `api/app/routes.py`.
- **Data**: no structural model change; `0003_initial_load` (data, a sequence, four column
  comments); `docs/generated/schema.sql` regenerated by `af-derive-model` with only four comments
  changed.
- **Upstreams**: none.
- **Tests**: `db` tests per user story asserting statuses, bodies, the codes (404, 409, 422 at
  their pointers) and the audit (`changedBy`, `lastChangeTs`); the initial load against research
  R2; the vector runner with the new entry; gates and `db_checks`.
- **Checks**: `uv run ruff check --ignore-noqa .`, `uv run ruff format --check .`, `uv run mypy`,
  `uv run lint-imports`, `uv run pytest`, `uv run python -m scripts.db_checks`,
  `uv run python -m scripts.gates all` in `api/` (CI `API lint`, `API test`, `API database`).
