# Data model: The P3 logical data model, its DDL and the API contract 0.x

This feature's data model is the product's logical model itself: `docs/data-model.md` (the
source of truth at every stage, core ADR-0039) and the DDL generated from it,
`docs/generated/schema.sql`. This file does not repeat them.

## Summary

| Table | Concept | Notes |
|---|---|---|
| user_account | user | directory identifier and latest name; no roles (research R1) |
| formula | formula | status in_use or discarded; copy source |
| reserved_formula_number | reserved formula number | who discarded the formula and when |
| formula_version | formula version | number and letter; status of the lifecycle; author, approver, discard |
| formula_version_editor | relationship user edits formula version | BR-09 |
| phase | phase | letter A–E |
| formula_line | formula line | share decimal(6,3), q.s., position |
| raw_material | raw material | code, trade name, function, supplier, status |
| composition | relationship raw material consists of ingredient | composition share |
| ingredient | ingredient | INCI name |
| ingredient_limit | limit | kind, product type, form, value or condition, source, verification day |
| limit_change | limit change | every save, verification or removal of a limit (BR-27, FR-39) |
| applied_limit | applied limit | the effective limit at approval (BR-16) |
| deviation | deviation | one row per request, status of the lifecycle (research R4) |
| warning_acknowledgement | warning acknowledgement | FR-29 |
| version_event | version event | NFR-02 (research R5) |

Computed values: compliance_flag, limit_check, batch, formula_sheet, inci_list (research R6).

## Domain model changes

- user: stored as a user account (the directory's identifier and the latest name), system of
  record the company user directory (Clarification 1).
- version event: a new concept with its relationships to formula version and user.
- limit change: a new concept with its relationships to ingredient and user; BR-27 (CR-008).
- BR-04, BR-16 speak of the ingredient total (#7); BR-09 holds whatever roles a user has;
  BR-11 cites current sources only (#25 R2-3); BR-19 keeps the descending order without a
  below-1 % rule (Clarification 3); BR-16 and BR-20 cite FR-37 and FR-38.
- The diagram: the variant-source label as in its row (#32 R3-2); the reserved formula number
  `|o--||` (#35 R3-1).
