# Quickstart: checking that every catalogue change has its signer

Prerequisites: `api/.env` from `api/.env.example`, and the database and local issuer of `api/compose.yaml` running; `web/node_modules` installed.

From the repository root:

1. `python3 scripts/data_model_ddl.py --check && python3 scripts/data_model_package.py --check && python3 scripts/data_model_diagram.py --check` – the generated files match the models.
2. `python3 scripts/ci/check_contract.py --base origin/develop` – the canon is valid and named by this spec.

In `api/`:

3. `uv run pytest tests/test_catalogue_signer_migration.py` – the migration refuses with a NULL signer and succeeds without one (spec AC US1/1, US1/2).
4. `uv run pytest` – the full suite passes; the catalogue answers name the System user for loaded records (AC US1/3).
5. `uv run python -m scripts.db_checks && uv run python -m scripts.gates all` – the schema comparison and the contract gates pass against 0.6.0 (AC US2/1).
6. `uv run ruff check --ignore-noqa . && uv run mypy && uv run lint-imports`.

In `web/`:

7. `npm run lint && npm run typecheck && npm test -- --maxWorkers=2` – the schemas refuse a null signer (AC US2/2) and every test passes.
