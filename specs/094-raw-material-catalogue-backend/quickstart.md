# Quickstart: Raw material catalogue with inactive raw materials and the initial load, on the backend

## Prerequisites

- Docker, `uv`; in `api/` a git-ignored `.env` from `.env.example` with a compose project name of
  your own (`COMPOSE_PROJECT_NAME`) and free `DB_PORT`/`IDP_PORT`.

## Run the checks

```bash
cd api
docker compose -f compose.yaml up -d --wait db idp
uv run ruff check --ignore-noqa . && uv run ruff format --check . && uv run mypy && uv run lint-imports
uv run pytest                              # unit, db, vectors, the initial load
uv run python -m scripts.db_checks         # one head, models = migrations, Squawk, = schema.sql
uv run python -m scripts.gates all         # gates 1–3 against contracts/openapi.yaml
docker compose -f compose.yaml down --volumes
```

From the repository root: `python3 scripts/ci/check_vectors.py`,
`python3 scripts/data_model_ddl.py --check`, `python3 scripts/ci/check_contract.py --base origin/develop`.

Expected: everything passes; `gates all` no longer reports the six US-11 operations as planned.

## Try it by hand

```bash
uv run python -m scripts.migrate           # or alembic upgrade head: the initial load runs once
uv run uvicorn app.main:app --port 8000 &
TOKEN=$(uv run python -m scripts.dev_token senior-technologist)
curl -s -H "Authorization: Bearer $TOKEN" localhost:8000/v1/raw-materials     # S-001 … S-016
```

Then add a raw material (`POST /v1/raw-materials` with the Glycerin ingredient's `id` from
`GET /v1/ingredients`) to get S-017, mark it inactive (`PUT …/status`
`{"rawMaterialStatusCode":"inactive"}`), and send a trade name of spaces to see
`errors[0].code` `raw-material-text-blank` at `/tradeName`.

The scenarios of the spec's user stories are the `db` tests `api/tests/test_initial_load.py` and
`api/tests/test_raw_materials_api.py`.
