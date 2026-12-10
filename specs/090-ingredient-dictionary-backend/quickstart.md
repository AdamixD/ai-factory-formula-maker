# Quickstart: Signed-in user and the ingredient dictionary with limits on the backend

## Prerequisites

- Docker, `uv`; in `api/` a git-ignored `.env` from `.env.example` with a compose project name of
  your own (`COMPOSE_PROJECT_NAME`) and free `DB_PORT`/`IDP_PORT`.

## Run the checks

```bash
cd api
docker compose -f compose.yaml up -d --wait db idp
uv run ruff check --ignore-noqa . && uv run ruff format --check . && uv run mypy && uv run lint-imports
uv run pytest                              # unit, db, vectors
uv run python -m scripts.db_checks         # one head, models = migrations, Squawk, = schema.sql
uv run python -m scripts.gates all         # gates 1–3 against contracts/openapi.yaml
docker compose -f compose.yaml down --volumes
```

Expected: everything passes; `gates all` no longer reports the eleven US-10 operations as planned.

## Try it by hand

```bash
uv run uvicorn app.main:app --port 8000 &
TOKEN=$(uv run python -m scripts.dev_token regulatory)
curl -s -H "Authorization: Bearer $TOKEN" localhost:8000/v1/me
curl -s -X POST -H "Authorization: Bearer $TOKEN" -H 'Content-Type: application/json' \
  -d '{"inciName":"Phenoxyethanol"}' localhost:8000/v1/ingredients
```

Then save `PUT /v1/ingredients/<id>/limits/legal/leave_on` with
`{"limitFormCode":"number","maxSharePct":"1","sourceDesc":"Annex V","verificationDate":"<today>"}`,
verify it (`POST …/verification`), read `…/limit-changes`, and send a broken form
(`"maxSharePct":"0"`) to see `errors[0].code` `share-not-positive` at `/maxSharePct`.

The scenarios of the spec's user stories are the `db` tests `api/tests/test_*_api.py`.
