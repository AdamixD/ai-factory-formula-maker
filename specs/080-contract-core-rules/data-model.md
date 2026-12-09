# Data model: Contract 0.3.0 in core's contract rules

No table, column or property of `docs/data-model.md` changes. This file lists what changes in the
contract: each operation's application role, and the changed schemas and responses.

## Application roles (scopes of `oauth2`, ADR-0002)

| Role | Description in the scheme | Directory groups (ADR-0002, `contracts/idp.yaml` in T-11) |
|---|---|---|
| `Formula.Viewer` | See the signed-in user, the formulas, the versions a role may see and the marketing INCI list. | all five |
| `Formula.Reader` | See drafts, compositions and work history, and export formula sheets. | all but marketing viewer |
| `Formula.Author` | Create and copy formulas, start variants and edit, submit, withdraw, take over and discard drafts, and request deviations. | technologist, senior technologist |
| `Formula.Reviewer` | Approve or return submitted versions. | senior technologist, head of R&D |
| `Deviation.Decider` | Accept or reject deviation requests. | head of R&D |
| `RawMaterial.Reader` | See the raw material catalogue. | all but marketing viewer |
| `RawMaterial.Editor` | Create, change, delete, activate and deactivate raw materials. | senior technologist |
| `Ingredient.Reader` | See the ingredient dictionary, its limits and their history. | all but marketing viewer |
| `Ingredient.Editor` | Create, rename and delete ingredients, and save, remove, verify and preview limits. | regulatory |

## Operations

`422` is listed on every operation that takes a body or a parameter (all but `getCurrentUser`,
`listFormulas`, `listRawMaterials` and `listIngredients`).

| Path (0.3.0) | Method | operationId | Role | Prototype right (FR-20) |
|---|---|---|---|---|
| `/v1/me` | get | getCurrentUser | Formula.Viewer | signed in |
| `/v1/formulas` | get | listFormulas | Formula.Viewer | formulas.view |
| `/v1/formulas` | post | createFormula | Formula.Author | formulas.edit |
| `/v1/formulas/{formulaId}` | get | getFormula | Formula.Viewer | formulas.view (work: formulas.viewWork) |
| `/v1/formulas/{formulaId}/variants` | post | startVariant | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}` | patch | updateFormulaVersion | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/composition` | get | getComposition | Formula.Reader | formulas.viewWork |
| `/v1/formula-versions/{formulaVersionId}/phases` | post | addPhase | Formula.Author | formulas.edit |
| `/v1/phases/{phaseId}` | patch | updatePhase | Formula.Author | formulas.edit |
| `/v1/phases/{phaseId}` | delete | deletePhase | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/formula-lines` | post | addFormulaLine | Formula.Author | formulas.edit |
| `/v1/formula-lines/{formulaLineId}` | put | updateFormulaLine | Formula.Author | formulas.edit |
| `/v1/formula-lines/{formulaLineId}` | delete | deleteFormulaLine | Formula.Author | formulas.edit |
| `/v1/formula-lines/{formulaLineId}/move` | post | moveFormulaLine | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/submit` | post | submitFormulaVersion | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/withdraw` | post | withdrawFormulaVersion | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/return` | post | returnFormulaVersion | Formula.Reviewer | formulas.review |
| `/v1/formula-versions/{formulaVersionId}/approve` | post | approveFormulaVersion | Formula.Reviewer | formulas.review |
| `/v1/formula-versions/{formulaVersionId}/deviations` | post | requestDeviation | Formula.Author | formulas.edit |
| `/v1/deviations/{deviationId}/decision` | post | decideDeviation | Deviation.Decider | deviations.decide |
| `/v1/formula-versions/{formulaVersionId}/take-over` | post | takeOverFormulaVersion | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/discard` | post | discardFormulaVersion | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/copy` | post | copyFormulaVersion | Formula.Author | formulas.edit |
| `/v1/formula-versions/{formulaVersionId}/formula-sheet` | get | getFormulaSheet | Formula.Reader | every role but marketing (FR-20) |
| `/v1/formula-versions/{formulaVersionId}/inci-list` | get | getInciList | Formula.Viewer | formulas.view |
| `/v1/raw-materials` | get | listRawMaterials | RawMaterial.Reader | rawMaterials.view |
| `/v1/raw-materials` | post | createRawMaterial | RawMaterial.Editor | rawMaterials.edit |
| `/v1/raw-materials/{rawMaterialId}` | get | getRawMaterial | RawMaterial.Reader | rawMaterials.view |
| `/v1/raw-materials/{rawMaterialId}` | put | updateRawMaterial | RawMaterial.Editor | rawMaterials.edit |
| `/v1/raw-materials/{rawMaterialId}` | delete | deleteRawMaterial | RawMaterial.Editor | rawMaterials.edit |
| `/v1/raw-materials/{rawMaterialId}/status` | put | setRawMaterialStatus | RawMaterial.Editor | rawMaterials.edit |
| `/v1/ingredients` | get | listIngredients | Ingredient.Reader | ingredients.view |
| `/v1/ingredients` | post | createIngredient | Ingredient.Editor | ingredients.edit |
| `/v1/ingredients/{ingredientId}` | get | getIngredient | Ingredient.Reader | ingredients.view |
| `/v1/ingredients/{ingredientId}` | put | renameIngredient | Ingredient.Editor | ingredients.edit |
| `/v1/ingredients/{ingredientId}` | delete | deleteIngredient | Ingredient.Editor | ingredients.edit |
| `/v1/ingredients/{ingredientId}/limit-changes` | get | listLimitChanges | Ingredient.Reader | ingredients.view |
| `/v1/ingredients/{ingredientId}/limits/{limitKindCode}/{productTypeCode}` | put | saveLimit | Ingredient.Editor | ingredients.edit |
| `/v1/ingredients/{ingredientId}/limits/{limitKindCode}/{productTypeCode}` | delete | deleteLimit | Ingredient.Editor | ingredients.edit |
| `/v1/ingredients/{ingredientId}/limits/{limitKindCode}/{productTypeCode}/verification` | post | verifyLimit | Ingredient.Editor | ingredients.edit |
| `/v1/ingredients/{ingredientId}/limits/{limitKindCode}/{productTypeCode}/impact` | post | previewLimitImpact | Ingredient.Editor | ingredients.edit |

Who-acted rules stay in the backend's logic and answer 403 (BR-09): only the author edits,
submits, withdraws, discards and requests deviations for a draft; take-over moves the authorship;
nobody who edited a version approves it or decides its deviations.

## Changed components

| Component | 0.2.0 | 0.3.0 |
|---|---|---|
| `securitySchemes` | `companySignOn` (OpenID Connect) | `oauth2` (client credentials, the nine scopes above) |
| root `security` | `[{companySignOn: []}]` | removed; one per operation |
| `servers` | `[{url: /api}]` | removed; paths start with `/v1/` |
| `Problem` | `type` (uri-reference), `title`, `status` (400–599), `detail`, `errors[]` of inline `{field, message}` | core's: `type`, `title`, `status`, nullable `detail`, `code`, `errors[]` of `ProblemError`, `trace_id` |
| `ProblemError` | – | core's: `pointer`, `code`, `detail` |
| `responses.ValidationFailed` | used as `"400"` | used as `"422"` |
| `Role` | the five business roles | per the product owner's answer (recommended: the nine application roles) |
