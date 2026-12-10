# Feature Specification: Formulas, versions and variants with the draft composition, the live total, water q.s. and the limit check, on the backend

**Feature Branch**: `feat/97-formula-composition-backend`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "US-12 (#97): Formulas, versions and variants with the draft composition, the live total, water q.s. and the limit check, on the backend; with the PO proxy's answers Q1–Q10 of 2026-12-10."

## Clarifications

### Session 2026-12-10 (grounded input)

US-12 feature grilling with the product owner through the coordinator session acting as the product owner's proxy; answers of 2026-12-10, recorded as the PO proxy's (coordinator): "yes to all ten recommendations (Q1–Q10, Q8 A), with two notes" (Q1, Q9 below). Everything not asked follows the accepted prototype v1 (`specs/014-formula-editor`, `specs/017-limit-check`, `specs/029-parallel-variants`, `web/src/domain/`). Earlier decisions: the E4 epic grilling #79 P1 (scope), P2 (`x-planned` owners), P3 (application roles of ADR-0002); T-09 (`specs/082-invariant-vectors`: the invariants and their codes); US-10 (`specs/090-ingredient-dictionary-backend`: the compliance rule in `app/compliance/`); US-11 (`specs/094-raw-material-catalogue-backend` Q7: "used in a formula line" means any line of any version).

- Q: Who may change a draft (composition, phases, product type)? → A: Only the draft's author; anyone else, even with `Formula.Author`, gets 403. The author is the version's only editor until US-13 adds take-over (BR-09, BR-26). Another technologist takes a draft over through the take-over of US-13 (FR-23), never by editing it: that is the way out of the 403 (PO proxy 2026-12-10, Q1 A with a note).
- Q: What if the version is not a draft? → A: Every change of the composition, a phase, a line or the product type of a submitted, approved, superseded, not selected or discarded version is refused with 409 `version-not-draft` (BR-11; FR-07, FR-08, FR-27 "while a version is a draft") (PO proxy 2026-12-10, Q2).
- Q: Which raw materials may a line hold? → A: A new line, or a line changed to another raw material, needs an active raw material (409 `raw-material-inactive`) that exists (409 `raw-material-unknown`, as US-11's `ingredient-unknown`). A line that already holds a raw material made inactive later keeps it: its share, phase and q.s. can still be changed and the line removed (prototype 014 scenario 5). The composition shows each raw material's status (PO proxy 2026-12-10, Q3).
- Q: How does water q.s. work? → A: Water is a raw material whose ingredient is Aqua (BR-15: one ingredient at 100 %), the INCI name compared without case and outer spaces. Marking a non-water line q.s. → 409 `qs-line-not-water`; a second q.s. line → 409 `qs-line-second` (the first is unmarked first). The q.s. line's share is 100 % minus the other lines, none when they exceed 100 % (the total then shows overflow) (PO proxy 2026-12-10, Q4).
- Q: How do phases work? → A: Adding a phase takes the first free letter A–E (after removing B, B comes back); a sixth → 409 `phase-limit-reached`. A phase description is stored without outer spaces and may be empty (at most 60 characters). Removing a phase with lines → 409 `phase-not-empty`; removing the last phase → 409 `phase-last` (at least one remains) (PO proxy 2026-12-10, Q5).
- Q: In what order are the lines of a phase? → A: A new line goes to the end of its phase; a line moved to another phase goes to the end of that phase; moving the first line up or the last line down answers 200 and changes nothing (PO proxy 2026-12-10, Q6).
- Q: How is a variant started? → A: The source must be the formula's version in force when it has one, otherwise one of its open variants (draft or submitted); any other source (another formula's version, a superseded, not selected or discarded one, or an open variant while a version in force exists) → 409 `variant-source-invalid`. The variant is the next version number with the letter after the highest ever used for that number (never reused); after Z → 409 `variant-letters-used`. It copies the source's product type, phases (letters, descriptions) and lines in their order; the starter is its author and only editor; it has no deviations, acknowledgements or approval; its history starts with `created` naming the source (PO proxy 2026-12-10, Q7).
- Q: How is a formula created? → A: The number is taken as sent (the contract's pattern already demands capitals, so "kn-08" is a 422); a number any formula holds, a discarded one included, → 409 `formula-number-taken`. The name is stored without outer spaces; a name of spaces only is refused with 422 `formula-name-blank` of a new invariant `formula-name` (a vector file, `x-invariants` on `FormulaInput.formulaName`), as US-11 did for raw material texts; contract 0.3.5, not breaking. Draft v1 A gets phases A "wodna", B "olejowa", C "chłodzenia (cool-down)" (SRC-02@v1 §3.1, texts in Polish as the source) and a history entry `created` (PO proxy 2026-12-10, Q8 A).
- Q: What do the formula list and a formula's versions show before US-13? → A: `listFormulas` and `getFormula` compute every field of the contract from what is stored (version in force, open variants with their work states, authors, deviation pending, compliance flag of US-10's rule), so they stay right when US-13 adds the approval steps; tests place approved, superseded and discarded versions directly in the database. A discarded formula is left out of the list and `getFormula` answers 404 for it. A caller without `Formula.Reader` (a marketing viewer) sees only formulas with a version in force or a superseded one, and only those versions, without letters, editors, deviations, acknowledgements or work history (BR-19). Marketing's view must not leak work details through any field computed for US-13 (approval or discard state, compliance flag): a test shows that a user without `Formula.Reader` gets only approved or superseded versions and none of those fields beyond what BR-19 allows (PO proxy 2026-12-10, Q9 with a note).
- Q: What does the composition read give? → A: `getComposition` (role `Formula.Reader`) answers for every version that keeps its composition; a discarded version → 404 (its composition is gone, BR-26). The limit check uses the current limits for the version's product type, one row per ingredient, ordered legal excess, internal excess, warning, the rest, then by total (highest first) and INCI name; the applied limits are none for a version never approved. FR-36's comparison needs no operation of its own: the client reads two compositions and compares them, as the prototype does. Setting the product type a draft already has answers 200 and records nothing (PO proxy 2026-12-10, Q10).

