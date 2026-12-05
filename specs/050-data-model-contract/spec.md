# Feature Specification: The P3 logical data model, its DDL and the API contract 0.x

**Feature Branch**: `feat/50-data-model-contract`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "T-06 #50: derive with af-derive-model the logical data model docs/data-model.md, the generated DDL docs/generated/schema.sql and the first API contract contracts/openapi.yaml 0.x from docs/domain-model.md, the accepted prototype v1 (tag prototype-v1) and the source materials; settle the derivation's scope decided at P3 (the source of users and their roles, the formula-sheet payload for report-service with a raw material column, the 'below 1 %' rule of the marketing INCI list) and fold in #7, #25, #32 R3-2, #35 R3-1 and #39 R3-5, the last through a change request of FR-25's wording."

## Clarifications

### Session 2026-12-05 (grounded input)

Feature grilling with the product owner (Marta, through the PO-proxy session, which holds the maintainer's decisions delegated by the user on 2026-12-04), 2026-12-05.

- Q: Where do users and their roles come from? → A: Users sign in with their company account; their roles (technologist, senior technologist, head of R&D, regulatory, marketing viewer) are granted by IT in the company user directory at the head of R&D's request; formula-maker has no user administration screen. A person may hold several roles and then has every right of each. formula-maker keeps the name of everyone who acted in it, so history and formula sheets name them after they leave the company. A user who edited a version never approves it, whatever roles they hold (BR-09).
- Q: Does the formula sheet get a raw material column? → A: Yes, "Surowiec" with the raw material code and trade name, because the laboratory weighs raw materials. A sheet row is a formula line: one raw material with one mass; when a raw material consists of several ingredients, the INCI cell lists them all. The rest of the sheet stays as accepted in prototype v1. report-service gets exactly these data. This changes FR-19's wording (CR-007, FR-19 → FR-38); the prototype's sheet preview gets the column later (T-04, before P5).
- Q: Does the marketing INCI list follow the "below 1 % in any order" rule? → A: No. The list stays in descending order of ingredient total, equal totals alphabetically (BR-19), as in prototype v1.
- Q: Are the review findings folded into P3 fixed in this pull request? → A: Yes: #7 (the per-ingredient sum gets the glossary term "ingredient total"), #25 (the "variant" definition, BR-11's sources), #32 R3-2 and #35 R3-1 (the domain model diagram); #39 R3-5 through CR-006, FR-25 → FR-37, accepted verbatim: "WHEN a limit changes THE SYSTEM SHALL keep approved versions unchanged and flag the version in force of each formula that exceeds the new limit as not compliant with the current limit".
- Q: How much change history do raw materials, ingredients and limits keep? → A: Raw materials and ingredients keep who changed them last and when, as in prototype v1. Limits keep their full history in the data model: every change is its own record with the previous and the new value, the kind, the product type, the source, the date it applies from, the verification date, who and when, so regulatory can tell which limit applied on a given day and where it came from, also for versions that have just been flagged. No history screen in the prototype; the contract reads the history. Every formula version keeps its full history of steps (NFR-02). This adds FR-39 (CR-008), accepted verbatim: "7 tak, przyjmuję CR-008 i FR-39 w podanym brzmieniu".
- Q: From when does a limit apply? → A: From the moment regulatory saves it in formula-maker until its next change; no future-dated limits. When a regulation names its own date of entry into force, regulatory writes it in the limit's source.

## User Scenarios & Testing *(mandatory)*

The readers of this feature are the backend team of P4, report-service and the data architects; the end users see no change until the backend is built.

### User Story 1 - The backend team builds against one data model and one contract (Priority: P1)

The P4 backend team needs to know what formula-maker stores, with which types, keys and limits, and which operations the web client calls. Today this lives only in the prototype's mock schemas.

**Why this priority**: It is the gate to P4: the logical model with its DDL passing CI and a valid contract 0.x.

**Independent Test**: Generate the DDL from the model and load it into PostgreSQL 16; validate the contract; every stored concept of the domain model has a table and every screen action of prototype v1 has an operation.

**Acceptance Scenarios**:

1. **Given** the domain model, **When** the logical model is derived, **Then** every concept stored by formula-maker is a table, every relationship is a foreign key with both phrases and cardinalities, every lifecycle is a status column and every business rule is cited.
2. **Given** the logical model, **When** the DDL is generated, **Then** the check passes and the DDL loads into PostgreSQL 16 without an error.
3. **Given** the contract, **When** it is validated, **Then** it is a valid OpenAPI 3.1 document of version 0.x, self-contained, and every operation names the requirements it serves.
4. **Given** a schema of prototype v1, **When** it is compared with its contract schema, **Then** every difference is decided and recorded.

---

### User Story 2 - report-service gets the formula sheet data the laboratory needs (Priority: P1)

The laboratory prints the formula sheet of an approved version for a batch size and weighs raw materials by it. report-service produces the sheet from the data formula-maker hands it.

**Why this priority**: It settles the payload agreed with report-service and FR-19's change (CR-007).

**Independent Test**: Read the contract's formula sheet: each row has the raw material code and trade name, the INCI names of its composition, the share and the batch mass, and the header and footer hold what FR-38 lists.

**Acceptance Scenarios**:

1. **Given** an approved or superseded version and a batch size, **When** report-service asks for its sheet, **Then** it gets the number, name, version without a letter, product type, batch size, phases with one row per formula line (raw material code and trade name, INCI names, % w/w, mass), the totals, the accepted deviations, the approver's name and the approval date, and for a superseded version the version that replaced it and when.
2. **Given** a draft, submitted, not-selected or discarded version, **When** its sheet is asked for, **Then** it is refused (BR-20).
3. **Given** a marketing viewer, **When** they ask for a sheet, **Then** it is refused (FR-20).

---

### User Story 3 - Roles come from the company user directory (Priority: P2)

IT grants roles in the company user directory; formula-maker reads them at sign-in and keeps only the person's name for its records.

**Why this priority**: It decides what the product stores about people.

**Independent Test**: The model has no role table; the contract's current user has a list of roles; every record names a person through the user account that keeps the name.

**Acceptance Scenarios**:

1. **Given** a person with the roles senior technologist and regulatory, **When** they sign in, **Then** they have the rights of both roles.
2. **Given** a person who left the company, **When** someone opens a version they approved, **Then** their name is shown.
3. **Given** a reviewer who edited a version, **When** they try to approve it, **Then** it is refused whatever other roles they hold.

---

### User Story 4 - The documents agree with each other (Priority: P3)

Readers of the glossary, the domain model and the register meet one meaning per term.

**Why this priority**: The deferred findings are wording only; they keep the model's sources consistent.

**Independent Test**: The findings of #7, #25, #32 R3-2, #35 R3-1 and #39 R3-5 no longer apply to the changed files.

**Acceptance Scenarios**:

1. **Given** BR-04 and BR-16, **When** they speak of one ingredient's sum over a version, **Then** they use the glossary term "ingredient total", and the glossary defines it, so FR-31's "each ingredient's total in the version" (unchanged, the register's rows change only through a change request) reads as that term.
2. **Given** the domain model's diagram, **When** it is read against its Relationships table, **Then** the labels and cardinalities agree.
3. **Given** the register, **When** FR-25 is read, **Then** it is deprecated in favour of FR-37 (CR-006), which speaks of the version in force.

### Edge Cases

- A version approved before a person left keeps their name; a person signing in under a new name updates it for every record (the name is the latest the directory gave).
- A raw material of several ingredients (a later release, BR-15): one sheet row, one mass, all its INCI names in one cell.
- A q.s. line on the sheet: its computed share and mass, like any other line.
- A formula discarded with its only variant keeps its number reserved: no new formula or copy may take it (BR-12).
- An ingredient renamed or deleted only while no raw material consists of it (BR-23): the foreign keys of the model hold the deletion; the rename is a rule.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: `docs/data-model.md` MUST hold a table for every concept of `docs/domain-model.md` that formula-maker stores, a relationship row for every foreign key, the data class and meaning of every column, and a computed-value section for every value the product returns without storing (the compliance flag, the limit check, the batch, the formula sheet and the INCI list).
- **FR-002**: Every column's precision, length and limit MUST come from a requirement, a business rule, a source or a schema of prototype v1; shares and limits are % w/w with three decimals (BR-03), batch sizes and masses grams with one decimal (BR-17).
- **FR-003**: `docs/generated/schema.sql` MUST be generated from the model by `scripts/data_model_ddl.py` and pass its check.
- **FR-004**: `contracts/openapi.yaml` MUST be OpenAPI 3.1 with version 0.x, pass the pinned validator and the contract check, and expose every operation prototype v1 uses, with `x-fr` naming its requirements.
- **FR-005**: People MUST be referenced through a user account that keeps the directory's identifier and the latest name; roles MUST NOT be stored by formula-maker.
- **FR-006**: The formula sheet MUST carry, per formula line, the raw material code and trade name and the INCI names of its composition (FR-38).
- **FR-007**: The marketing INCI list MUST stay in descending order of ingredient total, equal totals alphabetically.
- **FR-008**: The register MUST record CR-006 (FR-25 → FR-37), CR-007 (FR-19 → FR-38) and CR-008 (FR-39, the history of limits) with the product owner's acceptance quoted verbatim; the glossary and the domain model MUST be corrected for #7, #25, #32 R3-2 and #35 R3-1.
- **FR-009**: The differences between the prototype's schemas and the contract MUST be listed with their decision; a prototype change becomes a follow-up item, not a change to the prototype in this pull request.
- **FR-010**: The roadmap MUST show T-06 in progress in this pull request and the decision to stop the proof of concept after P3 MUST be recorded when T-06 is done.
- **FR-011**: Every save, verification or removal of a limit MUST be kept as a limit change, and the contract MUST let a user read the history of an ingredient's limits (FR-39).

### Key Entities

- **User account**: the record formula-maker keeps of a directory user – the directory's identifier and the latest name.
- **Version event**: one step in the life of a formula version, with who and when (NFR-02).
- **Limit change**: one save, verification or removal of a limit, with the limit before and after (FR-39).
- **Formula sheet data**: what report-service gets to produce the printable sheet (FR-38).
- The other entities are those of `docs/domain-model.md`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: `python3 scripts/data_model_ddl.py --check` passes, and the generated DDL loads into PostgreSQL 16 with 0 errors.
- **SC-002**: The pinned validator and `check_contract.py --base origin/develop` pass on `contracts/openapi.yaml`.
- **SC-003**: 100 % of the stored concepts of the domain model have a table, and 100 % of the mock API routes of prototype v1 other than the stand-in sign-in have an operation or a recorded reason why not.
- **SC-004**: Every difference between a prototype schema and its contract schema has a recorded decision.
- **SC-005**: The CI checks of the pull request pass at the first run of their final head.

## Assumptions

- The backend stack, migrations and indexes for performance come at P4 (outside this proof of concept); this feature writes no backend code and no migration.
- The single sign-on is OpenID Connect, as is usual for a company directory; the contract names it and P4 settles the provider.
- The prototype keeps its mock schemas until P4: no prototype code changes in this pull request; the differences become follow-ups.
- Identifiers become UUIDs in the contract and the database; the formula number and the raw material code stay the business identifiers users see.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #50 | issue, 2026-12-05 | the task and its scope |
| E3 | docs/roadmap.md, Now (#49) | the epic and the P4 gate |
| docs/domain-model.md | develop at e6902e0 | the concepts, relationships, rules and lifecycles |
| docs/ux/acceptance/prototype-v1.md | tag prototype-v1 (92c03b3), 2026-12-05 | the accepted prototype and the P3 scope decisions |
| FR-19 | docs/requirements/requirements.md; CR-007 | the formula sheet, replaced by FR-38 |
| FR-25 | docs/requirements/requirements.md; CR-006; #39 R3-5 | the compliance flag, replaced by FR-37 |
| FR-20 | docs/requirements/requirements.md | the roles and their rights |
| FR-31 | docs/requirements/requirements.md; #7 R4-2 | the marketing INCI list |
| NFR-02 | docs/requirements/requirements.md | the audit trail |
| FR-39 | docs/requirements/requirements.md; CR-008 | the history of limits |
| ADR-0001 | docs/adr/ (proposed, 2026-12-05) | users and roles from the company user directory |
| SRC-01@v2 | §3, §4.7 | the roles; the sheet through the shared report service |
| SRC-02@v1 | §5.1, §7.1, §8.1 | limits, batch rounding, the formula sheet |
| SRC-03@v1 | §Surowce, §Limity | raw materials, ingredients and limits |
| #7 | R4-1, R4-2 | the term "ingredient total" |
| #25 | R2-1, R2-2, R2-3 | the "variant" definition and BR-11's sources |
| #32 | R3-2 | the variant-source label of the domain model diagram |
| #35 | R3-1 | the reserved formula number's cardinality in the diagram |
| #39 | R3-5 | FR-25's wording |
| specs/037-formula-sheet-marketing-view | spec Clarifications 4 and 7 (US-08 grilling) | the sheet's content and the INCI order |
