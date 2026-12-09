# Research: the data model in core's data model convention (T-07)

The format of `docs/data-model.md`, the domains and the abbreviations come from
`.claude/skills/af-derive-model/references/data-model-format.md` (core v0.3.2). The guardrails are
GR-DATA-001 to GR-DATA-020 (`.claude/rules/af-data-model.md`). The generators are
`scripts/data_model_ddl.py`, `scripts/data_model_package.py` and `scripts/data_model_diagram.py`.

## R1 Keys: every table independent, two associations

- **Decision**: Every table except the two associations has its own `<table>_key` and
  non-identifying relationships. `composition` and `formula_version_editor` are associations whose
  primary key is their two foreign keys, with identifying relationships.
- **Rationale**: The T-06 model gives every row its own identifier, and the contract addresses
  phases and formula lines by their own id. Composite keys carried down
  formula → version → phase → line would change nothing in meaning, but they would lengthen every
  foreign key. The two associations are exactly the two "relationship …" concepts of the domain
  model; their pairs were already unique (UK).
- **Alternatives**: Identifying relationships for phase and line (rejected: longer keys, no gain).
  An own key for the associations (rejected: GR-DATA-002 gives an association its two foreign keys).

## R2 Kinds, subject areas, exposure

| Table | Kind | Subject area | Exposed |
|---|---|---|---|
| user_account | master | Users | yes (UserRef, CurrentUser) |
| formula | master | Formulas | yes |
| reserved_formula_num (was reserved_formula_number, GR-DATA-005) | event | Formulas | no |
| formula_version | transaction | Formulas | yes |
| formula_version_editor | association | Formulas | no |
| phase | transaction | Formulas | yes |
| formula_line | transaction | Formulas | yes |
| raw_material | master | Catalogue | yes |
| composition | association | Catalogue | no |
| ingredient | master | Catalogue | yes |
| ingredient_limit | master | Catalogue | no (addressed by ingredient, kind and product type) |
| limit_change | event | Catalogue | yes (LimitChange has an id) |
| applied_limit | event | Approval | no |
| deviation | transaction | Approval | yes |
| warning_acknowledgement | event | Approval | no |
| version_event | event | Approval | no |

- **Rationale**: "Exposed" follows the contract's schemas that carry an `id`
  (CurrentUser, UserRef, Formula, FormulaVersion, Phase, FormulaLine, RawMaterial, Ingredient,
  LimitChange, Deviation). The insert-only records are events: a reserved number, a limit change,
  an applied limit, an acknowledgement and a version event are written once and never changed
  (BR-11, BR-16, BR-27, NFR-02). The masters carry AK1 on their natural key: formula number, raw
  material code, INCI name, the directory identifier, and for a limit the ingredient, kind and
  product type (BR-21).

## R3 Audit columns and the business columns kept

- **Decision**: The `created_at` columns go: the generated `audit_create_ts` holds the same
  fact. The business columns that a requirement shows or a rule reads stay, as their own columns:
  who approved, discarded, reserved, requested, decided, acknowledged, performed or last changed,
  and when.
- **Rationale**: The generated audit columns are NOT NULL and record who wrote the row. The T-06
  columns differ in meaning:
  - `changed_by` is empty after the initial load;
  - `performed_by` of a "superseded" event is the reviewer whose approval caused it, not the writer;
  - `changed_at` of a formula version counts only changes of the composition, the product type or
    the state.
  Folding them into the audit columns would change their meaning, which the spec forbids (FR-001).
- **Consequence**: A check that compared with `created_at` (`approved_at >= created_at`,
  `discarded_at >= created_at`, `changed_at >= created_at`, `signed_in_at >= created_at`) would
  compare with a generated column. The checks move into the definitions, without a `check:`. The
  ordering is a fact of the lifecycle, and the backend sets both timestamps.

## R4 Names (GR-DATA-001, GR-DATA-004, GR-DATA-005)

- A column ends with its domain's suffix, and every word that has an abbreviation is
  abbreviated (`number` → `num`, `description` → `desc`, `maximum` → `max`, `text` → `txt`,
  `value` → `val`, `sequence` → `seq`).
- The full old → new list per table is in [data-model.md](data-model.md). It is also the
  mapping the contract's description carries (FR-009).
- A foreign key is `<parent key>`, or `<role>_<parent key>` for a person's role:
  `author_user_account_key`, `approved_by_user_account_key` and so on.

## R5 Product domains (decision Q1, G2)

The product catalogue `docs/data-model-domains.csv` (`data-model.domains`), with the CSV header the
format names:

| Domain | Suffix | PostgreSQL | Logical | Definition |
|---|---|---|---|---|
| Share Percent | `_share_pct` | numeric(6,3) | DECIMAL 6,3 | Share of a product or of a raw material in % w/w with three decimals (BR-03). |
| Gram Quantity | `_gram_qty` | numeric(8,1) | DECIMAL 8,1 | Mass in grams with one decimal, at most 1 000 kg; rounded as BR-17 states. |

`_share_pct` is longer than core's `_pct`, so `line_share_pct` belongs to Share Percent (the
longest suffix wins). Gram Quantity is used only by computed values, so it reaches the package but
not the DDL. GR-DATA-014 (a quantity with its unit of measure) does not apply: the unit is the
domain itself. If the lint warns, the pull request explains the warning.

## R6 Validation rules (GR-DATA-008)

Every T-06 `enum(...)` becomes a list rule. Its values are in lower snake case, so `leave-on`
becomes `leave_on` and `not-restricted` becomes `not_restricted`. The display names are English:

Formula Status, Version Status, Product Type, Limit Kind, Limit Form, Limit Change Type, Applied
Limit State, Phase Letter (`a`–`e`, display names "A"–"E"; BR-13), Raw Material Status, Deviation
Status and Version Event Type. The limit check's warning (missing, text) is a field of a computed
value only, and a rule needs a table column that uses it (GR-DATA-008). It is therefore the constraint
`pattern ^(missing|text)$` of `limit_warning_code`.

The variant letter stays a `pattern ^[A-Z]$` constraint. It is a running label within a version
number (BR-10), not a closed list of meanings.

## R7 Contract 0.2.0

- **Decision**: `info.version` 0.2.0 (a breaking change under 0.x). The changes:
  - properties renamed after their columns (`id` = the public identifier, `<parent>Id`, camelCase);
  - enumerations taken from the validation rules;
  - fixed-precision decimals as `type: string` with a pattern (core ADR-0051): shares and limits as
    `^(100(\.0{1,3})?|[0-9]{1,2}(\.[0-9]{1,3})?)$`, grams with one decimal;
  - a mapping table from 0.1.0 in `info.description`.
- The nullable form follows the contract rules (`type: [<type>, "null"]`, `anyOf`). The oauth2 scheme
  with application roles and core's `Problem`/`ProblemError` go to T-10 in E4 (product owner, G3).
  CI `Contract` passed on 0.1.0 after the sync of v0.3.2, so no check demands them for this
  react-only product.
- **Out of scope**: `x-invariants` and vectors (T-09), and `web/` (T-08).

## R8 Product abbreviations

`docs/data-model-abbreviations.csv`: `inci` → INCI and `qs` → Quantum Satis (GLOSSARY q.s.), so the
logical names read "INCI Name" and "Quantum Satis Flag".

## R9 Diagrams

`scripts/data_model_diagram.py` lays the subject areas out as bands. When it puts tables too far
apart, they get pinned in `docs/data-model-layout.json` (product-owned). Both SVGs are opened and
checked by eye before handoff (GR-DATA-020).
