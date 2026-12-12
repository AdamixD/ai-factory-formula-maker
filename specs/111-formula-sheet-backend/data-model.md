# Data model: Formula sheet through report-service, batch scaling and the marketing INCI list, on the backend

No table, column, key or constraint changes, and no migration. The three outputs are computed
values of `docs/data-model.md` (`batch`, `formula_sheet`, `inci_list`), computed on each request and
never stored (P6). This file names what each reads and the shapes this story adds.

## Reads

| Output | Tables read | Through |
|---|---|---|
| sheet (`FormulaSheet`) | `formula`, `formula_version`, `phase`, `formula_line`, `raw_material`, `composition`, `ingredient`, `deviation`, `applied_limit`, `user_account` | US-12's `compositions.service.build` (phases, lines, q.s. share, total) and `outputs/repository.py` (formula, superseding version, accepted deviations, names) |
| INCI list (`InciList`) | `formula_line`, `raw_material`, `composition`, `ingredient` | US-12's `compositions.service.totals_of` (each ingredient's total, q.s. included) |
| export (PDF) | as the sheet, plus `applied_limit` for the deviation text (R8) | `outputs/rules.card` |

The superseding version of a superseded one: the version of the same formula with the lowest
`version_seq_num` above it that is approved or superseded (`approval_ts` not null), as the prototype's
`supersededBy` reads it.

## Shapes of the canon (contract 0.5.0)

- `FormulaSheet`, `SheetLine`, `InciList`, `BatchSize`: unchanged from 0.4.0; now served.
- `FormulaSheetExportInput` (new): `{ batchSizeGramQty: WholeGramBatchSize }`.
- `WholeGramBatchSize` (new): a decimal string of whole grams, 1 to 1 000 000, `x-invariants:
  [export-batch-size]`.

## The card sent to report-service (not stored)

`RecipeCardInput` of report-service's contract 0.5.0, built per research R7 and R8, held in memory
for one export and discarded with its PDF. formula-maker keeps no report id, card or file.

## Refusals over stored state (409, `x-preconditions`)

| Code | Operations | When |
|---|---|---|
| `version-not-approved` | getFormulaSheet, getInciList, exportFormulaSheet | the version is a draft, submitted or not selected (BR-19, BR-20) |
| `batch-mass-zero` | exportFormulaSheet | a line's mass rounds to 0.0 g for the batch (P5); the detail names the raw material |
| `sheet-total-not-exact` | exportFormulaSheet | the version's total share is not exactly 100 % (FR-015); the detail gives the total |

## Vector

`tests/vectors/export-batch-size.json`: a whole-gram batch size from 1 g to 1 000 kg; codes
`export-batch-size-format`, `batch-size-below-minimum`, `batch-size-above-maximum` (research R6).
