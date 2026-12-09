# Quickstart: validate T-11

Prerequisites: Docker, uv, Python 3; macOS also `export DYLD_FALLBACK_LIBRARY_PATH=/opt/homebrew/lib`
if a system library is needed.

```bash
# repository checks
python3 scripts/data_model_ddl.py --check
python3 scripts/ci/check_contract.py --base origin/develop
python3 scripts/ci/check_roadmap.py
python3 scripts/ci/check_spec_artifacts.py --base origin/develop --head-branch "$(git branch --show-current)"

# the stack
cd api
cp .env.example .env            # then set DB_PASSWORD; another stack running? change DB_PORT/IDP_PORT
uv sync --locked
uv run ruff check --ignore-noqa . && uv run ruff format --check . && uv run mypy && uv run lint-imports
uv run python -m scripts.check_licenses
docker compose -f compose.yaml up -d --wait db idp
uv run pytest                                   # incl. tests/test_audit.py, tests/test_idp_manifest.py
OIDC_SMOKE=1 uv run pytest tests/test_oidc_smoke.py
uv run python -m scripts.db_checks              # schema comparison: migrations == docs/generated/schema.sql
uv run python -m scripts.gates all              # 41 operations planned, none fails
docker build -f Dockerfile -t api-smoke:local ..
uv run python -m scripts.image_smoke --image api-smoke:local
docker compose -f compose.yaml down --volumes
```

Expected:

1. `uv run python -m scripts.baseline_migration` writes `migrations/versions/0001_baseline.py`
   instead of refusing; `docs/generated/schema.sql` plus its seed on a scratch database give one
   `user_account` row: key 1, subject `system`, name and last sign-in empty (spec US-2, SC-004).
   Delete the file afterwards: US-10 commits it with the models (research R7). `db_checks` prints
   the notice "no migration and no model table yet" and passes.
2. `uv run python -m scripts.dev_token regulatory` gives a token whose `roles` are those of
   research R4 (spec US-3).
3. `scripts.gates all` reports the 41 operations as planned and passes (spec US-1, SC-001).
