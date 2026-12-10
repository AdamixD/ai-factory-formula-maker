# Feature Specification: Raw material catalogue with inactive raw materials and the initial load, on the backend

**Feature Branch**: `feat/94-raw-material-catalogue-backend`

**Created**: 2026-12-10

**Status**: Draft

## Clarifications

### Session 2026-12-10 (grounded input)

US-11 feature grilling with the product owner through the coordinator session acting as the product owner's proxy; answers of 2026-12-10 (round 1: "yes to Q1, Q2, Q4, Q5, Q6, Q7, Q8 and Q9 as recommended. Q3 is changed"; round 2: "Q10 A"). Earlier decisions: the E4 epic grilling #79 P1 (catalogue scope), P3 (application roles of ADR-0002), P8 (FR-03 loaded as written); T-11 grilling P1 A (`specs/081-fastapi-stack`, 2026-12-09: "System" signs automatic changes and the initial load of the catalogue and limits); US-10 (`specs/090-ingredient-dictionary-backend`: the dictionary, its limits and history, the System user named `System`); the accepted prototype's catalogue (`specs/011-raw-material-catalogue`, Clarifications 2026-12-03, research R5 and R6).

- Q: How does the initial load run? → A: As a data migration that runs once with the schema upgrade in every environment, so a new database always starts with the catalogue and limits, and later edits by users are never overwritten (PO proxy 2026-12-10, Q1).
- Q: What does the initial load hold? → A: The accepted prototype's initial data (`specs/011-raw-material-catalogue/research.md` R5, `web/src/mocks/data/raw-materials.ts`, `web/src/mocks/data/ingredients.ts`), taken from SRC-03@v1 §Surowce, §Limity and SRC-02@v1 §5.1, without the records invented for the prototype: S-017 "D-Pantenol 75 L" with the ingredient Panthenol, and the ingredient Allantoin, were RECONSTRUCTED data that existed only to show a deletion, so they are left out. The load holds S-001…S-016 without prices (CR-002), with S-003's "Glycerine" mapped to the ingredient Glycerin; 15 ingredients; 32 limits as R5 (research R2 lists them). Texts stay in Polish as in the sources. The first code a user gets is S-017 (PO proxy 2026-12-10, Q2).
- Q: Does the initial load write limit history? → A: Yes: one limit change "saved" per loaded limit (32), signed by the System account, at the load's moment, so the history of every limit starts with where it came from (BR-27). Every later limit change is made by a person (FR-39) (PO proxy 2026-12-10, Q3, changed from the recommendation "by nobody" by T-11 P1 A).
- Q: How are outer spaces and blank texts of a raw material treated? → A: The trade name, function and supplier are stored without outer whitespace; a text of whitespace only is refused with 422 at its field and the code `raw-material-text-blank` of a new invariant `raw-material-text` (a vector file, named by `x-invariants` on the three properties of `RawMaterialInput`); contract 0.3.4, not breaking. Trade names need not be unique (S-002 and S-003 are two glycerins) (PO proxy 2026-12-10, Q4).
- Q: What if the ingredient of a raw material does not exist (create or update)? → A: 409 `ingredient-unknown`: the ingredient is not in the dictionary (it may have been deleted). `createRawMaterial` gets a 409 response; the code is named in both operations' descriptions; contract 0.3.4, not breaking (PO proxy 2026-12-10, Q5). The prototype answered a field error; core's behaviour gate accepts a 422 for schema-valid data only for an invariant of the request, and a rule over stored data is not one.
- Q: Which refusals guard a used raw material? → A: Deleting a raw material used in any formula line → 409 `raw-material-in-use` (mark it inactive instead, BR-14); changing the ingredient of a raw material used in any formula line → 409 `raw-material-composition-locked` (add a new raw material, BR-22). Changing the trade name, function or supplier, or sending the same ingredient, is always allowed, also for an inactive raw material (PO proxy 2026-12-10, Q6).
- Q: What does "used in a formula line" mean before formulas exist (US-12)? → A: A raw material is used when any line of any version of any formula holds it, whatever the version's state (drafts, discarded and superseded versions included), as BR-14 says "any formula line". The details list those formulas with the names of those versions, newest first ("v3 A" style, `specs/029-parallel-variants` research R9), and the list says whether a raw material is used. Tests place formulas and lines directly in the database (PO proxy 2026-12-10, Q7).
- Q: How is a raw material made inactive or active? → A: Any raw material may be made inactive or active again, used or not. Setting the status it already has answers 200 and records nothing; a real change records who and when. An inactive raw material can still be edited and, when unused, deleted. What inactive means for formula lines (not chosen for new lines, marked in versions, warned in drafts) comes with US-12 (PO proxy 2026-12-10, Q8).
- Q: What does the catalogue list hold? → A: Every raw material, active and inactive, ordered by the number of its code (S-002 before S-010, S-1000 after S-999); the server neither filters nor pages – the screen filters (prototype R7), and the catalogue holds tens of rows (PO proxy 2026-12-10, Q9).
- Q: Who signs the initial load? → A: "System" signs the whole load: the 32 limit changes and the loaded raw materials, ingredients and limits (T-11 P1 A, 2026-12-09). The earlier wording "null for the initial load" / "null after the initial load" contradicts T-11 P1 A and is corrected as text only in ten places (the PO proxy's question counted the four relationship notes as one place): the contract's `RawMaterial.changedBy` and `LimitChange.changedBy` (0.3.4), the definitions of `changed_by_user_account_key` of `raw_material`, `ingredient`, `ingredient_limit` and `limit_change` in `docs/data-model.md` (through `af-derive-model`; `schema.sql` unchanged in its tables, columns, types, keys and constraints – the generator carries the four definitions into its `COMMENT ON COLUMN` lines, and the migration sets the same comments in the database) and the notes of the relationships "user last changed raw material / ingredient / limit" and "user makes limit change" in `docs/domain-model.md`. Not breaking: the fields stay nullable (PO proxy 2026-12-10, Q10).

### Technical decisions of this spec

Settled from core v0.3.5 (`af-fastapi`, `docs/tech.md` "Stack fastapi") and US-10; none changes what a user may do.

- A raw material code is the next number after the highest ever given (prototype R6; data model "never given again"), taken from a database sequence that the initial load starts after S-016, so a deleted code is never given again; the sequence is not part of the logical model (research R3).
- The six operations of `contracts/openapi.yaml` marked `x-planned: US-11` lose their marker. With Q4, Q5 and Q10 the contract moves from 0.3.3 to 0.3.4 (0.x patch) with a "Changes from 0.3.3" section, and the pull request says `Not breaking: <reason>`.
- The invariant registry gets the entry `raw-material-text`, wrapping the type the endpoint uses.
- The objects the canon nests in `RawMaterial` (the items of `composition` and `usedIn`) become named components of the same shape, `RawMaterialComposition` and `RawMaterialUsage`, as US-10 did for the ingredient (research R7); `setRawMaterialStatus` says in its description that the status it already has changes nothing (Q8).

## User Scenarios & Testing *(mandatory)*

The users are the senior technologist (keeps the raw material catalogue, role `RawMaterial.Editor`) and every role that reads the catalogue (`RawMaterial.Reader`). Until the prototype switches to the backend (T-12), they reach it through the API with a token of the company's identity provider.

### User Story 1 - The product starts with the catalogue and limits of the sources (Priority: P1)

A new installation of formula-maker already holds the raw materials of the source sheet and the ingredients with their legal and internal limits, the procedure's internal limits winning over the sheet's, so nobody types them in.

**Why this priority**: FR-03 is Must; every formula (US-12) needs raw materials and limits.

**Independent Test**: on a database built by the migrations, read the catalogue, the dictionary and the history of a limit.

**Acceptance Scenarios**:

1. **Given** a new database, **When** a reader lists the raw materials, **Then** they get S-001…S-016 with the trade name, function, supplier and INCI name of SRC-03@v1, all active, none used, and no S-017.
2. **Given** a new database, **When** a reader reads S-003 "Glycerine Pharma", **Then** its composition is the ingredient Glycerin at 100 %, the same ingredient as S-002's.
3. **Given** a new database, **When** a reader reads the ingredient Niacinamide, **Then** its internal limits are 5.000 % for leave-on and rinse-off with the source "PR-RD-04 pkt 5.1", not the sheet's 10 %.
4. **Given** a new database, **When** a reader reads Phenoxyethanol, **Then** it has the legal limits 1.000 / 1.000 ("CosIng – zał. V") and the internal limits 0.800 / 1.000 ("PR-RD-04 pkt 5.1"), and its effective leave-on limit is 0.800 % (internal).
5. **Given** a new database, **When** a reader reads Aqua, **Then** both its legal limits are not restricted, with the source "decyzja PO 2026-12-03" and no verification date; Ethylhexylglycerin has no limit at all.
6. **Given** a new database, **When** a reader reads the history of any loaded limit, **Then** it has exactly one change `saved` with no previous limit, made by "System"; every loaded raw material, ingredient and limit shows "System" as the one who changed it last.
7. **Given** a user has changed a loaded raw material, **When** the database is upgraded again, **Then** the change stays.

---

### User Story 2 - The senior technologist keeps the raw material catalogue (Priority: P1)

The senior technologist adds a raw material with its trade name, function, supplier and the one ingredient it consists of; the system gives it the next code. They change it later and delete one that no formula uses; every reader sees the catalogue and a raw material's details with the formulas that use it.

**Why this priority**: FR-30 is Must; formulas pick their lines from this catalogue.

**Independent Test**: with a senior technologist's token, create, change, read, list and delete raw materials; with a reader's token, list and read only.

**Acceptance Scenarios**:

1. **Given** the initial load, **When** the senior technologist adds " Gliceryna roślinna " of the ingredient Glycerin, **Then** it is stored as "Gliceryna roślinna" with the code S-017, active, its composition Glycerin at 100 %, the caller as the one who changed it last, and used in no formula.
2. **Given** S-017 was deleted, **When** another raw material is added, **Then** it gets S-018, never S-017 again.
3. **Given** a form whose trade name, function or supplier is whitespace only, **When** it is saved, **Then** the request is refused with 422 `raw-material-text-blank` at that field.
4. **Given** an ingredient that does not exist, **When** a raw material is added or changed to it, **Then** the request is refused with 409 `ingredient-unknown` and nothing changes.
5. **Given** a raw material used in a formula line, **When** the senior technologist changes its trade name, function or supplier, **Then** the change is saved; **When** they change its ingredient, **Then** the request is refused with 409 `raw-material-composition-locked`.
6. **Given** a raw material used in a formula line of any version (a draft, a discarded or a superseded one included), **When** the senior technologist deletes it, **Then** the request is refused with 409 `raw-material-in-use`; **Given** one used nowhere, **Then** it is deleted with its composition, and its ingredient stays.
7. **Given** a raw material used in versions v2 and v3 A of a formula, **When** a reader reads it, **Then** its details list that formula's number and name with the versions "v3 A" and "v2", and the catalogue list marks it as used.
8. **Given** a user without the editor role, **When** they try to add, change, delete or change the status, **Then** the request is refused with 403; a user without the reader role cannot list or read.

---

### User Story 3 - The senior technologist marks a raw material inactive (Priority: P2)

A raw material that should no longer go into new formulas is marked inactive, and can be made active again; a used one cannot be deleted but can be made inactive.

**Why this priority**: FR-04 is Must, but its effect inside formulas comes only with US-12; this story stores the status and shows it.

**Independent Test**: change the status of used and unused raw materials and read them.

**Acceptance Scenarios**:

1. **Given** an active raw material used in a formula, **When** the senior technologist marks it inactive, **Then** it is inactive, the caller and the time are recorded as its last change, and the list shows it as inactive.
2. **Given** an inactive raw material, **When** it is marked active, **Then** it is active again.
3. **Given** an inactive raw material, **When** it is marked inactive again, **Then** the answer is 200 and its last change stays as it was.
4. **Given** an inactive raw material used nowhere, **When** it is changed or deleted, **Then** the change or the deletion succeeds.

---

### Edge Cases

- An unknown raw material identifier answers 404 `raw-material-not-found` on read, change, status and delete, and records nothing.
- Two raw materials added at the same moment get two different codes.
- A raw material whose ingredient is deleted cannot exist: an ingredient is deleted only while no raw material consists of it (BR-23, US-10).
- Sending the ingredient a used raw material already has is not a composition change.
- The code number grows past 999 (S-1000); the list orders by the number, not by the text.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The database MUST hold after its migrations the initial load of FR-03: the raw materials S-001…S-016, their 15 ingredients and the 32 limits of research R2, each loaded record and each limit's change `saved` signed by the System user at the load's moment, and nothing invented for the prototype (Q1, Q2, Q3, Q10).
- **FR-002**: The initial load MUST run once; a later upgrade MUST NOT change or repeat it (Q1).
- **FR-003**: The system MUST let `RawMaterial.Editor` add a raw material with a trade name, function, supplier and one ingredient of the dictionary at 100 % (BR-15), giving it the next code after the highest ever given and the status active (FR-30).
- **FR-004**: The system MUST store the trade name, function and supplier without outer whitespace and refuse one of whitespace only with 422 `raw-material-text-blank` at its field (Q4).
- **FR-005**: The system MUST refuse a raw material whose ingredient is not in the dictionary with 409 `ingredient-unknown` (Q5).
- **FR-006**: The system MUST let `RawMaterial.Editor` change a raw material's trade name, function, supplier and ingredient, refusing a change of the ingredient while any formula line uses it with 409 `raw-material-composition-locked` (BR-22, Q6).
- **FR-007**: The system MUST let `RawMaterial.Editor` delete a raw material that no formula line uses, and refuse it otherwise with 409 `raw-material-in-use` (BR-14, FR-04, Q6, Q7).
- **FR-008**: The system MUST let `RawMaterial.Editor` mark any raw material inactive or active, recording who and when only for a real change (FR-04, Q8).
- **FR-009**: The system MUST let `RawMaterial.Reader` list every raw material ordered by code number, each with its code, trade name, INCI name, function, supplier, status and whether a formula line uses it, and read one with its composition, who changed it last and when, and the formulas whose versions use it with those versions' names, newest first (Q7, Q9).
- **FR-010**: The system MUST record who changed a raw material last and when on every change (NFR-02).
- **FR-011**: The system MUST answer 404 for an unknown raw material and refuse each operation to a caller without its application role with 403 (FR-20, ADR-0002).
- **FR-012**: The contract, the logical data model and the domain model MUST say that the System user signs the initial load (Q10), and the contract MUST describe the refusals of FR-004 and FR-005 (0.3.4).

### Key Entities

- **Raw material**: a trade product with its code S-NNN (never given again), trade name, function, supplier, status (active or inactive) and who changed it last and when.
- **Composition**: the one ingredient a raw material consists of, at 100 % in the first release (BR-15); fixed once a formula line uses the raw material (BR-22).
- **Ingredient, limit, limit change**: the dictionary of US-10, filled by the initial load.
- **Formula, version, line**: read only to tell whether and where a raw material is used; written only by later stories.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All six operations of the raw material catalogue answer as the contract describes, and none is left planned for this story.
- **SC-002**: A new database holds exactly 16 raw materials, 15 ingredients, 32 limits and 32 limit changes, every value equal to research R2, and every loaded record signed by "System".
- **SC-003**: Every case of the vector `raw-material-text` gets its expected verdict and code, and a refusal through the API carries the same code at the same field.
- **SC-004**: No code is given twice in the tests, deleted ones included.
- **SC-005**: The database built from the migrations equals the logical model's DDL, and all product CI jobs pass on the pull request.

## Assumptions

- The initial load's moment is the time of the migration's transaction.
- The procedure's limits keep the prototype's verification date 2026-06-15 (the day the procedure took effect) and the sheet's limits its date 2026-09-02, as research R5 of the prototype; regulatory confirms them later (FR-03 "to be confirmed by regulatory").
- A version name is the version number with its variant letter when it has one ("v3 A", "v2"), as prototype v1 shows it.
- Out of scope: what inactive means for formula lines, versions and drafts (US-12); formulas (US-12 to US-14); the prototype (T-08, T-12); Bug #41; the deferred findings of #87; any change of ai-factory-core.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #94 | issue body, 2026-12-10 | scope, operations, acceptance |
| #79 | E4 epic grilling P1, P3, P8 | catalogue scope, application roles, FR-03 loaded as written |
| US-11 | `docs/roadmap.md` (E4) | the roadmap item |
| FR-03, FR-04, FR-30, NFR-02 | `docs/requirements/requirements.md` | initial load, inactive raw materials, catalogue, audit trail |
| FR-28, FR-39 | `docs/requirements/requirements.md` | the limits and their history the load fills |
| BR-14, BR-15, BR-22, BR-23, BR-27 | `docs/domain-model.md` | delete, composition and history rules |
| ADR-0002 | `docs/adr/ADR-0002-company-sign-in-with-application-roles-assigned-to-directory-groups.md` | application roles per operation |
| SRC-03@v1 §Surowce, §Limity | `docs/sources/SRC-03-raw-materials-and-limits/v1/content.md` | raw materials and limits of the load |
| SRC-02@v1 §5.1 | `docs/sources/SRC-02-formulation-procedure/v1/content.md` | the procedure's internal limits |
| T-11 | `specs/081-fastapi-stack` (Clarifications P1 A) | the System user signs the initial load |
| US-10 | `specs/090-ingredient-dictionary-backend` | the dictionary, limits, history, System user, slices |
| prototype catalogue | `specs/011-raw-material-catalogue` (Clarifications 2026-12-03, research R5, R6), `web/src/mocks/data/raw-materials.ts`, `web/src/mocks/data/ingredients.ts` | the initial data, codes never given again |
| prototype variants | `specs/029-parallel-variants` research R9 | version names in a raw material's usage |
| `contracts/openapi.yaml` | 0.3.3 | the six operations, their schemas and statuses |
| `docs/data-model.md`, `docs/generated/schema.sql` | develop `fe905e5` | tables of the catalogue |
| core `af-fastapi` | v0.3.5 | slices, audit, invariant registry |
