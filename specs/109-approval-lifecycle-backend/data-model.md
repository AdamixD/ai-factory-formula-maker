# Data model: US-13 on the backend

No structural change. Every table exists in `docs/data-model.md` and `docs/generated/schema.sql`
since T-07, and every model in `api/app/formulas/models.py` since US-10. This file says which
rows each step writes. The domain model changes one rule: BR-07 gains the lapse on a product type
change (Q2).

| Table | Written by | Read by |
|---|---|---|
| formula_version | every step: status; approver and date (approve); discarder and date (discard); author (take-over); last change (take-over, discard) | every answer |
| formula_version_editor | take-over (the taker) | approve, return, decide (four eyes) |
| deviation | request (`requested`), decide (`accepted` with the total at acceptance, `rejected` with the comment), approve (`expired` on not-selected variants), composition and product type changes (`lapsed`, R7), discard (deleted) | approve, request, the reads |
| applied_limit | approve (one row per ingredient of the version) | getComposition, compliance flag (US-10) |
| warning_acknowledgement | approve (one row per warning) | the reads |
| version_event | submitted, withdrawn, returned (comment), deviation_requested, deviation_accepted, deviation_rejected (comment), deviation_expired, approved, superseded, not_selected, taken_over (previous author), discarded, copied | the reads (history) |
| formula | discard (`discarded` when the last version goes), copy (new row with its source) | the reads |
| reserved_formula_num | discard of a formula's last version (who, when) | the detail of `formula-number-taken` (R10) |
| phase, formula_line | discard (deleted), copy (copied) | composition |

## State transitions of a version

| From | Step | To | Who |
|---|---|---|---|
| draft | submit (total within ±0.01 %) | submitted | its author |
| submitted | withdraw | draft | its author |
| submitted | return (comment) | draft | a reviewer, not an editor |
| submitted | approve | approved | a reviewer, not an editor |
| approved | another variant of a later number approved | superseded | – |
| draft, submitted | another variant of the same number approved | not_selected | – |
| draft | take-over | draft (new author) | another `Formula.Author` |
| draft | discard | discarded | its author |

## State transitions of a deviation

| From | Event | To |
|---|---|---|
| – | request (internal excess, no legal excess, none pending) | requested |
| requested | accepted by a decider, not an editor | accepted (total at acceptance) |
| requested | rejected with a comment | rejected |
| requested | its variant not selected | expired |
| accepted | the ingredient's total rises above it, or the product type changes | lapsed (for good) |
| any | the variant is discarded | deleted |
