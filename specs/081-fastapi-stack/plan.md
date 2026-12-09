# Implementation Plan: The fastapi stack with the identity provider manifest and planned operations

**Branch**: `feat/81-fastapi-stack` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/081-fastapi-stack/spec.md`

## Summary

Add core v0.3.4's `fastapi` stack to formula-maker with `factory_stack.py add fastapi` from a
core checkout at the lock's tag, then make the product's part of it fit: the user account of the
data model takes core's subject column and an empty name and last sign-in (a model change,
`af-derive-model`) so that the stack's baseline migration and its "System" user fit (US-10
writes the migration with the models, research R7), `app/core/db.py` naming `user_account`, `contracts/idp.yaml` with the nine roles of ADR-0002, the local personas of the
five business roles, and `x-planned` on the 41 operations of the canon (0.3.1). No operation is
built.

## Technical Context

**Language/Version**: Python 3.14 (stack `fastapi`, `api/.python-version`), uv; the repository's
scripts with the system Python 3.

**Primary Dependencies**: FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, pg8000, joserfc, Authlib,
httpx2 – exact versions from core's `api/uv.lock` (v0.3.4); no dependency is added.

**Storage**: PostgreSQL 16 (managed `api/compose.yaml`, service `db`), schema from
`docs/generated/schema.sql`.

**Testing**: pytest (`db` marker for the database tests), the contract gates
`scripts.gates all`, `scripts.db_checks` (schema comparison, `alembic check`, Squawk).

**Target Platform**: Linux container (managed `api/Dockerfile`); macOS for local development.

**Project Type**: web service (`api/`) beside the prototype (`web/`).

**Performance Goals**: none in this task (no operation is built).

**Constraints**: managed files never changed by hand (constitution VII); the canon unchanged
except `x-planned` and its version (VI); the generated schema only from `docs/data-model.md`
(GR-DATA-012).

**Scale/Scope**: 41 operations marked, 1 table changed (3 columns), 0 migrations (US-10), 1 manifest, 1
persona file.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/81-fastapi-stack`, issue #81, spec with Sources | pass |
| II. Specs history, `docs/` living | `docs/tech.md`, `docs/structure.md` (stack sections from core), `docs/data-model.md`, the generated model, `docs/GLOSSARY.md`, `docs/roadmap.md` change in this pull request | pass |
| III. Stable identifiers | no new ID; FR-20, NFR-02, ADR-0002 cited | pass |
| IV. Sources | no source material touched | pass |
| V. Stages and gates | roadmap through `af-roadmap` rules (T-10 done, T-11 in progress, T-09 ready); P5 gate needs every `x-planned` gone, which US-10…US-14 do | pass |
| VI. One API canon | only `contracts/openapi.yaml` changes (`x-planned`, 0.3.1); `contracts/idp.yaml` is a manifest, not an OpenAPI document; no draft under `specs/081-fastapi-stack/contracts/` because no operation's shape changes | pass |
| VII. Core-managed layers | the managed files and the stack's template come only from `factory_stack.py add`; the product edits only template files it owns (`api/app/core/db.py`, `api/idp/local.json`) | pass |
| VIII. Decisions recorded | the product owner's answers in the spec's Clarifications; no new ADR (the model change is within ADR-0002's user account; the baseline's move to US-10 follows core's `af-fastapi`, research R7; the directory groups sit in each role's description because the manifest schema's `members` names only users or applications, which keeps ADR-0002's mapping, research R3) | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/081-fastapi-stack/
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md            # /speckit-tasks
```

### Source Code (repository root)

```text
api/                          # new: stack fastapi (template + managed files of core v0.3.4)
├── app/core/db.py            # product's: USER_TABLE = "user_account"
├── idp/local.json            # product's: personas
└── …                         # as core writes it
compose.yaml, .env.example    # new: glue of [ui, api] from core
.github/workflows/fastapi.yml # new, managed
.claude/, .factory/, .specify/ # updated by the add (product sync's apply)
contracts/
├── openapi.yaml              # x-planned on 41 operations, 0.3.1
└── idp.yaml                  # new
docs/
├── data-model.md             # user_account: subject_id, nullable user_name, last_sign_in_ts
├── generated/                # regenerated (schema.sql, data-model package, diagrams)
├── GLOSSARY.md               # user account names the System user
├── tech.md, structure.md     # stack sections appended by the add
├── runbooks/local-development.md, runbooks/idp-compatibility-matrix.md  # new from core
└── roadmap.md                # first commit of the branch
```

**Structure Decision**: the stack's own layout (`docs/structure.md`, "Stack fastapi") in `api/`;
nothing in `web/` changes.

## Stack react (`web/`)

Not affected – the prototype stays on mocks; aligning it with the contract is T-08.

## Stack fastapi (`api/`)

- **Contract**: no operation is implemented; all 41 operations of `contracts/openapi.yaml` get
  `x-planned: <item>` (research R5), version 0.3.1 with a "Changes from 0.3.0" row. Gates 1 and 3
  leave them out; the canon test of gate 3 is skipped while every operation is planned (core
  #396).
- **Domain slice**: none; `api/app/routes.py` stays with the empty `v1` router.
- **Data**: `docs/data-model.md` changes `user_account` (research R2); `app/core/db.py` sets
  `USER_TABLE = "user_account"` (`AUDIT_PREFIX` stays `audit`). The baseline migration is
  proved by a dry run and left to US-10 with the models (research R7). No data exists, so no
  expand/contract and no narrowing check.
- **Upstreams**: none in this task; report-service comes with US-14 (no
  `contracts/upstreams.yaml`).
- **Tests**: the stack's tests as core writes them; `tests/test_audit.py` checks the user table
  against `model.json`; `tests/test_idp_manifest.py` checks `contracts/idp.yaml`; the product's
  `tests/test_product_baseline.py` (the baseline script on formula-maker's model, and with `db`
  the one System row) and `tests/test_personas.py` (the personas against ADR-0002 and the
  manifest).
- **Checks**: `uv run ruff check --ignore-noqa .`, `uv run ruff format --check .`, `uv run mypy`,
  `uv run lint-imports`, `uv run python -m scripts.check_licenses`, `uv run pytest`,
  `OIDC_SMOKE=1 uv run pytest tests/test_oidc_smoke.py`, `uv run python -m scripts.db_checks`,
  `uv run python -m scripts.gates all`, the image build and `scripts.image_smoke` in `api/` (CI
  `API lint`, `API test`, `API database`, `API image`).

## Complexity Tracking

None.
