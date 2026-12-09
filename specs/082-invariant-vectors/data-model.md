# Data model: the eleven invariants

No table or column changes. This file fixes, per invariant, its input, the conditions its
invalid cases break and where the contract names it (research R1–R6). Decimals are strings; phase
letters lower case; names are the contract's.

## Request invariants (422, `errors[].code`)

| Invariant | Rules | Input | Valid when | Invalid cases (one condition each) | `x-invariants` on |
|---|---|---|---|---|---|
| `share` | BR-03 | a decimal string | well formed with ≤ 3 decimals, > 0, ≤ 100 | `share-format` (four decimals; letters; a JSON number), `share-not-positive` (`0`, `0.000`), `share-above-hundred` (`100.001`, `150`) | schema `PositiveSharePercent` |
| `line-share` | BR-02, FR-09 | a `FormulaLineInput` body | `lineSharePct` is null exactly when `qsFlag` is true | `line-share-missing` (not q.s., no share), `qs-line-share-given` (q.s. with a share) | schema `FormulaLineInput` |
| `batch-size` | BR-17 | a decimal string of grams | well formed with ≤ 1 decimal, ≥ 1, ≤ 1 000 000 | `batch-size-format` (two decimals; letters; a JSON number), `batch-size-below-minimum` (`0.9`, `0`), `batch-size-above-maximum` (`1000000.1`) | schema `BatchSize` |
| `limit-form` | FR-28 | a `LimitForm` body | `number`: `maxSharePct` present, no condition; `text`: a non-blank `conditionDesc`, no value; `not_restricted`: neither | `limit-value-missing`, `limit-condition-missing` (absent or blank), `limit-value-not-allowed` (text or not restricted with a value), `limit-condition-not-allowed` (number or not restricted with a condition) | schema `LimitForm` |
| `verification-date` | FR-28 | `{verificationDate, today}` (ISO dates) | `verificationDate` ≤ `today` | `verification-date-in-future` (the next day) | property `verificationDate` of `LimitInput` |
| `decision-comment` | FR-15 | a `DeviationDecisionInput` body | accepted, or rejected with a non-blank `decisionCommentDesc` | `decision-comment-missing` (rejected without, with null, with spaces only) | schema `DeviationDecisionInput` |

## State invariants (409, problem `code`)

| Invariant | Rules | Input | Valid when | Invalid cases | `x-invariants` on operations |
|---|---|---|---|---|---|
| `formula-total` | BR-01, FR-12 | `{lines: [{lineSharePct, qsFlag}]}` – the version's lines | no q.s. line: the sum is 100 % ± 0.01 %; a q.s. line: the others are ≤ 100 % | `total-missing` (99.989), `total-excess` (100.011), `total-overflow` (q.s. and the others at 100.001) | `submitFormulaVersion` |
| `qs-line` | BR-02, FR-09 | `{lines: [{inciName, qsFlag}]}` – the version's lines after the change | at most one q.s. line, and it is water (`Aqua`, any case, trimmed) | `qs-line-second` (two water lines q.s.), `qs-line-not-water` (one q.s. line of glycerin) | `addFormulaLine`, `updateFormulaLine` |
| `phase-letters` | BR-13, FR-07 | `{phaseLetterCodes: [...]}` – the letters the version has | a letter a–e is still free | `phase-limit-reached` (a to e taken) | `addPhase` |
| `raw-material-once-per-phase` | BR-24, FR-08 | `{lines: [{phaseLetterCode, rawMaterialId}]}` – the version's lines after the change | no raw material twice in one phase | `raw-material-twice-in-phase` | `addFormulaLine`, `updateFormulaLine` |
| `formula-number-unique` | BR-12, FR-06 | `{formulaNum, formulas: [{formulaNum, discarded}]}` | no formula, discarded or not, holds the number | `formula-number-taken` (held by a formula in use; held by a discarded formula) | `createFormula`, `copyFormulaVersion` |

## Valid edges every file covers

`share`: `0.001`, `100`, `100.000`. `batch-size`: `1`, `1000000`, `1000000.0`. `formula-total`:
99.990 and 100.010 without q.s.; q.s. with the others at exactly 100. `phase-letters`: a gap
(`a`, `c`). `raw-material-once-per-phase`: the same raw material in two phases. `qs-line`: a q.s.
line `aqua ` (case and spaces). `verification-date`: today. `decision-comment`: accepted without a
comment.
