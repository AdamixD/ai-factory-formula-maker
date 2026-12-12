# Review record: 095-catalogue-signer-required

## Round 1 – 2026-12-12 – `4d4cb80`

Axes: spec, standards, contract, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | data | docs/domain-model.md:18 | FR-001; II | The relation tables now give the four signer relations `1` at the user end, but the Mermaid `erDiagram` still draws `USER \|o--o{ LIMIT_CHANGE : makes` and `USER \|o--o{ RAW_MATERIAL / INGREDIENT / LIMIT : "last changed"` (lines 18, 22–24); the domain model contradicts itself (found by the spec and data axes). | fixed in `ae59559` |
| R1-2 | P1 | standards | web/src/domain/raw-material.ts:29 | AC US2/2; FR-005 | `RawMaterialSchema.changedBy` became non-nullable, but no test shows that it refuses a null signer; the new test covers only `IngredientSchema` and `LimitSchema` (found by the standards axis as P1 and the spec axis as P2). | fixed in `ae59559` |
| R1-3 | P3 | spec | api/tests/test_catalogue_signer_migration.py | AC US1/1 | AC US1/1 says a write without a signer is refused; the test checks it only through `information_schema` (`is_nullable = 'NO'`), with no insert or update of a NULL signer after the migration. | fixed in `ae59559` |
| R1-4 | P3 | contract | specs/095-catalogue-signer-required/plan.md:93 | – | The plan's list of affected operations is inaccurate: `listRawMaterials` and `listIngredients` answer summaries without `changedBy`, and other operations that answer `Ingredient` or `RawMaterial` are left out. | fixed in `ae59559` |
| R1-5 | P3 | standards | web/src/mocks/handlers/catalogue.test.ts:29 | – | `s003?.changedBy?.userName` (line 29) and `created.changedBy?.userName` (line 46) keep optional chaining on a `changedBy` that can no longer be null. | fixed in `ae59559` |

Verdict: blocked

## Round 2 – 2026-12-12 – `ae59559`

Axes: spec, standards, contract, data, ui

Reviewers: subagent, claude-opus-5-5

No findings.

Verdict: pass

## Round 3 – 2026-12-12 – `5ca2754`

Kind: technical – ci: CI `Document IDs` failed on `specs/095-catalogue-signer-required/spec.md:96`, which cited ADR-0054 without its `core` prefix; the citation now names core's ADR.

Scope: narrow

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

No findings.

Verdict: pass
