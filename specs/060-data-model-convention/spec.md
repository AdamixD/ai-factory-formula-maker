# Feature Specification: The data model in core's data model convention, its package and contract 0.2.0

**Feature Branch**: `feat/60-data-model-convention`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "T-07 #60 (epic E8 #66): migrate formula-maker's logical data model to core's one data model convention (core ADR-0068, core US-29), generate the model package docs/generated/data-model/ with its ER diagrams, move the API contract to 0.2.0 and remove the legacy marker of #63 (core FR-42)."

## Clarifications

### Session 2026-12-09 (grounded input)

Feature grilling with the product owner through the coordinator session (2026-12-08 and 2026-12-09), recorded in #60.

- Q: When and how does the product move to the convention? → A: After the sync of core v0.3.x, with the one-release legacy marker meanwhile (maintainer, 2026-12-08). The marker was merged in #63, and the sync of core v0.3.2 in #65.
- Q: How are the precisions of BR-03 and BR-17 kept? → A: In product domains with the exact precision, so that the rules show in the model and in the erwin package. "Share Percent" (suffix `_share_pct`, numeric(6,3), % w/w with three decimals, BR-03) covers every % w/w value: line shares, compositions, limits and ingredient totals. "Gram Quantity" (suffix `_gram_qty`, numeric(8,1), grams with one decimal, BR-17) covers batch sizes and total masses.
- Q: The total mass of a batch was decimal(9,1); what becomes of it? → A: Gram Quantity (8,1). A batch is at most 1 000 kg (1 000 000 g), so the total fits. The bound of 1 g to 1 000 kg, so far written only in specs/018-batch-scaling FR-002, is added to BR-17.
- Q: Which names does contract 0.2.0 use? → A: The convention's. A public identifier is `id`, a foreign key `<parent>Id`, and every other column its name in camelCase (`formulaNum`, `formulaName`, `formulaStatusCode`...). There are no consumers yet. The contract's description holds a mapping table from every changed 0.1.0 name to its 0.2.0 name, for E4. Fixed-precision decimals become strings with a pattern (core ADR-0051, GR-API-001), and the mapping table says so.
- Q: Does the prototype web/ follow contract 0.2.0 in T-07? → A: No. T-08 in E4 aligns `web/src/domain` and the mocks; prototype v1 stays as accepted.
- Q: Are invariant vectors (core FR-29) part of T-07? → A: No. A new task T-09 in E4, next to T-08, lists the candidate rules BR-01, BR-02, BR-03, BR-05/BR-21, BR-12, BR-13, BR-17 and BR-24. T-07 adds no rule.
- Q: Which other contract rules of core v0.3.x does T-07 apply? → A: Only the nullable form (`type: [<type>, "null"]`, `anyOf` for an object). The oauth2 scheme with application roles and core's `Problem`/`ProblemError` go to a new task T-10 in E4, on one condition: T-07 passes every CI check of core v0.3.2. If a check already demands one of them for this react-only product, it enters T-07 in its minimal form, and the product owner gets one question on the role names (product owner, 2026-12-09, G3).
- Q: How are the values of the lists written? → A: In lower snake case, as core's validation rules require: `leave_on`, `not_restricted`, `deviation_requested`; phase letters `a`–`e` with the display names "A"–"E". The mapping table lists each (product owner, 2026-12-09).
- Q: How is the change of the generated DDL marked? → A: The pull request carries `Not breaking: no database and no API consumer exist yet (react-only product, backend E4 deferred)`.
- Q: Which technical choices does the spec make? → A (accepted by the product owner):
  - `user_account` stays the user table (`data-model.user-table: user_account`).
  - Every table gets its kind and subject area, and the tables the contract exposes get `Exposed: yes` and their `<table>_uid`.
  - Every inline enumeration becomes a validation rule with English display names.
  - The `created_at` columns give way to the generated audit columns.
  - The organisation values go in the `data-model:` block of `.factory/factory.yaml` (name "Formula Maker", schema `formula_maker`).
  - `docs/domain-model.md` and `docs/GLOSSARY.md` change only where the convention needs the same definition text, never in meaning.
  - The Mermaid diagram gives way to the two generated ER diagrams.

