# Feature Specification: Submit, withdraw, approve and return a version with deviations; take over, discard and copy, on the backend

**Feature Branch**: `feat/109-approval-lifecycle-backend`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "US-13 (#109): Submit, withdraw, approve and return a formula version with deviations; take over, discard and copy, on the backend; with the PO proxy's answers Q1–Q4 and T1–T7 of 2026-12-11."

## Clarifications

### Session 2026-12-11 (grounded input)

This is the US-13 feature grilling with the product owner, through the coordinator session acting as the product owner's proxy. The answers are of 2026-12-11 and are recorded as the PO proxy's (coordinator): "Q1: tak … Q2: tak, zaakceptowane odstępstwo wygasa przy zmianie typu produktu … Q3: jeden kod `formula-number-taken`, polski tekst uzgodnij z T-12. Q4: wygaśnięcie bez wpisu w historii, bez zmiany modelu. Ustawienia techniczne T1–T7 akceptuję zgodnie z rekomendacjami."

The decisions were taken by the coordinator session as the product owner's proxy. It confirmed Q2 afterwards: "Q2 = odstępstwo wygasa (opcja 1), a dopisanie tego do BR-07 jest właściwe. „Jak w prototypie” w mojej odpowiedzi było błędem w sformułowaniu."
It also accepted the change of T7 found in the plan (research R5): "T7: tak, akceptuję 409 `acknowledgement-unknown` (approveFormulaVersion) w miejsce 422." (PO proxy 2026-12-11, after review round 1.)

Everything not asked follows the accepted prototype v1: `specs/020-version-approval`, `specs/029-parallel-variants`, `specs/034-copy-take-over-discard` and `web/src/domain/approval.ts`. Earlier decisions:
- the E4 epic grilling #79: P1 (scope), P2 (`x-planned` owners), P3 (application roles of ADR-0002);
- T-09 (`specs/082-invariant-vectors`): the invariants and their codes;
- T-08 (`specs/102-prototype-contract` research R6): the provisional 409 codes;
- US-12 (`specs/097-formula-composition-backend` Q1): only a draft's author changes it, and another technologist takes it over through this story.

