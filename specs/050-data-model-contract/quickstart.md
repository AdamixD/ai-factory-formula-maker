# Quickstart: checking the P3 data model, DDL and contract

From the repository root, on `feat/50-data-model-contract`.

1. The model and its DDL:
   ```bash
   python3 scripts/data_model_ddl.py --check
   ```
   Expected: `Data model: ok (16 tables, 35 relationships)`.
2. The DDL loads into PostgreSQL 16 (Docker):
   ```bash
   docker run --rm -d --name fm-pg -e POSTGRES_PASSWORD=pg postgres:16-alpine
   docker exec -i fm-pg psql -U postgres -v ON_ERROR_STOP=1 -q < docs/generated/schema.sql
   docker rm -f fm-pg
   ```
   Expected: no output from `psql` (no error); 16 tables in schema `public`.
3. The contract:
   ```bash
   uvx --from 'openapi-spec-validator==0.9.0' openapi-spec-validator contracts/openapi.yaml
   python3 scripts/ci/check_contract.py --base origin/develop
   ```
   Expected: `contracts/openapi.yaml: OK` and `[ok] Contract`.
4. The documents: `python3 scripts/ci/check_doc_ids.py`, `check_sources.py`,
   `check_roadmap.py` pass; the register shows FR-25 and FR-19 deprecated in favour of FR-37 and
   FR-38 with CR-006 and CR-007.
5. The prototype comparison: research R8 lists every difference with its decision.
6. Data architects: in erwin Data Modeler, Reverse Engineer (Logical/Physical, PostgreSQL) from
   `docs/generated/schema.sql`; table and column comments carry the logical names, meanings,
   classes and rules.