## User Scenarios & Testing *(mandatory)*

The readers of this change are the data architects, the P4 backend team (E4) and report-service. The people who use the prototype see no change.

### User Story 1 - Data architects review the model from the erwin package (Priority: P1)

A data architect reviews formula-maker's model the way they review every product's model: from the erwin Web Portal export and the ER diagrams. Today the model exists only as Markdown in the format before core's convention, and it has no package.

**Why this priority**: Core's convention (core ADR-0068) is mandatory. The legacy mode that keeps the old format working lasts one core release (core FR-42).

**Independent Test**: The package directory holds the 11 CSV files, `model.json` and the logical and physical ER diagrams; the checks of the model, the DDL, the package and the diagrams pass without the legacy marker.

**Acceptance Scenarios**:

1. **Given** the migrated model, **When** the DDL, the package and the diagrams are generated, **Then** each check passes with no ERROR and every WARN is explained in the pull request.
2. **Given** the migrated model, **When** CI `Data model` runs, **Then** it passes without the line `Format: legacy – migrating in #60`.
3. **Given** the two diagrams, **When** they are opened, **Then** every name is readable inside its box, related tables stand next to each other and every line can be followed from parent to child.

---

### User Story 2 - The business rules on precision stay visible in the model (Priority: P1)

Regulatory and the R&D lead rely on shares in % w/w with three decimals (BR-03) and on batch masses in grams with one decimal (BR-17). The model must keep both precisions in its own domains, not in the generic 18-decimal ones.

**Why this priority**: It is the product owner's decision Q1. The rules must be readable in the model and in the package, not only in the application.

**Independent Test**: Every % w/w value of the model uses the domain Share Percent and every gram value the domain Gram Quantity. Each domain's definition cites its business rule.

**Acceptance Scenarios**:

1. **Given** the generated DDL, **When** the share, composition and limit columns are read, **Then** each is numeric(6,3).
2. **Given** the computed values `batch` and `formula_sheet`, **When** their fields are read, **Then** the batch size and the total mass are Gram Quantity, and BR-17 states the bound of 1 g to 1 000 kg.

---

### User Story 3 - The P4 backend team gets contract 0.2.0 with a mapping from 0.1.0 (Priority: P2)

The backend team of E4 builds against the contract and later moves the prototype to it (T-08). They need the new names and a list of what changed since 0.1.0.

**Why this priority**: It is the product owner's decision Q2. The change is cheapest now, before any consumer exists.

**Independent Test**: Validate the contract; read its description; search it for surrogate-key names.

**Acceptance Scenarios**:

1. **Given** contract 0.2.0, **When** it is validated, **Then** it is a valid OpenAPI 3.1 document and CI `Contract` passes.
2. **Given** contract 0.2.0, **When** a reader looks up a 0.1.0 field name, **Then** the mapping table in the description gives its 0.2.0 name, or says that it is unchanged or gone.
3. **Given** contract 0.2.0, **When** it is searched for the model's surrogate-key columns, **Then** none is named (GR-DATA-013).

### Edge Cases

