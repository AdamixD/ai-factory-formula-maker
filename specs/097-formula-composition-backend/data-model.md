# Data model: Formulas, versions and variants with the draft composition, on the backend

No table, column, type, key or constraint changes: the tables exist since US-10's baseline
(`docs/data-model.md`, `docs/generated/schema.sql`). What this story writes and reads:

| Table | Written by | Read by |
|---|---|---|
| formula | createFormula | every operation (number, name, status, source of a copy) |
| formula_version | createFormula, startVariant (insert); updateFormulaVersion and every composition change (`product_type_code`, `last_change_ts`) | every operation |
| formula_version_editor | createFormula, startVariant (the author, `first_edit_ts`) | getFormula (editors) |
| version_event | createFormula, startVariant (`created`, the source in `related_formula_version_key`) | getFormula (history) |
| phase | createFormula (A, B, C), startVariant (copy), addPhase, updatePhase, deletePhase | composition |
| formula_line | startVariant (copy), addFormulaLine, updateFormulaLine, deleteFormulaLine, moveFormulaLine | composition, compliance |
| raw_material, composition, ingredient, ingredient_limit | – | lines, water, limit check |
| applied_limit, deviation, warning_acknowledgement | – (US-13) | getComposition (applied limits), getFormula, listFormulas |
| reserved_formula_num | – (US-13) | – (the number stays in `formula`, unique by `ak1_formula`) |

## Validation in the API (refusal codes: research R12)

- `FormulaInput.formulaName`: trimmed, not blank (`formula-name`).
- `FormulaLineInput`: share present unless q.s., absent when q.s. (`line-share`), share
  `PositiveSharePercent` (`share`).
- `PhaseInput.phaseDesc`: trimmed, at most 60 characters, may be empty.

## State rules

- A version is changed only while `version_status_code = draft` and only by its author (Q1, Q2).
- A discarded version has no phases or lines (US-13); its composition and lines answer 404.
- Letters of a version number are never reused (BR-10): the next letter follows the highest of any
  state.
