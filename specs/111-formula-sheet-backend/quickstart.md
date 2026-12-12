# Quickstart: Formula sheet through report-service, batch scaling and the marketing INCI list, on the backend

How to prove US-14 works. The tests are the proof; the manual steps show it locally.

## Prerequisites

- `api/`: `uv sync`, `cp .env.example .env` (set `DB_PASSWORD`), `docker compose -f compose.yaml up -d --wait db idp`.
- report-service is not deployed (its T-05). The tests and gate 3 use fakes of its contract; a
  manual export needs a local report-service on `REPORT_SERVICE_URL` (its `api/compose.yaml`) and the
  service's own client key (`uv run python -m scripts.dev_token --new-client-key .env`).

## Automated checks (in `api/`)

```bash
uv run pytest tests/test_output_rules.py            # masses at 1 g, 5 kg, 10 kg, 10.0001 kg, 1 000 kg; INCI order; card; deviation text
uv run pytest -m db tests/test_formula_sheet_api.py tests/test_inci_list_api.py tests/test_formula_sheet_export_api.py
uv run pytest tests/test_report_service_client.py   # the client over MockTransport, token from the in-process issuer
uv run pytest tests/test_invariants.py              # batch-size and export-batch-size against the registry
uv run python -m scripts.gates all                  # gate 1 (structure), gate 3 (behaviour, with the fake of overrides.py)
uv run python -m scripts.db_checks
```

Expected: all pass; `grep -c "x-planned" ../contracts/openapi.yaml` prints 0 (SC-006).

In `web/`: `npm test -- src/domain/invariants.test.ts` passes with the new vector.

At the repository root: `python3 scripts/ci/check_upstreams.py` prints ok for `contracts/upstreams.yaml`.

## Manual walk-through (local)

1. Token of a technologist: `uv run python -m scripts.dev_token technologist`.
2. Read the sheet of the initial data's approved version for 5 kg:
   `GET /v1/formula-versions/<id>/formula-sheet?batchSizeGramQty=5000` → 200; the masses add up to
   5000.0 g with water q.s. at its computed share (US1).
3. With a marketing token: the same request → 403; `GET …/inci-list` → 200, names only (US3).
4. Export: `POST …/formula-sheet/export` with `{"batchSizeGramQty": "5000"}` → 200
   `application/pdf` when report-service runs; with report-service stopped → 502 (US2).
5. Export for 1 g: → 409 `batch-mass-zero` naming the raw material; `"0.5"` → 422
   `export-batch-size-format`.

## What the database shows afterwards

No row more than before any export (SC-004): `SELECT count(*)` of every table is unchanged.
