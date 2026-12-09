# Feature Specification: Signed-in user and the ingredient dictionary with limits on the backend

**Feature Branch**: `feat/90-ingredient-dictionary-backend`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "US-10 (#90): the signed-in user (`/me`) and the ingredient dictionary with its limits, their verification and history, and the impact preview of a limit change that feeds the compliance flag, on the backend against contract 0.3.x; the first story on the database: the baseline migration and a model of every table of `docs/generated/schema.sql`. Grounded input from the feature grilling with the product owner 2026-12-09 (Q1–Q8)."

## Clarifications

### Session 2026-12-09 (grounded input)

US-10 feature grilling with the product owner through the coordinator session, answers of 2026-12-09 ("Q1–Q8 all yes", Q9 "A"). Earlier decisions: the E4 epic grilling #79 P1–P3 (catalogue scope, `x-planned` owners, application roles of ADR-0002), T-11 (`specs/081-fastapi-stack`: the System user, a user's name and last sign-in empty only within the request that creates the account, the baseline migration moved to US-10, research R7), T-09 (`specs/082-invariant-vectors`: the codes and pointers of `share`, `limit-form`, `verification-date`).

- Q: The sign-in token's name does not reach the product's code (core v0.3.4 gives the caller only as an identifier with roles), so how does a user's account get its name? → A: The account's name is the caller's directory identifier as a stand-in, refreshed from the caller's name as soon as core provides one; a core candidate asks for it. Records show the identifier instead of the name until then; the contract and the data model do not change (PO 2026-12-09, Q1 A: "the subject stand-in is fine for the pilot").
- Q: When is a user's account created, and what is the last sign-in before the browser sign-in exists (T-12)? → A: Asking for the signed-in user (`getCurrentUser`) is the sign-in: it creates the account when it is missing, fills its name and sets the last sign-in to now. Any other request that writes creates a missing account the same way (name and last sign-in filled, NFR-02) without moving the last sign-in of an existing account; other reads create nothing (PO 2026-12-09, Q2).
- Q: How do the compliance flag and the impact preview work before any formula exists (US-12, US-13)? → A: The real BR-16 computation is built now, as one rule that US-12 reuses for the flag of the formula list and a formula; nothing about the flag is stored (computed on request), so a saved limit stores only the limit and its change. Tests put approved versions straight into the database. No stub (PO 2026-12-09, Q3).
- Q: Which versions does the impact preview list? → A: The versions in force (approved, not superseded) of the limit's product type that would carry the compliance flag because of this ingredient after the change – BR-16 with the previewed limit in place of the current one – already flagged ones included, ordered by formula number, as prototype v1 does (PO 2026-12-09, Q4).
- Q: Whose "today" counts for a verification date? → A: The calendar date in Poland (Europe/Warsaw): a verification date after it is refused, and a verification records it (PO 2026-12-09, Q5).
- Q: When are two ingredient names the same, and how are renames and deletions refused? → A: A name is stored without outer spaces; names that differ only in letter case or outer spaces are the same ingredient, with no other matching (as US-02). Refusals: 409 `ingredient-name-taken` when creating or renaming to a name another ingredient has; 409 `ingredient-in-use` when renaming or deleting an ingredient that a raw material consists of (BR-23). Renaming to the same name is allowed (PO 2026-12-09, Q6).
- Q: What happens to a limit that does not exist? → A: Removing or verifying a limit the ingredient does not have answers 404 and records nothing. Saving a limit equal to the current one is still recorded as a change (BR-27: every save is kept) (PO 2026-12-09, Q7).
- Q: How is an INCI name or a limit source of spaces only refused (the contract allows one space; stored trimmed it would be empty, and the behaviour gate accepts a 422 for a valid body only for a named invariant)? → A: Two invariants with vector files in this story, named in the contract with `x-invariants`: `inci-name` (code `inci-name-blank` at `/inciName`, on create and rename) and `limit-source` (code `limit-source-blank` at `/sourceDesc`, on saving a limit); a blank text counts as missing, as T-09 decided for text conditions; contract 0.3.3, not breaking (PO 2026-12-09, Q9 A).
- Q: What do a verification and a removal record? → A: A verification keeps the limit's form and source, sets its verification date to today and records a change `verified` whose previous and new forms are the same; a removal records `removed` with the removed limit's source and verification date and no new form. Every save, verification and removal also sets who changed the ingredient last and when (PO 2026-12-09, Q8).
- Q: Gate 3 sends an INCI name, a source or a text condition with a NUL character; PostgreSQL cannot store it and core answers 422 `text_invalid`, which core's own gate 3 refuses for schema-valid data. Does the product change its vectors, strip NUL or narrow the canon? → A: None of these: it is a contradiction inside core, fixed in core T-58 (AdamixD/ai-factory-core#441, finding 19); US-10 merges after formula-maker syncs to the core release with T-58 (PO 2026-12-09; research R14).

