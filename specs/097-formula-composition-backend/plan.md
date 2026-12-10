# Implementation Plan: Formulas, versions and variants with the draft composition, the live total, water q.s. and the limit check, on the backend

**Branch**: `feat/97-formula-composition-backend` | **Date**: 2026-12-10 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/097-formula-composition-backend/spec.md`

## Summary

US-12 builds the thirteen operations of the canon marked `x-planned: US-12` on the `fastapi`
stack: the formula operations (`listFormulas`, `createFormula`, `getFormula`, `startVariant`,
`updateFormulaVersion`) in the slice `api/app/formulas/` and the composition operations
(`getComposition`, `addPhase`, `updatePhase`, `deletePhase`, `addFormulaLine`,
`updateFormulaLine`, `deleteFormulaLine`, `moveFormulaLine`) in a new slice
`api/app/compositions/` (research R1). The total, q.s. and limit check follow the accepted
prototype with exact decimals and reuse US-10's limit and compliance rules (R2, R3); only a
draft's author changes it (R5, `app/authz.py`); changes of a draft run one after the other on its
row lock (R6). Contract 0.3.5 removes the markers, adds the invariant `formula-name`, names the 409
codes and five nested objects as components (R10); the registry gets six entries (R11). No
structural data model change.

## Technical Context

**Language/Version**: Python 3.14 (`api/.python-version`), OpenAPI 3.1 YAML (the canon)

**Primary Dependencies**: FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, pg8000 (core's `fastapi`
stack, v0.3.5); no new dependency

**Storage**: PostgreSQL 16 (`api/compose.yaml`), schema from `docs/generated/schema.sql`; no
migration (the tables exist since US-10's baseline)

**Testing**: pytest – unit tests of the rules against the prototype's cases, `db` endpoint tests
per user story with the in-process issuer, the vector runner, the contract gates and `db_checks`

**Target Platform**: Linux container (core's image), local compose for development and tests

**Project Type**: web application (react prototype `web/` unchanged; fastapi backend `api/`)

**Performance Goals**: tens of formulas with tens of lines; each operation a fixed number of
queries, independent of the number of lines

**Constraints**: the canon changes only as R10 and R11 say (0.3.5, not breaking); managed files of
core are not edited; every 422 for a schema-valid body carries a vector's code (core #403); no
table, column, type, key or constraint changes

**Scale/Scope**: 13 operations, 2 slices, 1 per-object rule, 6 registry entries, 1 new vector file

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/97-formula-composition-backend`, issue #97, spec with Sources | pass |
| II. Specs history, `docs/` living | `docs/roadmap.md` (US-11 done, US-12 in progress), `docs/structure.md` (the `compositions` slice, the authz rule) change in this pull request | pass |
| III. Stable identifiers | no new FR, BR or ADR; the FR and BR of the spec's Sources cited, none deprecated | pass |
| IV. Sources | SRC-02@v1 read, not touched | pass |
| V. Stages and gates | P4 item; the P5 gate counts the `x-planned` markers this story removes | pass |
| VI. One API canon | only `contracts/openapi.yaml` changes (R10, R11); no draft under `specs/097-…/contracts/` | pass |
| VII. Core-managed layers | no managed file edited (`app/core/*`, `scripts/`, `tests/contract/`) | pass |
| VIII. Decisions recorded | the PO proxy's answers (Q1–Q10) in the spec's Clarifications; no ADR | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/097-formula-composition-backend/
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
├── app/
│   ├── routes.py                    + formulas, compositions
│   ├── authz.py                     + change-draft (R5)
│   ├── invariants.py                + six entries (R11)
│   ├── common/types.py              + NamedDecimal, SharePercent, ShareSum (the canon's named decimals)
│   ├── formulas/                    models (US-10), versions (US-11), rules, schemas, repository, service, router
│   └── compositions/                rules, schemas, repository, service, router (new)
└── tests/
    ├── formula_support.py           a catalogue with limits and helpers for the formula tests
    ├── test_composition_rules.py    total, q.s., limit check vs the prototype (US1, US2)
    ├── test_formulas_api.py         create, list, read, marketing view, variants, product type (US1, US3, US4, US5)
    ├── test_compositions_api.py     phases, lines, order, q.s., check, refusals (US1, US2, US5)
    └── test_authz.py                + change-draft
contracts/openapi.yaml                0.3.5
tests/vectors/formula-name.json
docs/structure.md, docs/roadmap.md
```

**Structure Decision**: R1 – one slice per canon tag; the models stay where US-10 put them.

## Complexity Tracking

No violation.

## Stack react (`web/`)

Not affected – the prototype stays on mocks until T-08 and T-12.

## Stack fastapi (`api/`)

- **Contract**: `GET|POST /v1/formulas` `listFormulas` (200, 401, 403; `Formula.Viewer`),
  `createFormula` (201, 401, 403, 409, 422; `Formula.Author`); `GET /v1/formulas/{formulaId}`
  `getFormula` (`Formula.Viewer`); `POST …/variants` `startVariant`; `PATCH
  /v1/formula-versions/{formulaVersionId}` `updateFormulaVersion`; `GET …/composition`
  `getComposition` (`Formula.Reader`); `POST …/phases` `addPhase`; `PATCH|DELETE
  /v1/phases/{phaseId}`; `POST …/formula-lines` `addFormulaLine`; `PUT|DELETE
  /v1/formula-lines/{formulaLineId}`; `POST …/move` `moveFormulaLine` (writes `Formula.Author`).
  `x-planned` removed; 0.3.5 with `formula-name`, the 409 codes in the descriptions and the
  named components of R10.
- **Domain slice**: `api/app/formulas/`, `api/app/compositions/`; routers in `api/app/routes.py`;
  the rule `change-draft` in `api/app/authz.py`.
- **Data**: no model change; no migration.
- **Invariants**: registry entries of R11; vector `formula-name.json` (new); the five vectors of
  T-09 lose their "only planned operations" exemption.
- **Checks**: `uv run ruff check`, `ruff format --check`, `mypy`, `lint-imports`, `pytest`,
  `python -m scripts.db_checks`, `python -m scripts.gates all` (in `api/`); the repository's
  `check_*` scripts (AGENTS.md).
