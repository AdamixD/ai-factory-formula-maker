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
7. The formula sheet data (US2): in `contracts/openapi.yaml`, `SheetLine` requires
   `rawMaterialCode`, `tradeName`, `inciNames`, `share`, `qs`, `mass`, and `FormulaSheet`
   requires the number, name, version number, product type, batch size, `supersededBy`, phases,
   `totalShare`, `totalMass`, deviations, `approvedBy` and `approvedAt` (FR-38, AC US2/1);
   `getFormulaSheet` answers 409 for a version that was never approved (BR-20, AC US2/2) and 403
   for a role without the right (FR-20, AC US2/3):
   ```bash
   scripts/speckit-python -c "import yaml; s=yaml.safe_load(open('contracts/openapi.yaml'))['components']['schemas']; print(s['SheetLine']['required'], s['FormulaSheet']['required'])"
   ```
8. Roles from the directory (US3): `docs/data-model.md` has no role table and every person column
   is a foreign key to `user_account`; `CurrentUser.roles` is an array of roles (AC US3/1); the
   approver and every person in a record are `UserRef` names from `user_account` (AC US3/2);
   `approveFormulaVersion` answers 403 for an editor whatever roles they hold (BR-09, AC US3/3);
   no operation signs in or manages users.
9. The documents agree (US4): BR-04 and BR-16 speak of the ingredient total, which the glossary defines, and FR-31 is unchanged (AC US4/1);
   every row of the domain model's Relationships table has its line in the diagram with the same
   label and cardinalities (AC US4/2); FR-25 is `deprecated (→ FR-37)` (AC US4/3).

## Results (2026-12-05, before the review round 2)

| Step | Result |
|---|---|
| 1 | `Data model: ok (16 tables, 35 relationships)` |
| 2 | the DDL loaded into `postgres:16-alpine` with no error; 16 tables |
| 3 | `contracts/openapi.yaml: OK`; `[ok] Contract` |
| 4 | `[ok]` for document IDs, sources and roadmap |
| 5 | research R8: 16 differences, each decided |
| 7 | `SheetLine` and `FormulaSheet` require every field FR-38 lists; `getFormulaSheet` has 403 and 409 |
| 8 | no role table; `CurrentUser.roles` is an array; `approveFormulaVersion` has 403; no sign-in or user operations |
| 9 | BR-04 and BR-16 use "ingredient total", the glossary defines it, FR-31 unchanged; the diagram and the Relationships table agree (variant-source label, reserved formula number `\|o--\|\|`, phases `0..n`); FR-25 deprecated (→ FR-37) |
