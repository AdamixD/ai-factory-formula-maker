# Quickstart: approval, deviations, take-over, discard and copy, on the backend

## Prerequisites

`api/.env` from `api/.env.example` (git-ignored), Docker, `uv`.

```bash
cd api && docker compose -f compose.yaml up -d --wait db idp
```

## Validate

```bash
cd api && uv run pytest tests/test_approval_rules.py tests/test_authz.py tests/test_approvals_api.py tests/test_deviations_api.py tests/test_drafts_api.py tests/test_formulas_api.py tests/test_compositions_api.py tests/test_invariants.py
```

Expected: every scenario of the spec's user stories passes. Nobody who edited a version approves
it or decides its deviations. After an approval, exactly one version is in force and every other
variant of its number is not selected.

```bash
cd api && uv run python -m scripts.gates all
```

Expected: these gates pass:
- gate 1: the app's OpenAPI equals the canon 0.4.0;
- gate 2: no `x-planned: US-13` is left; US-14's remain;
- gate 3: Schemathesis; every 409 carries a code the operation's `x-invariants` or
  `x-preconditions` name.

## By hand (optional)

With tokens of the local issuer (`uv run python -m scripts.dev_token`):
- **technologist**:
  1. create KN-08 with Aqua q.s.;
  2. `POST /v1/formula-versions/{id}/submit`: 200, `submitted`.
- **senior technologist**, not an editor:
  - `POST …/approve {"acknowledgedIngredientIds": []}`: 200, `approved`;
  - the same as the technologist: 403.

## Clean up

```bash
cd api && docker compose -f compose.yaml down --volumes
```
