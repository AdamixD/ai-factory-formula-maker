# Data model: Signed-in user and the ingredient dictionary with limits on the backend

No change of `docs/data-model.md` or `docs/generated/schema.sql`. This story maps the existing
tables to models and the canon's schemas.

## Tables and their slices

| Slice | Tables | Written by US-10 |
|---|---|---|
| `accounts` | `user_account` | yes: the caller's account (research R1), `0002` the System name |
| `ingredients` | `ingredient`, `ingredient_limit`, `limit_change` | yes |
| `raw_materials` | `raw_material`, `composition` | no (read: raw material count, `rawMaterials`, in use) |
| `formulas` | `formula`, `reserved_formula_num`, `formula_version`, `formula_version_editor`, `phase`, `formula_line`, `applied_limit`, `deviation`, `warning_acknowledgement`, `version_event` | no (read by the compliance rule) |

## Mapping to the canon

| Canon | From |
|---|---|
| `CurrentUser` `id`, `userName`, `roles` | `user_account.user_account_uid`, `user_name`; the token's roles in `Role` order (R2) |
| `UserRef` | `user_account` of `changed_by_user_account_key` |
| `IngredientSummary` `id`, `inciName` | `ingredient.ingredient_uid`, `inci_name` |
| `IngredientSummary` `leaveOn`, `rinseOff` | `effective_limit(limits, …)` (R7) |
| `IngredientSummary` `verificationDate`, `toVerify` | `oldest_verification(limits)`, `to_verify(limits)` |
| `IngredientSummary` `rawMaterialCount` | count of `composition` rows of the ingredient |
| `Ingredient` `limits[]` | `ingredient_limit` rows: legal before internal, leave-on before rinse-off |
| `Ingredient` `changedBy`, `lastChangeTs` | `ingredient.changed_by_user_account_key`, `last_change_ts` |
| `Ingredient` `rawMaterials[]` | `composition` → `raw_material` (`raw_material_uid`, `raw_material_code`, `trade_name`, `raw_material_status_code`), by code |
| `Limit` | `ingredient_limit` (`limit_kind_code`, `product_type_code`, `limit_form_code`, `max_share_pct`, `condition_desc`, `source_desc`, `verification_date`, changed by, `last_change_ts`) |
| `LimitChange` | `limit_change` (`limit_change_uid`, the previous and new form, `source_desc`, `verification_date`, changed by, `change_ts`), newest first |
| `AffectedVersion` | `formula.formula_uid`, `formula_num`, `formula_version.version_seq_num`, ordered by `formula_num` |

## Writes

| Operation | `ingredient` | `ingredient_limit` | `limit_change` |
|---|---|---|---|
| createIngredient | insert (trimmed name, changed by, now) | – | – |
| renameIngredient | update name, changed by, now | – | – |
| deleteIngredient | delete (limits and changes cascade, BR-27) | cascade | cascade |
| saveLimit | changed by, now | upsert the form, source, date, changed by, now | `saved`, previous form or null, new form, source, date |
| verifyLimit | changed by, now | `verification_date` today, changed by, now | `verified`, previous = new = the form, source, today |
| deleteLimit | changed by, now | delete | `removed`, previous form, new null, the removed source and date |

Every write first ensures the caller's account (R1); the audit columns come from core's session.

## Validation (refusals before any write)

| Rule | Where | Code (pointer) |
|---|---|---|
| `share` | `LimitForm.maxSharePct` (`PositiveSharePercent`) | `share-format`, `share-not-positive`, `share-above-hundred` (`/maxSharePct`) |
| `limit-form` | `LimitForm` | `limit-value-missing`, `limit-value-not-allowed` (`/maxSharePct`); `limit-condition-missing`, `limit-condition-not-allowed` (`/conditionDesc`) |
| `verification-date` | `LimitInput.verificationDate` | `verification-date-in-future` (`/verificationDate`) |
| `inci-name` | `IngredientInput.inciName` (`InciName`) | `inci-name-blank` (`/inciName`) |
| `limit-source` | `LimitInput.sourceDesc` (`SourceDesc`) | `limit-source-blank` (`/sourceDesc`) |
| name taken, in use | service | 409 `ingredient-name-taken`, `ingredient-in-use` |
| unknown ingredient, limit | service | 404 `ingredient-not-found`, `limit-not-found` |
