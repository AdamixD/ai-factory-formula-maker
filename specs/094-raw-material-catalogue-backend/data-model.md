# Data Model: Raw material catalogue with inactive raw materials and the initial load, on the backend

No table, column, type, key or constraint changes: the tables are those of `docs/data-model.md`
(`raw_material`, `composition`, `ingredient`, `ingredient_limit`, `limit_change`) and their models
from US-10. What this story adds:

## Wording (Q10, research R7)

| Place | From | To |
|---|---|---|
| `raw_material.changed_by_user_account_key` | "…; null after the initial load." | "…; the System user for the initial load." |
| `ingredient.changed_by_user_account_key` | "…; null after the initial load." | "…; the System user for the initial load." |
| `ingredient_limit.changed_by_user_account_key` | "…; null after the initial load." | "…; the System user for the initial load." |
| `limit_change.changed_by_user_account_key` | "…; null for the initial load." | "…; the System user for the initial load." |
| domain model: user last changed raw material / ingredient / limit; user makes limit change | "none for the initial load" | "the System user for the initial load (FR-03, T-11)" |
| contract `RawMaterial.changedBy`, `LimitChange.changedBy` | "Null after/for the initial load." | "System for the initial load." |

The columns stay nullable; `docs/generated/schema.sql` changes only in these four `COMMENT ON`
lines, and `0003_initial_load` sets the same comments in the database.

## Code sequence (research R3)

`raw_material_code_seq`: a database sequence outside the logical model, created by `0003` with
`START 17`; the next code is `S-` and `nextval` padded to three digits. It implements the model's
rule "assigned by the product and never given again".

## Rules the service enforces

| Rule | Where | Refusal |
|---|---|---|
| texts trimmed, not blank (Q4) | create, update | 422 `raw-material-text-blank` at `/tradeName`, `/functionDesc`, `/supplierName` |
| ingredient exists (Q5) | create, update | 409 `ingredient-unknown` |
| composition fixed once used (BR-22, Q6) | update with another ingredient | 409 `raw-material-composition-locked` |
| deleted only when unused (BR-14, Q6) | delete | 409 `raw-material-in-use` |
| one ingredient at 100 % (BR-15) | create, update | – (the input has one ingredient) |
| unknown raw material | get, update, delete, status | 404 `raw-material-not-found` |

## State: raw material status

`active` ⇄ `inactive` through `setRawMaterialStatus`; any raw material, used or not; the same
status is not a change (Q8). New raw materials start `active`.

## Usage (research R4)

`raw_material` ← `formula_line.raw_material_key` → `phase` → `formula_version` → `formula`. Used
= at least one line. `usedIn[]`: `formulaId`, `formulaNum`, `formulaName`, `versionNames[]`
(`v<n>` approved or superseded, `v<n> <letter>` otherwise; newest first).
