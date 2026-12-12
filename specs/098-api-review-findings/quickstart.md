# Quickstart: checking the backend's deferred review findings

Prerequisites: `api/.env` from `api/.env.example`, and the database and local issuer of `api/compose.yaml` running (`docker compose up -d db idp` in `api/`).

In `api/`:

1. `uv run ruff check --ignore-noqa . && uv run ruff format --check . && uv run mypy && uv run lint-imports` – all pass; no `cast(Any` left in `app/formulas/service.py`.
2. `uv run pytest tests/test_personas.py` – passes; it fails if `viewer` or `service` in `idp/local.json` gains a formula-maker role (spec AC US1/3).
3. `uv run pytest tests/test_formulas_api.py tests/test_compositions_api.py` – a taken number still answers 409 `formula-number-taken`; shares still serialise as strings (AC US1/1, US1/2).
4. `uv run pytest` – the full suite passes.
5. `uv run python -m scripts.db_checks && uv run python -m scripts.gates all` – pass; gate 1 shows the exported OpenAPI equals the canon (FR-005).
