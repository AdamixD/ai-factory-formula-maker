# Quickstart: Formulas, versions and variants with the draft composition, on the backend

## Prerequisites

`api/.env` from `api/.env.example` (git-ignored), Docker, `uv`.

```bash
cd api && docker compose -f compose.yaml up -d --wait db idp
```

## Validate

```bash
cd api && uv run pytest tests/test_composition_rules.py tests/test_formulas_api.py tests/test_compositions_api.py tests/test_authz.py tests/test_invariants.py
```

Expected: the rules equal the prototype's cases; every scenario of the spec's user stories passes.

```bash
cd api && uv run python -m scripts.gates all
```

Expected: gate 1 (the app's OpenAPI equals the canon), gate 2 (the planned operations), gate 3
(Schemathesis) pass, with no `x-planned: US-12` left.

## By hand (optional)

With a token of the local issuer (`uv run python -m scripts.dev_token`, persona technologist):
`POST /v1/formulas {"formulaNum": "KN-08", "formulaName": "Krem", "productTypeCode": "leave_on"}`
answers 201 with v1 A; `GET /v1/formula-versions/{id}/composition` shows phases A, B, C and the
total 0 % missing.

## Clean up

```bash
cd api && docker compose -f compose.yaml down --volumes
```