- A table that the contract does not expose (for example an event or an applied limit read only inside another resource) gets no public identifier, and the contract never names its key.
- A column that holds a person (who approved, who changed a limit) is a foreign key to `user_account` with its role in the name, and keeps its personal-data class.
- A nullable number that stands for "q.s." or "a text condition" keeps its rule in the constraint and its meaning in the definition.
- A name of 63 bytes or more after generation (a constraint or index name) is an error and the column or table name is shortened through the product's abbreviations.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `docs/data-model.md` MUST follow core's data model convention (the format of `af-derive-model`), with every table, column, relationship and computed value of the T-06 model and no new business concept.
- **FR-002**: Every table MUST have its kind, its subject area and a primary key. An independent table has `<table>_key`, a dependent one takes its parent's key, and every table the contract exposes has `Exposed: yes` and one `<table>_uid`.
- **FR-003**: Every closed list MUST be a validation rule used by at least one column; no `enum(...)` remains.
- **FR-004**: The product's domains "Share Percent" (`_share_pct`, numeric(6,3), BR-03) and "Gram Quantity" (`_gram_qty`, numeric(8,1), BR-17) MUST exist in the product's domain catalogue, and every % w/w value and every gram value MUST use them.
- **FR-005**: BR-17 in `docs/domain-model.md` MUST state that a batch is 1 g to 1 000 kg.
- **FR-006**: The organisation values MUST be in the `data-model:` block of `.factory/factory.yaml` and never in the model.
- **FR-007**: `docs/generated/schema.sql`, `docs/generated/data-model/` (11 CSV files and `model.json`) and the two ER diagrams MUST be generated from the model and pass their checks.
- **FR-008**: The legacy marker MUST be removed.
- **FR-009**: `contracts/openapi.yaml` MUST move to version 0.2.0 with the convention's names, enumerations from the validation rules, fixed-precision decimals as strings with a pattern, nullable values as `type: [<type>, "null"]` (`anyOf` for an object), no surrogate-key name, and a mapping table from the 0.1.0 names and values in its description. Its security scheme and problem schemas stay as in 0.1.0 (T-10).
- **FR-010**: `docs/domain-model.md` and `docs/GLOSSARY.md` MAY change only where the convention needs the table definition to equal the concept's definition text; no meaning changes.
- **FR-011**: `docs/roadmap.md` MUST show E8 and T-07 in progress, T-09 (invariant vectors, with its candidate rules) and T-10 (oauth2 scheme with application roles, core `Problem`/`ProblemError`) in E4, E4 after E8, and the gate line in the future tense.
- **FR-012**: No file under `web/` changes.

### Key Entities

- **The 16 tables of the T-06 model**: `user_account`, `formula`, `reserved_formula_number`, `formula_version`, `formula_version_editor`, `phase`, `formula_line`, `raw_material`, `composition`, `ingredient`, `ingredient_limit`, `limit_change`, `applied_limit`, `deviation`, `warning_acknowledgement`, `version_event`. Their physical names may gain the convention's suffixes; their meaning does not change.
- **The computed values**: `compliance_flag`, `limit_check`, `batch`, `formula_sheet` and `inci_list`.
- **The product domains**: Share Percent and Gram Quantity.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: On `develop` after the merge, CI `Data model` and `Contract` pass without the legacy marker, and `docs/generated/data-model/` holds 11 CSV files, `model.json` and 2 ER diagrams.
- **SC-002**: 100 % of the T-06 tables, columns (other than the identifiers and audit columns the convention replaces) and relationships are traceable to a table, column or relationship of the migrated model.
- **SC-003**: 0 surrogate-key names in the contract; every field name that changed since 0.1.0 is in the mapping table.
- **SC-004**: 0 files changed under `web/`.

## Assumptions

- The product stays in P3 and the proof of concept still stops after P3; E4 stays deferred.
- There is no database and no backend, so the change of the generated DDL needs no migration now. The backend stack's first migration (E4) creates the schema from this model.
- Display names of the validation rules are English. The Polish UI texts stay in the prototype's dictionary.
- The `x-planned` rule for operations applies only to products with a backend stack; formula-maker has none.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #60 | issue, decisions of 2026-12-08 and 2026-12-09 | the task, its scope and the product owner's decisions |
| E8 | docs/roadmap.md, Now (#66) | the epic |
| #63 | PR, merged 2026-12-09 (214000b) | the legacy marker this change removes |
| #65 | PR, merged 2026-12-09 (468ec23) | the sync of ai-factory-core v0.3.2 that brings the convention |
| core ADR-0068 | ai-factory-core v0.3.2 | the data model convention and the package |
| core FR-42 | ai-factory-core v0.3.2 | the one-release legacy mode |
| core ADR-0051 | ai-factory-core v0.3.2 | decimals as strings in the contract |
| FR-39 | docs/requirements/requirements.md | the model and the contract of T-06 |
| FR-17 | docs/requirements/requirements.md | batch masses |
| ADR-0001 | docs/adr/ | users from the company user directory |
| specs/050-data-model-contract | spec and Clarifications | the T-06 model being migrated |
| specs/018-batch-scaling | FR-002 | the batch bound of 1 g to 1 000 kg |
| docs/domain-model.md | BR-03, BR-17 | the precisions of the product domains |