### Technical decisions of this spec

Settled from core v0.3.5 (`af-fastapi`, `docs/tech.md` "Stack fastapi"), US-10 and US-11; none changes what a user may do.

- The thirteen operations of `contracts/openapi.yaml` marked `x-planned: US-12` lose their marker. With Q8 the contract moves from 0.3.4 to 0.3.5 (0.x patch) with a "Changes from 0.3.4" section; each operation's description names the 409 codes it answers (as US-10 and US-11 did), and the pull request says `Not breaking: <reason>`.
- The invariant registry gets the entries `formula-number-unique`, `phase-letters`, `line-share`, `qs-line`, `raw-material-once-per-phase` (T-09, reached by these operations) and `formula-name` (Q8), each wrapping the type or rule the endpoints use.
- An object the contract nests inline becomes a named component of the same shape when the backend's schemas emit it as one (research), as US-10 and US-11 did.
- Every change of a draft locks the version's row first, so two changes of one draft run one after the other (research).

## User Scenarios & Testing *(mandatory)*

The users are the technologist and the senior technologist (they create formulas, start variants and compose drafts, role `Formula.Author`), every role that reads formulas' work (`Formula.Reader`: technologists, senior technologists, the head of R&D, regulatory) and marketing (`Formula.Viewer` only). Until the prototype switches to the backend (T-12), they reach it through the API with a token of the company's identity provider.

### User Story 1 - A technologist creates a formula and composes its draft (Priority: P1)

A technologist creates a formula with a number, a name and a product type, gets draft v1 A with phases A, B and C, adds lines of active raw materials with their shares, marks the water line q.s., and sees after every change the total and whether it is 100 %.

**Why this priority**: FR-06, FR-07, FR-08 and FR-09 are Must; every later step (submission, approval, sheet) needs a composed draft.