### Technical decisions of this spec

Settled from core v0.3.4 (`af-fastapi`, `docs/tech.md` "Stack fastapi") and the earlier items; none changes what a user may do.

- The baseline migration is `scripts.baseline_migration`'s frozen copy of `schema.sql` with the System user's row; a second migration names that row `System` (T-11 data model: "`System` for the System user (US-10)"), because the baseline seed leaves the name empty. Every table of `schema.sql` gets a typed model in this story, also the tables later stories fill (the database checks compare all of them).
- The eleven operations of `contracts/openapi.yaml` marked `x-planned: US-10` lose their marker. No operation, schema shape or response changes: the contract moves from 0.3.2 to 0.3.3 (0.x patch) with a "Changes from 0.3.2" section, and the pull request says `Not breaking: <reason>`.
- The invariant registry gets the entries `share`, `limit-form`, `verification-date`, `inci-name` and `limit-source`, each wrapping the type the endpoint uses; the vectors of T-09 are not changed.

## User Scenarios & Testing *(mandatory)*

The users are regulatory (keeps the ingredient dictionary and its limits), every role that reads the dictionary, and every signed-in user. Until the prototype switches to the backend (T-12), they reach it through the API with a token of the company's identity provider.

### User Story 1 - Regulatory keeps the ingredient dictionary (Priority: P1)

Regulatory adds an ingredient by its INCI name, renames or deletes one that no raw material consists of yet, and every reader sees the dictionary with the effective limit of each product type and what waits for verification.

**Why this priority**: every limit, raw material (US-11) and formula (US-12) refers to an ingredient; nothing else in E4 works without the dictionary.

**Independent Test**: with a regulatory token, create, rename, read, list and delete ingredients; with a reader's token, list and read only.

**Acceptance Scenarios**:

1. **Given** no ingredient "Glycerin", **When** regulatory adds " Glycerin ", **Then** it is stored as "Glycerin", answered with its identifier, no limits, no raw materials, and regulatory as the one who changed it last.
2. **Given** "Glycerin" exists, **When** regulatory adds or renames another ingredient to "glycerin", **Then** the request is refused with 409 `ingredient-name-taken`.
3. **Given** a raw material consists of "Niacinamide", **When** regulatory renames or deletes it, **Then** the request is refused with 409 `ingredient-in-use` and nothing changes.
4. **Given** the dictionary, **When** any user with the reader role lists it, **Then** each row shows the effective limit for leave-on and rinse-off, the oldest verification date, whether it waits for verification and how many raw materials consist of it.
5. **Given** a user without the editor role, **When** they try to add, rename or delete, **Then** the request is refused with 403.

---

### User Story 2 - Regulatory saves, verifies and removes limits with a full history (Priority: P1)

Regulatory saves the legal or internal limit of an ingredient for leave-on or rinse-off products – a number, a text condition or not restricted – with its source and verification date, confirms later that it verified a limit, or removes it. Every change is kept, and anyone with the reader role reads the history.

**Why this priority**: FR-28 and FR-39 are Must; the limit check of formulas (US-12) reads these limits.

**Independent Test**: save, change, verify and remove limits of one ingredient, then read the ingredient and its history.

**Acceptance Scenarios**:

1. **Given** an ingredient without limits, **When** regulatory saves the legal leave-on limit "0.5" with a source and today's date, **Then** the ingredient shows it, the effective leave-on limit is 0.5 % (legal), and the history has one change `saved` with no previous and the new limit.
2. **Given** a saved limit, **When** regulatory saves the same values again, **Then** a second change is recorded.
3. **Given** a saved limit, **When** regulatory verifies it, **Then** its verification date becomes today (in Poland) and the history has a change `verified` with the same previous and new form.
4. **Given** a saved limit, **When** regulatory removes it, **Then** the ingredient no longer has it, the limit for that product type is missing when it was the only one, and the history has a change `removed` with the removed limit as previous.
5. **Given** an ingredient without an internal rinse-off limit, **When** regulatory removes or verifies it, **Then** the answer is 404 and nothing is recorded.
6. **Given** a form that breaks a rule, **When** regulatory saves it, **Then** the request is refused with 422 and the vector's code at the field: a value that is not a share (`share-format`, `share-not-positive`, `share-above-hundred` at `/maxSharePct`), a missing or forbidden value or condition (`limit-value-missing`, `limit-value-not-allowed` at `/maxSharePct`; `limit-condition-missing`, `limit-condition-not-allowed` at `/conditionDesc`), a verification date after today (`verification-date-in-future` at `/verificationDate`).
7. **Given** several changes, **When** a reader asks for the history, **Then** they get every change, newest first, with who made it and when.

