# Feature Specification: Every catalogue change has its signer

**Feature Branch**: `feat/95-catalogue-signer-required`

**Created**: 2026-12-12

**Status**: Draft

**Input**: "#95 R2-1 (P2, data): every catalogue change has its signer. The relations 'user last changed raw material / ingredient / limit' and 'user makes limit change' become 1 at the user end; their signer columns become required, with a migration that refuses when a row without a signer exists; contract 0.6.0 with a `changedBy` that is never null on RawMaterial, Ingredient, Limit and LimitChange; the prototype's domain schemas follow. PO-proxy decision 2026-12-12 (coordinator, Q3 A)."

## Clarifications

### Session 2026-12-12 (PO proxy through the coordinator)

- Q: How far does the change reach (af-derive-model, "Name the kind")? → A: The kind is "our model". NFR-02 already asks for the signer, so no FR wording changes and no change request is needed: this is a task. Option A, the full model change: the domain model, the data model and `schema.sql`, a migration that refuses when a NULL row exists, contract 0.6.0 with a non-nullable `changedBy`, and the prototype's schemas (PO proxy, coordinator 2026-12-12, "Q3 A"). The pull request says whether the narrowing touches a request body or only responses, and names any affected client of the contract.

### Technical decisions of this spec

- The four `changedBy` fields are response-only. The server sets them from the signed-in user, and no request body carries them, so the narrowing touches only responses. The prototype (`web/`) is the contract's only client. report-service is an upstream that formula-maker calls; it does not read this contract. `contracts/idp.yaml` holds no signer.
- The canon `contracts/openapi.yaml` changes directly (design-first, no draft under `specs/095-catalogue-signer-required/contracts/`). In the 0.x versioning of the contract rules, a narrower type bumps the minor version: 0.5.0 → 0.6.0.
- The migration checks first and fails with a message naming the table when a row has no signer. It never fills in a signer, because one cannot be invented after the fact (NFR-02).
- #95 R2-2 (a parenthetical in the merged spec of #94) is resolved outside this change: specs are history (constitution II).

## User Scenarios & Testing *(mandatory)*

The readers are regulatory and senior technologists, who rely on the audit trail, and the teams that build on the contract (the prototype, then T-12).

### User Story 1 - The database refuses a catalogue change without its signer (Priority: P1)

Every raw material, ingredient, limit and limit change names the user who last changed it, or who made it. The System user signs the initial load. A change that would leave the signer empty is refused, whatever code path makes it.

**Why this priority**: NFR-02 (audit trail). Today only the application code guarantees the signer (#95 R2-1).

**Independent Test**: after the migration, inserting or updating a row of any of the four tables without a signer fails; every existing row keeps its signer.

**Acceptance Scenarios**:

1. **Given** the migrated database, **When** a raw material, ingredient, limit or limit change is written without a signer, **Then** the database refuses it.
2. **Given** a database with a catalogue row that has no signer, **When** the migration runs, **Then** it stops with an error naming the table, and changes nothing.
3. **Given** the catalogue after the initial load, **When** a user reads it, **Then** every record names its signer, the System user for loaded records.

### User Story 2 - The contract promises a signer (Priority: P1)

`RawMaterial.changedBy`, `Ingredient.changedBy`, `Limit.changedBy` and `LimitChange.changedBy` are always a user reference, never null. A client no longer handles a null that never comes.

**Why this priority**: the contract and the models must agree (constitution VI; af-derive-model step 3).

**Independent Test**: the contract gates pass against contract 0.6.0, and the prototype's schemas refuse a null signer.

**Acceptance Scenarios**:

1. **Given** contract 0.6.0, **When** a raw material, an ingredient with its limits or a limit's history is read, **Then** each `changedBy` is a user reference.
2. **Given** the prototype's domain schemas, **When** a mock answer has a null `changedBy`, **Then** the schema refuses it.

### Edge Cases

- A row without a signer already in a database: the migration refuses and names the table, and an operator fixes the row by hand. None exists: the initial load and every write path sign the row.
- The System user's account is never deleted: the foreign keys stay `ON DELETE RESTRICT`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The domain model MUST give the four relations "user last changed raw material / ingredient / limit" and "user makes limit change" the cardinality 1 at the user end.
- **FR-002**: The data model and `schema.sql` MUST make `changed_by_user_account_key` of `raw_material`, `ingredient`, `ingredient_limit` and `limit_change` required, with the relationships `1 : 0..n`.
- **FR-003**: A migration MUST make the four columns `NOT NULL`. It MUST first check for rows without a signer, and refuse with the table's name if one exists.
- **FR-004**: The contract MUST be 0.6.0, with `changedBy` of RawMaterial, Ingredient, Limit and LimitChange a required `UserRef` that is never null, and a "Changes from 0.5.0" note.
- **FR-005**: The backend's response models and the prototype's domain schemas and mocks MUST treat the signer as always present.
- **FR-006**: No request body, operation, status or error code changes.

### Key Entities

- **Raw material, ingredient, limit, limit change**: each names the user account that last changed it, or that made the change. That account is a person, or the System user for the initial load.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 0 catalogue records without a signer can be stored: the database refuses each of the four kinds.
- **SC-002**: The domain model, the data model, the generated schema, the migrations, the contract and the prototype agree: the model checks, the schema comparison, the contract gates and the prototype's tests all pass.
- **SC-003**: #95 R2-1 has the resolution "fixed", naming this pull request.

## Assumptions

- No database outside development holds data yet (stage P4, nothing in production), so no expand/contract steps are needed (GR-DATA-017).
- The System user exists in every database since migration 0001/0002 and signs the initial load (0003).

## Sources *(mandatory)*

| Source | Used for |
|---|---|
| #95 R2-1 (deferred review findings of #94, US-11) | the finding |
| NFR-02, FR-03, FR-39 | who changed what; the System user for the initial load; the history of limits |
| specs/094-raw-material-catalogue-backend/review.md round 2 | where the finding was raised |
| PO proxy (coordinator) 2026-12-12, Q3 A | the scope |
| core ADR-0039 (model changes after P3), core ADR-0054 (deferred findings before the next stage move) | the path and why now |