**Independent Test**: create a formula through the API, change its phases and lines, and read the composition after each change.

**Acceptance Scenarios**:

1. **Given** a technologist, **When** they create KN-08 "Krem nawilżający", leave-on, **Then** they get the formula with one version v1 A, draft, authored by them, with the history `created`, and its composition has phases A "wodna", B "olejowa", C "chłodzenia (cool-down)" without lines and the total 0 % missing 100 %.
2. **Given** a formula KN-07 exists, or once existed and was discarded, **When** a technologist creates another KN-07, **Then** it is refused with 409 `formula-number-taken`.
3. **Given** a name of spaces only, **When** a technologist creates a formula, **Then** it is refused with 422 `formula-name-blank` at `/formulaName`; a name with outer spaces is stored without them.
4. **Given** the author's draft, **When** they add Glycerin 5 % to phase A and Cetearyl Alcohol 3 % to phase B, **Then** each answer is the composition with the line at the end of its phase and the total 8.000 % missing 92.000 %.
5. **Given** the draft also holds Aqua in phase A, **When** the author marks it q.s., **Then** its share is 92.000 % and the total is 100 % within tolerance; **When** the other lines grow above 100 %, **Then** the q.s. line has no share and the total shows overflow with the excess.
6. **Given** a q.s. Aqua line, **When** the author marks a Glycerin line q.s., **Then** 409 `qs-line-not-water`; **When** they mark a second Aqua line (in another phase) q.s., **Then** 409 `qs-line-second`.
7. **Given** Glycerin is already in phase A, **When** the author adds it to phase A again, **Then** 409 `raw-material-twice-in-phase`; adding it to phase C succeeds.
8. **Given** a line form without a share and not q.s., **When** the author sends it, **Then** 422 `line-share-missing` at `/lineSharePct`; a q.s. line with a share → 422 `qs-line-share-given`.
9. **Given** three lines in phase A, **When** the author moves the last up, **Then** it is second; moving the first line up answers the same composition unchanged.
10. **Given** the author's draft, **When** they change phase C's description, add phases D and E, and try a sixth, **Then** the description is stored trimmed, D and E are added, and the sixth is refused with 409 `phase-limit-reached`; removing phase B when empty succeeds, and the next added phase is B again; removing a phase with lines → 409 `phase-not-empty`; removing the only phase left → 409 `phase-last`.
11. **Given** a raw material made inactive, **When** the author adds it, **Then** 409 `raw-material-inactive`; a line that already holds it can still change its share or be removed, and the composition shows the raw material as inactive.

---

### User Story 2 - The live limit check and the product type of a draft (Priority: P1)

The author sees for every ingredient of the draft its total over all lines, the limit that applies for the product type and whether it is exceeded or needs a warning, and the check changes at once when they change a line or the product type.

**Why this priority**: FR-10, FR-27 and FR-29 are Must; the approval of US-13 refuses on the same check.

**Independent Test**: with limits of the dictionary, compose a draft through the API and read its checks; change the product type and read them again.

**Acceptance Scenarios**:

1. **Given** Phenoxyethanol with legal 1.000 % and internal 0.800 % leave-on, **When** the draft holds it at 0.900 %, **Then** its check shows the total 0.900 %, the effective limit 0.800 % internal and the internal limit exceeded by 0.100 %; at 1.200 % the legal limit is named as exceeded by 0.200 %.
2. **Given** an ingredient with no limit for the product type, **When** the draft holds it, **Then** its check has the warning `missing`; one with a text condition has the warning `text` and the conditions to acknowledge, legal first; one only not restricted has no warning.
3. **Given** the same ingredient in two raw materials and phases, **When** the composition is read, **Then** its total sums both lines, the q.s. line with its computed share.
4. **Given** the checks, **Then** they are ordered legal excess, internal excess, warning, the rest, then by total (highest first) and INCI name.
5. **Given** a leave-on draft, **When** its author changes it to rinse-off, **Then** the answer is the version with the new product type and the checks of a later composition read use the rinse-off limits; setting the product type it already has answers 200 and records nothing.

