# Implementation Plan: Signed-in user and the ingredient dictionary with limits on the backend

**Branch**: `feat/90-ingredient-dictionary-backend` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/090-ingredient-dictionary-backend/spec.md`

## Summary

US-10 builds the first eleven operations of the canon on the `fastapi` stack: `getCurrentUser`
and the ingredient dictionary (`listIngredients`, `createIngredient`, `getIngredient`,
`renameIngredient`, `deleteIngredient`, `listLimitChanges`, `saveLimit`, `deleteLimit`,
`verifyLimit`, `previewLimitImpact`). As the first story on the database it writes the baseline
migration, a migration naming the System user, and a typed model of every table of
`docs/generated/schema.sql`. The refusals of `share`, `limit-form` and `verification-date` (and the
blank-text rule of Q9) carry the vectors' codes; the BR-16 compliance rule is built once for the
preview and US-12's flag (research R8).

## Technical Context

**Language/Version**: Python 3.14 (`api/.python-version`), OpenAPI 3.1 YAML (the canon)

**Primary Dependencies**: FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, pg8000 (core's `fastapi`
stack, v0.3.4); `tzdata` added as a direct dependency (research R5)

**Storage**: PostgreSQL 16 (`api/compose.yaml`), schema from `docs/generated/schema.sql`

**Testing**: pytest – unit tests of the rules without a database, endpoint and repository tests
marked `db` with the in-process issuer; the vector runner; the contract gates and `db_checks`

**Target Platform**: Linux container (core's image), local compose for development and tests

**Project Type**: web application (react prototype `web/` unchanged; fastapi backend `api/`)

**Performance Goals**: the dictionary holds tens to a few hundred ingredients; each operation a
handful of queries

**Constraints**: the canon is fixed except for the `x-planned` markers, Q9's `x-invariants`, the
named components `EffectiveLimitCondition` and `IngredientRawMaterial` (research R13) and the
descriptions of the 409 codes (0.3.3, not breaking); managed files of core are not edited; every
422 for a schema-valid body carries a vector's code (core #403), except core's own 422
`text_invalid` for a text with NUL, a core-side issue fixed in core T-58 (research R14)

**Scale/Scope**: 11 operations, 16 models in 4 slices, 2 migrations, 3–5 registry entries

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/90-ingredient-dictionary-backend`, issue #90, spec with Sources | pass |
| II. Specs history, `docs/` living | `docs/roadmap.md` (T-09 done, US-10 in progress), `docs/structure.md` (the slices of `api/app/`) change in this pull request | pass |
| III. Stable identifiers | no new FR, BR or ADR; FR-20, FR-28, FR-37, FR-39, NFR-02, BR-04, BR-05, BR-08, BR-16, BR-21, BR-23, BR-27 cited, none deprecated | pass |
| IV. Sources | no source material touched | pass |
| V. Stages and gates | P4 item; the P5 gate counts the `x-planned` markers this story removes | pass |
| VI. One API canon | only `contracts/openapi.yaml` changes (markers, version, Q9's `x-invariants`, two named components of the same shape, the 409 codes' descriptions); no operation shape changes, so no draft under `specs/090-…/contracts/` | pass |
| VII. Core-managed layers | no managed file edited (`app/core/*` managed modules, `scripts/`, `tests/contract/`); `tzdata` added to the product's `pyproject.toml` | pass |
| VIII. Decisions recorded | the product owner's answers (Q1–Q9) in the spec's Clarifications; core candidate `Principal.name` reported to the coordinator; no ADR | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/090-ingredient-dictionary-backend/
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
├── pyproject.toml, uv.lock          + tzdata
├── migrations/versions/
│   ├── 0001_baseline.py             scripts.baseline_migration (frozen schema.sql + System seed)
│   └── 0002_system_user_name.py     user_name 'System'
├── app/
│   ├── routes.py                    includes accounts and ingredients
│   ├── invariants.py                share, limit-form, verification-date (+ Q9)
│   ├── common/                      types.py: JsonDate, today() in Europe/Warsaw
│   ├── accounts/                    models (UserAccount), repository, service (ensure, current
│   │                                user), schemas (CurrentUser, UserRef), router (/v1/me)
│   ├── ingredients/                 models (Ingredient, IngredientLimit, LimitChange), limits.py
│   │                                (BR-05 rules), repository, service, schemas, router
│   ├── raw_materials/               models (RawMaterial, Composition) only (US-11 builds the rest)
│   ├── formulas/                    models of the ten formula tables only (US-12 builds the rest)
│   └── compliance/                  rules.py (BR-16, ingredient totals), repository, service
└── tests/
    ├── test_ingredient_limits.py    effective limit, verification state (unit)
    ├── test_compliance_rules.py     BR-16 and totals (unit)
    ├── test_accounts_api.py         /me, account creation (db)
    ├── test_ingredients_api.py      dictionary, limits, history, refusals with vector codes (db)
    └── test_limit_impact_api.py     preview with seeded approved versions (db)
contracts/openapi.yaml                0.3.3
tests/vectors/                        (+ Q9's vector files)
docs/structure.md, docs/roadmap.md
```

**Structure Decision**: one slice per owner of tables (research R10); `compliance` has no router
because its operation is the preview of `ingredients` and later the formula reads of US-12.

## Complexity Tracking

No violation.

## Stack react (`web/`)

Not affected – the prototype stays on mocks until T-08 and T-12.

## Stack fastapi (`api/`)

- **Contract**: `GET /v1/me` `getCurrentUser` (200, 401, 403); `GET /v1/ingredients`
  `listIngredients` (200, 401, 403); `POST /v1/ingredients` `createIngredient` (201, 401, 403, 409,
  422); `GET|PUT|DELETE /v1/ingredients/{ingredientId}` `getIngredient` (200, 401, 403, 404, 422),
  `renameIngredient` (200, 401, 403, 404, 409, 422), `deleteIngredient` (204, 401, 403, 404, 409,
  422); `GET …/limit-changes` `listLimitChanges` (200, 401, 403, 404, 422);
  `PUT|DELETE …/limits/{limitKindCode}/{productTypeCode}` `saveLimit`, `deleteLimit` (200, 401,
  403, 404, 422); `POST …/verification` `verifyLimit` (200, 401, 403, 404, 422); `POST …/impact`
  `previewLimitImpact` (200, 401, 403, 404, 422). Roles: `Formula.Viewer` (`/me`),
  `Ingredient.Reader` (reads), `Ingredient.Editor` (writes, preview). `x-planned` removed; 0.3.3.
- **Domain slice**: `api/app/accounts/`, `api/app/ingredients/` (five modules each),
  `api/app/compliance/` (rules, repository, service), models only in `api/app/raw_materials/`
  and `api/app/formulas/`; routers included in `api/app/routes.py`.
- **Data**: no model change; `0001_baseline.py` from `scripts.baseline_migration`, `0002` for the
  System user's name (data only).
- **Upstreams**: none.
- **Tests**: unit tests of `limits.py` and `compliance/rules.py`; `db` endpoint tests per user
  story asserting statuses, bodies, history and the vectors' codes at their pointers (422) and the
  problem codes (404, 409); the vector runner with the registry entries; gates and `db_checks`.
- **Checks**: `uv run ruff check --ignore-noqa .`, `uv run ruff format --check .`, `uv run mypy`,
  `uv run lint-imports`, `uv run pytest`, `uv run python -m scripts.db_checks`,
  `uv run python -m scripts.gates all` in `api/` (CI `API lint`, `API test`, `API database`).