---

### User Story 3 - Regulatory sees which approved formulas a limit change would flag (Priority: P2)

Before saving a stricter limit, regulatory previews which versions in force would become not compliant with it.

**Why this priority**: FR-37 is Should; it protects production from formulas that no longer meet a limit, but formulas reach the backend only with US-12 and US-13.

**Independent Test**: with approved versions placed in the database, preview a limit and compare the list with BR-16.

**Acceptance Scenarios**:

1. **Given** an approved leave-on version whose ingredient total of "Phenoxyethanol" is 0.8 % and whose applied limit was 1 %, **When** regulatory previews the legal leave-on limit 0.5 %, **Then** that version is listed with its formula number and version number.
2. **Given** the same version, **When** regulatory previews 0.9 %, **Then** it is not listed (the total is within the limit).
3. **Given** a version whose applied limit was a text condition and whose total is 2 %, **When** regulatory previews 1 %, **Then** it is listed; **When** the previewed limit is 1 % but its own applied limit was 0.5 % already, **Then** it is not listed (the new limit is not lower).
4. **Given** a rinse-off version or a superseded version, **When** regulatory previews a leave-on limit, **Then** neither is listed.
5. **Given** any preview, **Then** nothing is saved and the history does not change.

---

### User Story 4 - Every user sees who they are signed in as (Priority: P2)

A signed-in user asks who they are and gets their account's identifier, name and application roles; the first time, their account is created.

**Why this priority**: the prototype needs it from T-12; records need the account (NFR-02).

**Independent Test**: call `/me` with tokens of different personas.

**Acceptance Scenarios**:

1. **Given** a user with no account, **When** they ask who they are, **Then** an account is created with their directory identifier, a name (Q1) and the last sign-in now, and the answer lists the roles their token carries.
2. **Given** an existing account, **When** they ask again, **Then** the same identifier is answered and the last sign-in moves to now.
3. **Given** a user with no account, **When** their first request saves something, **Then** the change names their new account, which has a name and a last sign-in.
4. **Given** a token without `Formula.Viewer`, **When** it asks who it is, **Then** the answer is 403.

### Edge Cases

- A name of spaces only is refused with 422 `inci-name-blank`, a source of spaces only with `limit-source-blank` (Q9); a name longer than 120 characters with 422.
- An unknown ingredient identifier answers 404; an identifier that is not a UUID, or an unknown kind or product type in the path, answers 422.
- A text condition of spaces only counts as missing (`limit-condition-missing`).
- Deleting an ingredient deletes its limits and their history with it (BR-27); it is refused while a raw material consists of it.
- An effective limit with a numeric and a text limit for the same product type is the number, and its text conditions are listed for acknowledgement (BR-05, BR-08); equal legal and internal numbers name the legal one.
- An ingredient with no limit for a product type, or a limit without a verification date, waits for verification; its oldest verification date is empty when any limit has none.
- Two users saving the same limit at once both get their change recorded in order; the last one is in force.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST answer the signed-in user with their account's identifier, name and the application roles their token carries, creating the account when it is missing and setting its last sign-in to now (Q1, Q2).
- **FR-002**: The system MUST create a missing account on any request that writes, with its directory identifier, its name and its last sign-in, so that every record names who acted (NFR-02).
- **FR-003**: The system MUST let `Ingredient.Editor` create, rename and delete ingredients, storing the name without outer spaces, refusing a blank name (422 `inci-name-blank`, Q9), and refusing a name another ingredient has in any letter case (409 `ingredient-name-taken`) and a rename or deletion while a raw material consists of the ingredient (409 `ingredient-in-use`; BR-23).
- **FR-004**: The system MUST let `Ingredient.Reader` list the dictionary, each ingredient with its effective limit for leave-on and rinse-off (BR-05), its oldest verification date, whether it waits for verification and its raw material count, and read one ingredient with its limits and the raw materials that consist of it.
- **FR-005**: The system MUST let `Ingredient.Editor` save the legal or internal limit of an ingredient for a product type as a number (greater than 0, at most 100, three decimals), a text condition or not restricted, with its source and a verification date not after today in Poland, refusing a broken form with the codes of the vectors `share`, `limit-form`, `verification-date` and `limit-source` at their pointers (FR-28).
- **FR-006**: The system MUST record every save, verification and removal of a limit as a limit change with the previous and new form, the kind, the product type, the source, the verification date, who made it and when, never changed afterwards, and let `Ingredient.Reader` read an ingredient's changes newest first (FR-39, BR-27).
- **FR-007**: The system MUST let `Ingredient.Editor` verify a limit (verification date today in Poland) and remove a limit, answering 404 without recording anything when the limit does not exist (Q7, Q8).
- **FR-008**: The system MUST set who changed an ingredient last and when on every change of the ingredient or its limits.
- **FR-009**: The system MUST compute the compliance flag of a version in force by BR-16 on request, without storing it, and offer that computation for the formula reads of US-12.
- **FR-010**: The system MUST let `Ingredient.Editor` preview, without saving anything, the versions in force of the limit's product type that the previewed form would flag because of this ingredient, already flagged ones included, ordered by formula number (FR-37, Q4).
- **FR-011**: The system MUST refuse each operation to a caller without its application role with 403 (FR-20, ADR-0002).
- **FR-012**: The database MUST be created by migrations that equal `docs/generated/schema.sql`, with the System user named `System`.