---

### User Story 3 - Parallel variants (Priority: P1)

A technologist starts a variant of a formula: a draft of the next version number with the next free letter, copied from the version in force or, without one, from an open variant they choose.

**Why this priority**: FR-32 is Must; a formula's changes after its first approval go through variants.

**Independent Test**: with formulas placed in the database (an approved version, open variants), start variants through the API and read the formula.

**Acceptance Scenarios**:

1. **Given** KN-07 with v2 approved and no open variant, **When** a technologist starts a variant from v2, **Then** they get v3 A, draft, authored by them, with v2's product type, phases and lines in the same order, history `created` naming KN-07 v2, no deviations, acknowledgements or approval.
2. **Given** KN-07 with v3 A open and v2 in force, **When** a technologist starts a variant from v3 A, **Then** 409 `variant-source-invalid`; from v2 they get v3 B.
3. **Given** a formula without a version in force and with v1 A and v1 B open, **When** a technologist starts a variant from v1 B, **Then** they get v1 C copied from v1 B.
4. **Given** v3 B was discarded, **When** a variant of v3 is started, **Then** it gets C, never B again; after Z → 409 `variant-letters-used`.
5. **Given** a superseded, not selected or discarded version, or a version of another formula, **When** it is named as the source, **Then** 409 `variant-source-invalid`.

---

### User Story 4 - The formula list and a formula's versions (Priority: P1)

Every user sees the formulas they may see with the version in force, the open variants and their states, the authors and the compliance flag; marketing sees only approved work.

**Why this priority**: FR-05 is Must and the entry to every formula.

**Independent Test**: with formulas in various states placed in the database, list them and read each formula as a reader and as marketing.

**Acceptance Scenarios**:

1. **Given** formulas with an approved version, with open variants, and with both, **When** a reader lists formulas, **Then** each shows its number, name, product type (of the version in force, otherwise of the open variant changed last), the version in force with its approval time and compliance flag, the open variants (number, the letter of a single one, count, furthest state, work states), the authors of the open variants (otherwise of the version in force), the last change and whether a deviation request waits.
2. **Given** a discarded formula, **When** anyone lists formulas, **Then** it is left out; `getFormula` answers 404 for it.
3. **Given** a formula, **When** a reader reads it, **Then** they get every version newest first, each with its state, product type, author, editors, approval and discard data, source, compliance flag, deviations, acknowledgements and history.
4. **Given** a user with `Formula.Viewer` only, **When** they list and read formulas, **Then** they see only formulas with an approved or superseded version, only those versions, without letters, editors, deviations, acknowledgements or any history entry but the approval, without the open variants, their authors, the deviation pending flag or any discard data; a formula with only drafts is not listed and answers 404.
5. **Given** the version in force exceeds a limit lowered after its approval, **When** a reader lists formulas, **Then** its compliance flag is set (BR-16).

---

### User Story 5 - Only the author changes a draft (Priority: P2)

A draft is changed only by its author; other technologists read it and may take it over in US-13.

**Why this priority**: it guards the four-eyes rule (BR-09) that US-13's approval relies on.

**Independent Test**: as another technologist, try every change of someone else's draft.

**Acceptance Scenarios**:

1. **Given** a draft authored by one technologist, **When** another technologist changes its product type, a phase or a line, **Then** 403 and nothing changes.
2. **Given** a submitted or approved version, **When** its author changes it, **Then** 409 `version-not-draft`.
3. **Given** a reader without `Formula.Author`, **When** they try any change, **Then** 403.

### Edge Cases

