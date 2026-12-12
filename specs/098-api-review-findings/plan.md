# Implementation Plan: The backend's deferred review findings before P5

**Branch**: `refactor/98-api-review-findings` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/098-api-review-findings/spec.md`

## Summary

Four small code changes in `api/` close #98 R2-4–R2-6 and #87 R2-2 without changing behaviour, the contract or the data model (spec FR-001–FR-005). The decisions are in [research.md](research.md); the checks in [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: Python 3.14
**Primary Dependencies**: FastAPI, Pydantic 2, SQLAlchemy 2 (docs/tech.md)
**Storage**: PostgreSQL 16 – not changed
**Testing**: pytest against PostgreSQL and the local issuer (compose), the contract gates, the database checks
**Target Platform**: Linux container (the API image)
**Project Type**: web service (`api/`) with a web client (`web/`, not affected)
**Performance Goals**: creating a formula reads one number instead of every number (#98 R2-5); no other change
**Constraints**: the exported OpenAPI must not change (gate 1); mypy strict
**Scale/Scope**: five files in `api/`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | branch `refactor/98-api-review-findings` from `develop`; spec, plan, tasks; Sources filled | pass |
| II. Specs Are History | no behaviour changes, so no `docs/` file changes; `docs/tech.md` and `docs/structure.md` stay true | pass |
| III. Stable Identifiers | no new or changed ID; cites #98, #87 and core ADR-0054 | pass |
| IV. Sources Are Evidence | no source material used | pass |
| V. Stages and Gates | closes findings of the gate `deferred-findings` (P4 → P5); no roadmap change | pass |
| VI. One API Canon | `contracts/openapi.yaml` unchanged; gate 1 proves the code still matches it | pass |
| VII. Core-Managed and Local Layers | no managed file changed (`api/app/core/` untouched) | pass |
| VIII. Decisions Recorded | no architectural decision; English; commits with `Co-Authored-By` | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/098-api-review-findings/
├── plan.md              # this file
├── research.md          # Phase 0: R1–R3
├── quickstart.md        # Phase 1: the checks
├── checklists/requirements.md
├── review.md            # af-code-review rounds
└── tasks.md             # /speckit-tasks
```

No `data-model.md` and no `contracts/`: the data model and the contract do not change.

### Source Code (repository root)

```text
api/app/formulas/schemas.py      # FormulaStatus, DeviationStatus; TypeAdapters for the three codes (R1)
api/app/formulas/service.py      # typed codes; the one-number check (R2)
api/app/formulas/repository.py   # numbers_equal_to replaces numbers (R2)
api/app/common/types.py          # NamedDecimal reuses the parent's serialiser; comment (R3)
api/tests/test_personas.py       # stack personas hold no formula-maker role
```

**Structure Decision**: the existing formulas slice and the shared types module of `api/` (docs/structure.md, "Stack fastapi"); no new module.

## Complexity Tracking

None.

## Stack react (`web/`)

Not affected – the change is inside `api/` and the contract does not change.

## Stack fastapi (`api/`)

- **Contract**: no operation changes; `getFormula`, `listFormulas`, the version events and deviations keep their schemas (the Literal types keep their inline enums, R1).
- **Domain slice**: `api/app/formulas/` – `schemas.py` (Literal aliases and their adapters), `service.py` (uses them, and the one-number check), `repository.py` (`numbers_equal_to`); `api/app/common/types.py` (`NamedDecimal`).
- **Data**: no table, column or migration changes.
- **Upstreams**: none.
- **Tests**: the persona test gains its assertion (#87 R2-2); the endpoint tests of `formula-number-taken`, `formulaStatusCode`, `versionEventTypeCode` and `deviationStatusCode` cover the rest.
- **Checks**: `uv run ruff check --ignore-noqa .`, `uv run ruff format --check .`, `uv run mypy`, `uv run lint-imports`, `uv run pytest`, `uv run python -m scripts.db_checks`, `uv run python -m scripts.gates all` in `api/`.