### Key Entities

- **User account**: the record of a user of the company directory – identifier of the sign-in, name, last sign-in; the System user signs what no person does.
- **Ingredient**: an INCI name of the dictionary, with who changed it last and when.
- **Limit**: the legal or internal limit of an ingredient for leave-on or rinse-off products – a number, a text condition or not restricted – with its source and verification date; at most one per kind and product type (BR-21).
- **Limit change**: one save, verification or removal of a limit, kept forever with the ingredient.
- **Version in force, applied limit**: an approved version and the effective limits recorded at its approval (BR-16), read by the compliance flag and the preview; written only by later stories.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All eleven operations of the signed-in user and the ingredient dictionary answer as the contract describes, and none is left planned for this story.
- **SC-002**: Every case of the five vectors `share`, `limit-form`, `verification-date`, `inci-name` and `limit-source` gets its expected verdict and code, and a refusal through the API carries the same code at the same field.
- **SC-003**: Every save, verification and removal made in the tests appears once in the history, in order, with its author; a refused or 404 request leaves the history unchanged.
- **SC-004**: The impact preview agrees with BR-16 on every acceptance scenario of User Story 3.
- **SC-005**: The database built from the migrations equals the logical model's DDL, and all product CI jobs pass on the pull request; gate 3's NUL case is core-side and passes after the sync with core T-58 (Clarifications, research R14).

## Assumptions

- "Today" is the date in Europe/Warsaw at the moment of the request.
- An ingredient total of a version is the sum over its lines of the line's share (the q.s. line's share is 100 % minus the other lines) times the composition share of the ingredient in the raw material, in thousandths of a percent, as the prototype computes it (BR-04, BR-02).
- A version in force without an applied limit for an ingredient is treated as one whose applied limit was not a number (missing).
- The dictionary is empty until US-11's initial load; raw materials and formulas come with US-11 and US-12, so the tests place them directly in the database.
- Out of scope: the initial load and raw materials (US-11), formulas (US-12 to US-14), the prototype (T-08, T-12), browser sign-in (T-12), Bug #41, the deferred findings of #87, any change of ai-factory-core.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #90 | issue body, 2026-12-09 | scope, operations, acceptance |
| #79 | E4 epic grilling P1, P2, P3 | catalogue scope, `x-planned` owners, application roles |
| US-10 | `docs/roadmap.md` (E4) | the roadmap item: baseline migration, models, System user, the account's name and last sign-in |
| FR-20, FR-28, FR-37, FR-39, NFR-02 | `docs/requirements/requirements.md` | roles, limits, compliance flag, history, audit trail |
| BR-04, BR-05, BR-08, BR-16, BR-18, BR-21, BR-23, BR-27 | `docs/domain-model.md` | ingredient totals, effective limit, flag, delete and history rules |
| ADR-0002 | `docs/adr/ADR-0002-company-sign-in-with-application-roles-assigned-to-directory-groups.md` | application roles per operation |
| T-11 | `specs/081-fastapi-stack` (data-model.md, research R7) | the System user, the baseline migration in US-10 |
| T-09 | `specs/082-invariant-vectors`, `tests/vectors/share.json`, `limit-form.json`, `verification-date.json` | codes and pointers of the refusals |
| `contracts/openapi.yaml` | 0.3.2 | the eleven operations, their schemas and statuses |
| `docs/data-model.md`, `docs/generated/schema.sql` | develop `28cc073` | tables of the models and the baseline migration |
| `web/src/domain/ingredient.ts`, `web/src/mocks/handlers/catalogue.ts` | develop `28cc073` | effective limit, verification state, name matching, impact preview of prototype v1 |
| core `af-fastapi` | v0.3.4 | slices, baseline migration, audit, invariant registry |