- Q: Should all nine operations be built in one item? → A: Yes: one item and one pull request. They share one life of a version and the four-eyes rule on its editors (PO proxy 2026-12-11, Q1).
- Q: Does an accepted deviation still hold after the draft's product type changes? → A: No. It lapses, as when the ingredient's total rises. A pending request stays and is decided on the composition as it is then. BR-07 says so in `docs/domain-model.md` in this pull request. The prototype kept it (PO proxy 2026-12-11, Q2).
- Q: What happens to a new formula or a copy with a reserved number (one held by a discarded formula)? → A: It is refused with one code, `formula-number-taken`, from the vector `formula-number-unique`. The problem's `detail` says that the number is reserved, by whose discard and when. The Polish wording on the screen is settled with T-12 (PO proxy 2026-12-11, Q3).
- Q: Does a lapse get a history entry? → A: No. The deviation's status becomes `lapsed` and nothing more, as in the prototype; the data model does not change (PO proxy 2026-12-11, Q4).
- Q: An acknowledged id that is no warning of the version, 422 or 409? → A: 409 `acknowledgement-unknown` in `x-preconditions`, replacing T7's 422: core #403 and #486 give a refusal over stored state 409 (PO proxy 2026-12-11, after review round 1; research R5).
- Q: Which 409 codes do the steps answer? → A: The prototype's codes (T-08 R6) become the contract's `x-preconditions` (core #486, core v0.4.1):
  - submit: `version-not-draft`, beside the vector `formula-total`'s codes;
  - withdraw, return, approve: `version-not-submitted`;
  - approve, in addition: `limit-exceeded`, `warning-not-acknowledged`;
  - requestDeviation: `version-not-open`, `ingredient-not-in-version`, `deviation-legal-limit`, `deviation-not-needed`, `deviation-pending`;
  - decideDeviation: `version-not-open`, `deviation-not-requested`;
  - takeOver: `version-not-draft`, `version-own`;
  - discard: `version-not-draft`;
  - copy: `version-discarded`, beside the vector `formula-number-unique`'s code.

  (PO proxy 2026-12-11, T1)
- Q: What version does the contract get? → A: 0.4.0. The pull request says `Not breaking:`, because the operations were `x-planned`, no backend served them, and the prototype's mock already answers these codes (PO proxy 2026-12-11, T2).
- Q: Which deferred findings come along? → A: Three findings of #98: R2-1 (`x-preconditions` on the operations already built), R2-2 (tests of a not-selected and a discarded variant source) and R2-3 (one version status type). They are ticked off in #98 and named in the pull request; R2-4…R2-6 stay in #98 (PO proxy 2026-12-11, T3).
- Q: How is a lapse kept? → A: It is stored, not computed. Two changes of a draft set its accepted deviations to `lapsed` in the same step: a change of the composition that raises an ingredient's total above an accepted deviation's total, and a change of the product type. A later fall of the total does not restore it (PO proxy 2026-12-11, T4; BR-07; spec 020 FR-010).
- Q: What does a discard remove? → A: The variant's phases, lines and deviations; its history stays. When the variant is the only version of a formula without an approved version, the formula is discarded too and its number is reserved (PO proxy 2026-12-11, T5; BR-26).
- Q: What if two reviewers approve two variants of one version at once? → A: One approval runs at a time per formula. The second finds its variant not selected and gets 409 `version-not-submitted` (PO proxy 2026-12-11, T6).
- Q: What does approval require of `acknowledgedIngredientIds`? → A: A warning of the version left unacknowledged gives 409 `warning-not-acknowledged`. An id that is not a warning of the version gives 422 at `/acknowledgedIngredientIds` (PO proxy 2026-12-11, T7).

### Technical decisions of this spec

These are settled from core v0.4.1 (`af-fastapi`, `af-derive-model` contract rules), US-10, US-11 and US-12; none changes what a user may do.

- The nine operations of `contracts/openapi.yaml` marked `x-planned: US-13` lose their marker and list their 409 codes in `x-preconditions`. The contract moves from 0.3.5 to 0.4.0 with a "Changes from 0.3.5" section.
- With R2-1, every operation already built that answers a 409 over stored state lists its codes in `x-preconditions` too. These are the codes the operation already answers, so for those operations this is a patch (contract rules, "the version part of a change").
- The invariant registry gets an entry for each invariant these operations reach that is not registered yet (`formula-total`, `decision-comment`).
- A return's comment and a deviation's justification are stored without outer whitespace, and one of whitespace only is refused with 422 `approval-text-blank` of a new invariant `approval-text` (research R12), as US-11 and US-12 did for their texts.
- T7's refusal of an id that is not a warning of the version is a refusal over stored state, which no vector over the request can express: it is 409 `acknowledgement-unknown` in `x-preconditions`, not 422 (core #403, #486; research R5).
- The copy's product type is the request's (`FormulaInput` requires it; the client proposes the source's), as the prototype's mock does (research R9).

## User Scenarios & Testing *(mandatory)*

The users are:
- the technologist and the senior technologist, who submit, withdraw, request deviations, take over, discard and copy (role `Formula.Author`);
- the senior technologist and the head of R&D, who approve and return (role `Formula.Reviewer`);
- the head of R&D, who decides deviations (role `Deviation.Decider`).

Until the prototype switches to the backend (T-12), they reach it through the API with a token of the company's identity provider.

### User Story 1 - The author submits a draft and may withdraw it (Priority: P1)

The author of a draft whose total is 100 % within ±0.01 % sends it for approval. Its composition is then locked. While no reviewer has decided, the author may withdraw it to a draft.

**Why this priority**: FR-12 is Must; approval needs a submitted version.

**Independent Test**: compose a draft through the API, submit it, try to change it, then withdraw it.

**Acceptance Scenarios**:

1. **Given** the author's draft with a total of 99.980 %, **When** they submit it, **Then** it is refused with 409 and the vector `formula-total`'s code (`total-missing`); with water q.s. bringing it to 100 %, the submission answers the version as `submitted` with a history entry `submitted`.
2. **Given** the submitted version, **When** its author changes a line, a phase or the product type, **Then** 409 `version-not-draft`.
3. **Given** the submitted version, **When** its author withdraws it, **Then** it is a draft again, editable by its author, with a history entry `withdrawn`; **When** another technologist withdraws it, **Then** 403.
4. **Given** a version that is not a draft, **When** its author submits it, **Then** 409 `version-not-draft`; **Given** a draft, **When** its author withdraws it, **Then** 409 `version-not-submitted`.

---

### User Story 2 - A reviewer approves or returns a submitted version (Priority: P1)

A reviewer who has not edited the version approves it, acknowledging every warning, or returns it with a comment. Approval is refused in two cases: a legal limit is exceeded, or an internal limit is exceeded without an accepted deviation. Approval does five things:
- makes the version read-only;
- records the approver, the date and the limits applied;
- supersedes the previous approved version;
- closes every other open variant of the same version number as not selected;
- expires the pending deviation requests of those variants.

**Why this priority**: FR-13, FR-14 and FR-29 are Must; this is the product's purpose: an approved formula with a record.

**Independent Test**: submit a version with a warning and an internal excess with an accepted deviation, approve it as a reviewer who did not edit it, and read the formula.

**Acceptance Scenarios**:

1. **Given** a submitted version without excess or warnings, **When** a senior technologist who is not among its editors approves it with no acknowledgements, **Then** it is `approved` with the approver and the date, its applied limits hold the effective limit of each of its ingredients, and its history has `approved`.
2. **Given** the formula had an approved v1, **When** v2 A is approved, **Then** v1 is `superseded` with a history entry `superseded` naming v2, and the formula's version in force is v2.
3. **Given** v2 A, v2 B (draft) and v2 C (submitted, with a pending deviation request), **When** v2 A is approved, **Then** v2 B and v2 C are `not_selected`, each with a history entry `not_selected` naming v2 A; v2 C's request is `expired` with a history entry `deviation_expired`; and none of them can be changed, submitted, approved or given a deviation afterwards.
4. **Given** a submitted version whose ingredient exceeds its legal limit, **When** a reviewer approves it, **Then** 409 `limit-exceeded`, whatever deviations exist.
5. **Given** a submitted version whose ingredient exceeds its internal limit, **When** it has no accepted deviation for it (none, pending, rejected or lapsed), **Then** approval is refused with 409 `limit-exceeded`; **When** it has an accepted deviation still valid, **Then** approval succeeds.
6. **Given** a submitted version with a warning (a missing limit or a text condition), **When** the reviewer leaves it out of `acknowledgedIngredientIds`, **Then** 409 `warning-not-acknowledged`; **When** they include it, **Then** the approval records the acknowledgement (who, when) in the version's acknowledgements and history; an id that is not a warning of the version → 409 `acknowledgement-unknown`.
7. **Given** a submitted version, **When** its author, or anyone who ever edited it (an author before a take-over included), approves or returns it, **Then** 403, even with the role `Formula.Reviewer`.
8. **Given** a submitted version, **When** a reviewer returns it with a comment, **Then** it is a draft again, editable by its author, with a history entry `returned` holding the comment; a return without a comment → 422; with spaces only → 422 `approval-text-blank` at `/commentDesc`.
9. **Given** a draft, **When** a reviewer approves or returns it, **Then** 409 `version-not-submitted`.

---

### User Story 3 - The author requests a deviation from an internal limit, and the head of R&D decides it (Priority: P1)

The author asks, with a justification, to deviate from an internal limit for one ingredient of a draft or submitted version. A head of R&D who has not edited the version accepts the request, or rejects it with a comment. An accepted deviation covers the ingredient's total at the moment of acceptance. It lapses for good when that total rises above it or the product type changes.

**Why this priority**: FR-15 is Must; without it no version over an internal limit can be approved.

**Independent Test**: take a draft with Phenoxyethanol over its internal limit, request a deviation, accept it as a head of R&D, then raise the share and read the version.

**Acceptance Scenarios**:

1. **Given** the author's draft whose ingredient exceeds its internal limit, **When** the author requests a deviation with a justification, **Then** the answer is the version with a deviation `requested` holding the ingredient's total, the requester and the date, and a history entry `deviation_requested`.
2. **Given** that request, **When** a head of R&D who did not edit the version accepts it, **Then** the deviation is `accepted` with who and when, and a history entry `deviation_accepted`; **When** they reject it with a comment, **Then** it is `rejected` with the comment and `deviation_rejected`; a rejection without a comment → 422 `decision-comment-missing` (vector `decision-comment`).
3. **Given** an ingredient over its legal limit, **When** the author requests a deviation for it, **Then** 409 `deviation-legal-limit`; **Given** one within its internal limit, **Then** 409 `deviation-not-needed`; **Given** an ingredient the version does not contain, **Then** 409 `ingredient-not-in-version`; **Given** a request for that ingredient already waits, **Then** 409 `deviation-pending`.
4. **Given** an accepted deviation at 0.900 %, **When** the author lowers the ingredient to 0.850 %, **Then** it stays `accepted`; **When** they raise it to 0.950 %, **Then** it becomes `lapsed`, and lowering it again to 0.850 % does not restore it; a new request is possible.
5. **Given** an accepted deviation, **When** the author changes the draft's product type, **Then** it becomes `lapsed`; a pending request stays `requested`.
6. **Given** a deviation already decided, **When** a head of R&D decides it again, **Then** 409 `deviation-not-requested`; **Given** a version that is neither a draft nor submitted, **When** anyone requests or decides a deviation on it, **Then** 409 `version-not-open`.
7. **Given** a head of R&D who edited the version, **When** they decide its deviation, **Then** 403; **Given** a user without `Deviation.Decider`, **Then** 403.
8. **Given** a submitted version, **When** its author requests a deviation, **Then** the request is recorded without withdrawing the version, and a decision on it does not change the version's state.

---

### User Story 4 - Another technologist takes over a draft; the author discards a draft (Priority: P2)

When the author of a draft is away, another technologist takes the draft over and becomes its author. The previous author stays among its editors. The author of a draft may discard it. Its composition and deviations go, and its record stays with who discarded it and when. Discarding the only version of a formula without an approved version discards the formula and reserves its number for ever.

**Why this priority**: FR-23 and FR-35 are Should; they keep the work moving without deleting the record.

**Independent Test**: take over a draft as another technologist, then discard it, and read the formula.

**Acceptance Scenarios**:

1. **Given** Tomasz's draft, **When** Kamil (`Formula.Author`) takes it over, **Then** Kamil is its author, Tomasz and Kamil are among its editors, and the history has `taken_over` naming Tomasz as the previous author; its pending deviation requests stay.
2. **Given** his own draft, **When** Kamil takes it over, **Then** 409 `version-own`; **Given** a submitted version, **When** anyone takes it over, **Then** 409 `version-not-draft`.
3. **Given** Kamil's draft v3 B, **When** Kamil discards it, **Then** it is `discarded` with who and when, it has no phases, lines or deviations, its history stays with a `discarded` entry, the other versions are unchanged, and the next variant of version 3 gets letter C or later, never B.
4. **Given** another technologist's draft, **When** someone who is not its author discards it, **Then** 403; **Given** a submitted version, **When** its author discards it, **Then** 409 `version-not-draft`.
5. **Given** formula TN-03 whose only version is draft v1 A, **When** its author discards it, **Then** the answer is the formula with status `discarded`; it leaves the formula list, `getFormula` answers 404, and its number is reserved: creating or copying to TN-03 → 409 `formula-number-taken` with a detail naming the discard.
6. **Given** a formula with an approved version, or with another open variant, **When** a draft variant is discarded, **Then** the formula stays in use.
7. **Given** a not-selected or a discarded variant, **When** someone starts a variant from it, **Then** 409 `variant-source-invalid` (#98 R2-2).

---

### User Story 5 - A technologist copies a version into a new formula (Priority: P2)

A technologist copies any version that keeps its composition into a new formula under a new number and name. The copy can be in force, superseded, not selected, a draft or submitted, and someone else's. The new formula has draft v1 A with the product type the request gives, the source's phases and lines, the copier as author and a record of the source.

**Why this priority**: FR-22 is Should; formulas are often derived from existing ones.

**Independent Test**: copy an approved version into a new number and read the new formula's composition.

**Acceptance Scenarios**:

1. **Given** KN-07 v3 (approved), **When** a technologist copies it as KN-10 "Kopia – Krem", **Then** the answer is the new formula KN-10 with draft v1 A authored by the copier. It has the product type the request gives (the client proposes the source's), phases with their descriptions and lines in their order, and no deviations, acknowledgements or approvals. Its history starts with `copied` naming KN-07 v3, and the formula records its source.
2. **Given** a number held by any formula, a discarded one included, **When** a technologist copies to it, **Then** 409 `formula-number-taken`.
3. **Given** a discarded version, **When** a technologist copies it, **Then** 409 `version-discarded`.
4. **Given** a source with an inactive raw material, **When** it is copied, **Then** the copy keeps the line.
5. **Given** the source formula is discarded later, **When** the copy is read, **Then** its record still names the source's formula number and version name.

### Edge Cases

- A submitted version whose limits change in the dictionary after submission is approved or refused on the current limits; the applied limits record the ones used at approval (BR-16).
- A deviation accepted for one variant does not count for another variant, a copy or a later version.
- A returned or withdrawn draft keeps its deviations; they lapse only by the rules of Story 3.
- A take-over of a draft whose author changed since the caller read it takes it from the current author (the contract's take-over has no body; the prototype checks this itself, T-08 R7).
- Two approvals of variants of one version at the same moment: one wins, the other gets 409 `version-not-submitted`.
- A reviewer who has the role `Deviation.Decider` too is still refused when they edited the version.
- The marketing view (BR-19) shows an approved or superseded version's approval only; none of the new history entries, deviations or acknowledgements reach a caller without `Formula.Reader`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST let the author submit a draft whose total is 100 % ±0.01 %. It refuses the vector `formula-total`'s cases with its codes and a version that is not a draft with 409 `version-not-draft`, and it locks the submitted version against every change of composition, phases and product type (FR-12, BR-01).
- **FR-002**: The system MUST let the author withdraw a submitted version to a draft and refuse a version that is not submitted with 409 `version-not-submitted` (FR-12).
- **FR-003**: The system MUST let a user with `Formula.Reviewer` who is not among the version's editors approve or return a submitted version. Anyone among its editors gets 403, whatever roles they hold (FR-13, BR-09).
- **FR-004**: The system MUST refuse approval with 409 `limit-exceeded` while an ingredient exceeds its legal limit, or its internal limit without an accepted deviation, on the current limits for the version's product type (FR-14, BR-05, BR-06, BR-07).
- **FR-005**: The system MUST require every warning of the version (a missing limit or a text condition, BR-08) in `acknowledgedIngredientIds`, refusing a missing one with 409 `warning-not-acknowledged` and an id that is no warning with 409 `acknowledgement-unknown`, and record each acknowledgement with who and when (FR-29).
- **FR-006**: An approval MUST do all of these in one step:
  - record the approver and the date;
  - record for each ingredient of the version the effective limit applied (its state, its value or text, and whether legal or internal);
  - make the version `approved` and read-only;
  - make the formula's previous approved version `superseded`;
  - make every other open variant of the version number `not_selected`;
  - expire their pending deviation requests.

  Each of these gets its history entry (FR-13, FR-32, BR-10, BR-11, BR-16, BR-25).
- **FR-007**: The system MUST let a reviewer return a submitted version with a comment of 1–500 characters, stored without outer whitespace and never blank (`approval-text`), making it a draft again and keeping the comment in its history (FR-13).
- **FR-008**: The system MUST let the author of a draft or submitted version request a deviation for one ingredient over its internal limit, with a justification of 1–500 characters, stored without outer whitespace and never blank (`approval-text`), recording the ingredient's total, the requester and the date. It refuses with 409:
  - `version-not-open`: the version is neither a draft nor submitted;
  - `ingredient-not-in-version`: the version does not contain the ingredient;
  - `deviation-legal-limit`: the ingredient is over its legal limit;
  - `deviation-not-needed`: the ingredient is not over its internal limit;
  - `deviation-pending`: a request for the ingredient already waits.

  (FR-15, BR-06, BR-07)
- **FR-009**: The system MUST let a user with `Deviation.Decider` who is not among the version's editors accept a requested deviation, or reject it with a comment (vector `decision-comment`), recording who and when. It refuses a deviation not waiting for a decision with 409 `deviation-not-requested` and a version neither draft nor submitted with 409 `version-not-open` (FR-15, BR-09).
- **FR-010**: The system MUST set an accepted deviation to `lapsed` when a change of the draft raises its ingredient's total above the deviation's total, or changes the draft's product type. It MUST never set a lapsed deviation back (BR-07, Q2, Q4).
- **FR-011**: The system MUST let a `Formula.Author` who is not the draft's author take it over, making them the author and an editor, keeping the previous author among the editors and the version's deviations, and recording `taken_over` with the previous author. It refuses a version that is not a draft (409 `version-not-draft`) and one's own draft (409 `version-own`) (FR-23, BR-26).
- **FR-012**: The system MUST let only the author of a draft discard it: anyone else gets 403 and a version that is not a draft 409 `version-not-draft`. The discard deletes its phases, lines and deviations, keeps its record and history with who discarded it and when, and never reuses its letter. When it was the formula's only version and the formula has no approved version, the system MUST discard the formula and reserve its number (FR-35, BR-12, BR-26).
- **FR-013**: The system MUST let a `Formula.Author` copy any version that keeps its composition into a new formula with a new number and name (vector `formula-number-unique`; a reserved number names its discard in the detail). The new formula gets draft v1 A with the product type of the request, the source's phases and lines, the copier as author and only editor, no deviations, acknowledgements or approvals, a record of the source, and a history entry `copied`. A discarded source is refused with 409 `version-discarded` (FR-22, BR-12, BR-26).
- **FR-014**: The system MUST record every step of this story in the version's history with who and when, and the step's comment, ingredient and total, related version or previous author where it has one (NFR-02).
- **FR-015**: The system MUST answer 404 for an unknown version or deviation, 403 to a caller without the operation's role (submit, withdraw, request, take-over, discard, copy: `Formula.Author`; approve, return: `Formula.Reviewer`; decide: `Deviation.Decider`), and 403 to a caller who is not the version's author for submit, withdraw, request and discard (FR-20, ADR-0002).
- **FR-016**: The contract MUST list each operation's 409 codes in `x-preconditions` (with its `x-invariants`), and so must every operation already built that answers a 409 over stored state, at version 0.4.0 (T1, T2, #98 R2-1).
- **FR-017**: The reads of US-12 (`listFormulas`, `getFormula`, `getComposition`) MUST show the states, approvals, deviations, acknowledgements, history and compliance flag these steps produce, without new fields (FR-05, FR-37).

### Key Entities

- **Formula version (variant)**: its state (draft, submitted, approved, superseded, not selected, discarded), author, editors, approver and approval date, discarder and discard date, source, and history.
- **Deviation**: one ingredient of one version; its state (requested, accepted, rejected, lapsed, expired), the ingredient's total when requested or accepted, the justification, the requester, the decider, the decision date and comment.
- **Applied limit**: the effective limit an approval applied to one ingredient of the version (missing, not restricted, a number with its kind, or a text condition).
- **Warning acknowledgement**: the approver's acknowledgement of one ingredient's warning on one version, with who and when.
- **Version event**: one step in a version's history with its kind, who, when and its details.
- **Reserved formula number**: a discarded formula's number, with who reserved it by discarding and when.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All nine operations of this story answer as the contract describes, and no operation is left planned for this story.
- **SC-002**: Every case of the vectors `formula-total`, `formula-number-unique`, `decision-comment` and `approval-text` gets its expected verdict and code, and a refusal through the API carries the same code.
- **SC-003**: Every 409 these operations, and the operations already built, give to a valid request carries a code the contract lists for that operation.
- **SC-004**: Nobody who edited a version can approve it or decide its deviations, in any test with any combination of roles.
- **SC-005**: After an approval, exactly one version of the formula is in force, and every other variant of its version number is not selected.
- **SC-006**: The database built from the migrations equals the logical model's DDL, and all product CI jobs pass on the pull request.

## Assumptions

- "Editors" are those of BR-09: the author, every author before a take-over, and everyone who changed the composition or product type. Submitting, requesting a deviation, taking over without a change, approving or returning does not make anyone an editor; a take-over makes the new author one.
- The withdrawal, the submission, the request and the discard are refused with 403 to anyone but the version's current author, as US-12 refuses changes of a draft.
- The ingredient's total at acceptance is the total when the head of R&D accepts it: the recorded total is updated to it at acceptance, as the prototype does.
- A version's "last change" moves on a change of its composition or product type, as in US-12, and on a take-over or discard, as in the prototype; the other steps are dated in the history and in their own fields.
- Out of scope:
  - the formula sheet, batch scaling and the INCI list (US-14);
  - the prototype and its switch to the backend (T-12);
  - #98 R2-4…R2-6, #87, #95 and #104;
  - Bug #41;
  - any change of ai-factory-core.

## Sources *(mandatory)*

**Jira**: –

| Source | Reference | Used for |
|---|---|---|
| #109 | issue body, 2026-12-11 | scope, operations, acceptance |
| #79 | E4 epic grilling P1, P2, P3 | scope, `x-planned` owners, application roles |
| #98 | R2-1, R2-2, R2-3 | the deferred findings fixed here |
| US-13 | `docs/roadmap.md` (E4) | the roadmap item |
| FR-12, FR-13, FR-14, FR-15, FR-22, FR-23, FR-35 | `docs/requirements/requirements.md` | the behaviour of this story |
| FR-20, FR-29, FR-32, FR-37, NFR-02 | `docs/requirements/requirements.md` | roles, warnings, variants, compliance flag, audit trail |
| BR-01, BR-05…BR-12, BR-16, BR-19, BR-25, BR-26 | `docs/domain-model.md` | submission, limits, deviations, editors, variants, applied limits, marketing view, take-over, discard, copy |
| ADR-0002 | `docs/adr/ADR-0002-company-sign-in-with-application-roles-assigned-to-directory-groups.md` | application roles per operation |
| SRC-01@v1 §3 | `docs/sources/SRC-01-product-brief/v1/content.md` | approval by a reviewer |
| SRC-01@v2 §4.4 | `docs/sources/SRC-01-product-brief/v2/content.md` | variants, one approved |
| SRC-02@v1 §4.1, §4.2, §5.2, §6.1 | `docs/sources/SRC-02-formulation-procedure/v1/content.md` | submission, deviation, approval |
| SRC-04@v1 §Ustalenia | `docs/sources/SRC-04-rd-meeting-notes/v1/content.md` | four eyes, deviation by the head of R&D, copy |
| T-08 | `specs/102-prototype-contract/research.md` R6, R7 | the provisional 409 codes, the take-over of a changed draft |
| T-09 | `specs/082-invariant-vectors`, `tests/vectors/` | the invariants and their codes |
| US-12 | `specs/097-formula-composition-backend` | editors, the reads, the composition service |
| specs 020, 029, 034 | `specs/020-version-approval`, `specs/029-parallel-variants`, `specs/034-copy-take-over-discard` | the accepted prototype's rules |