- An unknown formula, version, phase or line identifier answers 404 and records nothing; so does a discarded version's composition, phase or line.
- A line form naming a phase letter the version does not have → 409 `phase-unknown` (the phase was removed meanwhile).
- Changing a line to the raw material it already holds, or to another phase, is checked against the other lines of the target phase only.
- Unmarking q.s. needs a share in the form (line-share); the line keeps the typed share.
- Two changes of one draft at the same moment run one after the other; two formulas created with the same number at the same moment: one succeeds, the other gets 409 `formula-number-taken`.
- Shares sum in exact decimals: 33.333 + 33.333 + 33.334 is exactly 100.000.
- A raw material deleted between reading the catalogue and adding the line → 409 `raw-material-unknown`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST let `Formula.Author` create a formula with a number, a name and a product type, creating draft v1 A authored by the caller with phases A "wodna", B "olejowa", C "chłodzenia (cool-down)", the caller as its editor and the history entry `created` (FR-06, Q8).
- **FR-002**: The system MUST refuse a formula number that any formula holds, a discarded one included, with 409 `formula-number-taken` (BR-12), and a name of spaces only with 422 `formula-name-blank`, storing the name without outer spaces (Q8).
- **FR-003**: The system MUST let only the author of a draft change its product type, phases and lines, refusing anyone else with 403 and a version that is not a draft with 409 `version-not-draft` (FR-07, FR-08, FR-27, BR-11, Q1, Q2).
- **FR-004**: The system MUST add a phase at the first free letter A–E with its description, refuse a sixth with 409 `phase-limit-reached`, change a phase's description, and remove only an empty phase that is not the last (409 `phase-not-empty`, `phase-last`), keeping phases ordered by letter (FR-07, BR-13, Q5).
- **FR-005**: The system MUST add, change and remove lines of a draft, each with a raw material, a phase, a share of up to three decimals or the q.s. mark, refusing a share missing or given against the q.s. mark (422 `line-share-missing`, `qs-line-share-given`), a raw material twice in a phase (409 `raw-material-twice-in-phase`), a new raw material that is inactive or unknown (409 `raw-material-inactive`, `raw-material-unknown`) and a phase the version lacks (409 `phase-unknown`) (FR-08, BR-03, BR-14, BR-24, Q3).
- **FR-006**: The system MUST keep the lines of a phase in the order their author gives: a new or moved-in line at the end, a move up or down within the phase, a move past an end changing nothing (BR-24, Q6).
- **FR-007**: The system MUST allow at most one q.s. line per version and only for water (409 `qs-line-not-water`, `qs-line-second`), and give it the share of 100 % minus the other lines, none when they exceed 100 % (FR-09, BR-02, Q4).
- **FR-008**: The system MUST answer every change of a composition with the whole composition: the phases with their lines in order, each line's raw material as the catalogue describes it now (code, trade name, INCI name, function, status), the total with its status (within ±0.01 %, missing, excess, overflow), its distance from 100 % and the q.s. share, and the limit check (FR-09, FR-10, BR-01).
- **FR-009**: The limit check MUST sum each ingredient over all lines of the version (q.s. with its computed share, each line weighted by the raw material's composition), compare it with the current effective limit for the version's product type, name the limit exceeded (the legal one when the total is above it), mark a missing limit or a text condition as a warning, and order the rows as Q10 says (FR-10, FR-29, BR-04, BR-05, BR-08).
- **FR-010**: The system MUST let `Formula.Reader` read the composition of any version that keeps one, with the limits applied at its approval when it was approved, and answer 404 for a discarded version (FR-36, BR-16, BR-26, Q10).
- **FR-011**: The system MUST let the draft's author change its product type, recording nothing when it is unchanged (FR-27, Q10).
- **FR-012**: The system MUST let `Formula.Author` start a variant as Q7 says: the next version number, the next never-used letter, copied from the version in force or, without one, from an open variant, refusing any other source with 409 `variant-source-invalid` and a variant after Z with 409 `variant-letters-used` (FR-32, BR-10).
- **FR-013**: The system MUST list for `Formula.Viewer` every formula the caller may see with the fields of the contract's formula summary, and read one formula with its versions, newest first, leaving out discarded formulas (404 on read) (FR-05, BR-26, Q9).
- **FR-014**: The system MUST give a caller without `Formula.Reader` only formulas with an approved or superseded version and only those versions, without letters, editors, deviations, acknowledgements, discard data, open variants, their authors, the deviation pending flag or any history entry but the approval (BR-19, Q9).
- **FR-015**: The system MUST compute the compliance flag of the version in force on every read with US-10's rule (FR-37, BR-16).
- **FR-016**: The system MUST record on every change of a draft who changed it and when (the version's last change), and keep its author among its editors (NFR-02, BR-09).
- **FR-017**: The system MUST answer 404 for an unknown formula, version, phase or line and refuse each operation to a caller without its application role with 403 (FR-20, ADR-0002).
- **FR-018**: The contract MUST describe the invariant `formula-name` and name the 409 codes each operation answers (0.3.5).

### Key Entities

- **Formula**: its number (unique, never reused), name and status (in use or discarded), and the source of a copy.
- **Formula version (variant)**: one version number with a letter, its state, product type, author, editors, approval and discard data, the version it was started from, and its history.
- **Phase**: a letter A–E of a version with its description.
- **Formula line**: a raw material in a phase with its share or the q.s. mark and its position.
- **Total and limit check**: computed on every read from the lines, the raw materials' compositions and the dictionary's limits; never stored.
- **Raw material, ingredient, limit**: the catalogue and dictionary of US-10 and US-11, read here.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All thirteen operations of this story answer as the contract describes, and none is left planned for this story.
- **SC-002**: Every case of the vectors `formula-number-unique`, `formula-name`, `phase-letters`, `line-share`, `qs-line` and `raw-material-once-per-phase` gets its expected verdict and code, and a refusal through the API carries the same code.
- **SC-003**: For the compositions of the prototype's unit tests of the total, the q.s. share and the limit check, the backend gives the same values to the thousandth of a percent.
- **SC-004**: A user without `Formula.Reader` never receives a draft, a submitted, not selected or discarded version, a letter, an editor, a deviation, an acknowledgement or a work history entry in any answer.
- **SC-005**: The database built from the migrations equals the logical model's DDL, and all product CI jobs pass on the pull request.

## Assumptions

- The version's "last change" is the moment of its latest change by its author; creating it counts as one.
- "Created" in a version's history is performed by its author at its creation; for a variant it names the source version with its formula number and version name.
- A raw material's composition share weighs its lines in the ingredient totals (100 % in the first release, BR-15), as US-10's compliance rule already does.
- Out of scope: submission, withdrawal, return, approval, deviations, take-over, discard and copy (US-13); the formula sheet, batch scaling and the INCI list (US-14); the prototype (T-08, T-12); Bug #41; the deferred findings of #87 and #95; any change of ai-factory-core.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #97 | issue body, 2026-12-10 | scope, operations, acceptance |
| #79 | E4 epic grilling P1, P2, P3 | scope, `x-planned` owners, application roles |
| US-12 | `docs/roadmap.md` (E4) | the roadmap item and its Notes on what the reads show |
| FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-27, FR-29, FR-32, FR-36 | `docs/requirements/requirements.md` | the behaviour of this story |
| FR-20, FR-37, NFR-02 | `docs/requirements/requirements.md` | roles, compliance flag, audit trail |
| BR-01…BR-05, BR-08…BR-14, BR-16, BR-19, BR-24, BR-26 | `docs/domain-model.md` | totals, q.s., limits, editors, variants, phases, lines, marketing view |
| ADR-0002 | `docs/adr/ADR-0002-company-sign-in-with-application-roles-assigned-to-directory-groups.md` | application roles per operation |
| SRC-02@v1 §3.1, §3.2, §3.3 | `docs/sources/SRC-02-formulation-procedure/v1/content.md` | the phases of a new formula, lines, water q.s. |
| T-09 | `specs/082-invariant-vectors`, `tests/vectors/` | the invariants and their codes |
| US-10 | `specs/090-ingredient-dictionary-backend` | the effective limit and the compliance rule |
| US-11 | `specs/094-raw-material-catalogue-backend` (Q7) | raw materials, version names |
