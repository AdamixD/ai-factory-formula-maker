# Feature Specification: Formula sheet through report-service, batch scaling and the marketing INCI list, on the backend

**Feature Branch**: `feat/111-formula-sheet-backend`

**Created**: 2026-12-11

**Status**: Draft

**Input**: User description: "US-14 (#111): the formula sheet of an approved version for a batch size, rendered as a PDF by report-service, with the batch scaling of FR-17, and the marketing INCI list of FR-31, on the backend; with the PO proxy's answers Q1–Q4 and the technical defaults of 2026-12-11."

## Clarifications

### Session 2026-12-11 (grounded input)

This is the US-14 feature grilling with the product owner, through the coordinator session acting as the product owner's proxy. The decisions were taken by the coordinator session as the product owner's proxy on 2026-12-11 and are recorded in #111: "US-14, decyzje PO (koordynator jako PO proxy, 2026-12-11): Q1 1, Q2 1, Q3 1, Q4 1. Ustawienia techniczne akceptuję zgodnie z rekomendacjami. Do Q1: P6 zostaje dla użytkownika, czekamy do ok. 60 s i oddajemy PDF albo błąd, nic nie jest zapisywane. Podaj w specu wartość limitu oczekiwania jako parametr, a w opisie PR-a wpisz, że limit 120 s po stronie report-service jest wyższy."

Everything not asked follows the accepted prototype v1: `specs/018-batch-scaling`, `specs/037-formula-sheet-marketing-view` and `web/src/domain/batch.ts`, `sheet.ts`, `inci.ts`. Earlier decisions:
- the E4 epic grilling #79: P4 (report-service adds the optional recipe card details; FR-38 unchanged), P5 (the export takes a batch size in whole grams; a line whose batch mass rounds to 0.0 g blocks it with a message naming the raw material; FR-17 unchanged), P6 (the backend calls report-service with client credentials and returns the PDF at once; nothing about the export is stored);
- T-08 (`specs/102-prototype-contract/research.md` R6): the provisional 409 code `version-not-approved` of `getInciList` and `getFormulaSheet`;
- US-13 (`specs/109-approval-lifecycle-backend`): an approval stores its approver, its applied limits and the accepted deviations; a later approval supersedes the version in force.

- Q: How does "returns the PDF at once" (P6) work now that report-service renders cards asynchronously (its contract 0.5.0: 202, then the report's state, then its file)? → A: P6 stays for the user. formula-maker hands report-service the card, waits for it up to the export wait (a setting, 60 s by default; report-service's own bound is 120 s, so formula-maker gives up first) and answers with the PDF in the same request. When the card failed or is not ready in time the user gets an error and may try again. Nothing about the export is stored (PO proxy 2026-12-11, Q1).
- Q: What about allergens? formula-maker holds no allergen data, and report-service's card has an allergen section. → A: The sheet has no allergen section: no allergens and no heading are sent (PO proxy 2026-12-11, Q2).
- Q: How does an accepted deviation read on the sheet? → A: Under "Dotyczy" the INCI name; under "Opis" the ingredient's total in the version, the internal limit applied at approval, who accepted the deviation and when, for example "Udział łączny 1,2 % w/w powyżej limitu wewnętrznego 1 %; zaakceptował(a) Anna Nowak 2026-12-05" (PO proxy 2026-12-11, Q3).
- Q: Who may export the PDF? → A: The people who see the sheet data (`Formula.Reader`: technologists, the senior technologist, the head of R&D, regulatory), not marketing, and only for an approved version, in force or superseded (BR-20; PO proxy 2026-12-11, Q4).
- Q: An approved version without water q.s. may total 99.99–100.01 % (BR-01), and report-service refuses a card whose shares do not sum to exactly 100 % (its FR-09). What does the export do? → A: It refuses the export before calling report-service, with a conflict whose message gives the total ("Suma udziałów 99,99 % – karta wymaga dokładnie 100 %"); the user's way out is a new version or water q.s. No change request goes to report-service now; the product owner decides about a change there separately, as report-service's product owner. The spec records the mismatch as a known limitation of the integration (PO proxy 2026-12-11, clarify, option B: "Eksport odrzucamy przed wywołaniem report-service, z 409 i komunikatem podającym sumę … Nie zgłaszaj teraz CR do report-service. Zapisz to w spec jako znane ograniczenie integracji").
- Q: Which operations? → A: `getFormulaSheet` stays the sheet data for a batch size with 0.1 g (FR-17, FR-38). The PDF is a new operation that takes the batch size in whole grams (P5). `getInciList` answers only for an approved version, in force or superseded. The contract goes from 0.4.0 to 0.5.0. report-service is a new upstream of formula-maker with client credentials, and the export is tested against a stub of report-service's published contract (PO proxy 2026-12-11, technical defaults).

## User Scenarios & Testing *(mandatory)*

The actors are the roles of ADR-0002 (FR-20): technologists, the senior technologist, the head of R&D and regulatory read formulas' work (`Formula.Reader`); marketing sees only approved versions as INCI lists (`Formula.Viewer` without `Formula.Reader`; BR-19). report-service is the other AI Factory product that renders the formula sheet as a recipe card in PDF (SRC-02@v1 §8.1).

### User Story 1 - A technologist reads the formula sheet of an approved version for a batch size (Priority: P1)

A technologist opens the formula sheet of the approved version of a formula and enters a batch size. The system answers with the sheet data: the formula's number and name, the version, the product type, the batch size, each phase with its lines (raw material code, trade name, INCI name, share in % w/w, batch mass), the totals, the accepted deviations, the approver and the approval time, and for a superseded version the version that replaced it and when. Nothing is saved.

**Why this priority**: The sheet data is what the PDF prints and what the screen previews; the batch masses are the batch scaling of FR-17 that production weighs out.

**Independent Test**: Approve a version with phases, a water q.s. line and an accepted deviation; read its sheet for 5 kg and for 250 kg; compare every mass, total and field with the rule of BR-17 and the stored approval.

**Acceptance Scenarios**:

1. **Given** an approved version with lines of 70 %, 29.5 % and 0.5 %, **When** a technologist reads its sheet for 5000 g, **Then** the masses are 3500.0 g, 1475.0 g and 25.0 g, the total share is 100 % and the total mass is 5000.0 g.
2. **Given** an approved version with a water q.s. line, **When** its sheet is read, **Then** the q.s. line carries its computed share (100 % minus the other lines) and the mass of that share.
3. **Given** a batch of 10 000 g or less, **When** the sheet is read, **Then** each mass is rounded half up to 0.1 g; **Given** a batch above 10 000 g, **Then** each mass is rounded half up to 1 g (BR-17).
4. **Given** a version that a later approval superseded, **When** its sheet is read, **Then** it names the replacing version and its approval time; the version in force names none.
5. **Given** a version approved with an accepted deviation, **When** its sheet is read, **Then** the deviation is listed with its INCI name, the ingredient total, who accepted it and when; a rejected, lapsed or expired request is not listed.
6. **Given** a draft, a submitted or a not selected version, **When** its sheet is read, **Then** the system refuses it as not approved (BR-20); a discarded version is not found, as its composition is (BR-26; research R3).
7. **Given** a marketing viewer, **When** they read any sheet, **Then** they are refused (FR-20).
8. **Given** a batch size below 1 g, above 1 000 kg or with more than one decimal, **When** the sheet is read, **Then** the request is refused as invalid with the code of the vector `batch-size`.

---

### User Story 2 - A technologist exports the formula sheet as a PDF (Priority: P1)

A technologist chooses the batch size in whole grams and exports the sheet of an approved version. formula-maker hands report-service the card and answers with the PDF, which the technologist prints, signs and hands to production. If report-service does not deliver in time, the technologist sees an error and tries again.

**Why this priority**: The printed sheet is the document production works from (SRC-01@v2 §4.7, SRC-02@v1 §8.1); FR-38 is a Must.

**Independent Test**: Against a stub of report-service's contract, export an approved version for 5000 g and check the card the stub receives field by field, then the PDF in the answer; make the stub fail the card, hold it past the export wait, and refuse the token, and check each answer.

**Acceptance Scenarios**:

1. **Given** an approved version and report-service that makes the card available, **When** a technologist exports it for 5000 g, **Then** the answer is the PDF report-service rendered, and formula-maker stores nothing about the export.
2. **Given** that export, **Then** the card report-service receives carries the formula number as its code, the formula name, the version number, the product type, the approval date, the batch size of 5 kg, one phase per phase that has lines, with its letter and description (an empty description reads "Faza A"; report-service takes no phase without items; review R1-5), one item per formula line (the raw material's INCI name, its trade name, its share with water q.s. at its computed share, its batch mass, its raw material code), no allergens and no allergen heading, the approver's name, and for a superseded version the replacing version.
3. **Given** a version approved with an accepted deviation, **When** it is exported, **Then** the card carries one deviation per accepted deviation: "Dotyczy" the INCI name, "Opis" the ingredient total, the internal limit applied at approval, who accepted it and when (Q3).
4. **Given** a batch size that is not a whole number of grams, or outside 1 g to 1 000 kg, **When** it is exported, **Then** the request is refused as invalid and report-service is not called (P5).
5. **Given** a line whose batch mass rounds to 0.0 g for the chosen batch, **When** it is exported, **Then** the export is refused and the refusal names that line's raw material; report-service is not called (P5).
6. **Given** an approved version without water q.s. whose total share is 99.99 %, **When** it is exported, **Then** the export is refused with a message that gives the total ("Suma udziałów 99,99 % – karta wymaga dokładnie 100 %"); report-service is not called; the sheet data of User Story 1 is still answered (clarify 2026-12-11).
7. **Given** report-service sets the card failed, **When** the export waits for it, **Then** the user gets an error that the sheet could not be prepared and may try again.
8. **Given** report-service has not made the card available within the export wait, **When** the export waits, **Then** the user gets an error that the sheet was not ready in time and may try again.
9. **Given** report-service cannot be reached, refuses formula-maker's credentials or refuses the card, **When** the export runs, **Then** the user gets an error that the sheet could not be prepared, and the cause is in formula-maker's log.
10. **Given** a version that is not approved or superseded, or a marketing viewer, **When** the export is asked for, **Then** it is refused as for the sheet data (BR-20, FR-20) and report-service is not called.

---

### User Story 3 - Marketing reads the INCI list of an approved version (Priority: P2)

A marketing user opens a formula and reads the INCI list of its version in force, or of a superseded version: the INCI names in descending order of each ingredient's total, without shares or masses, to copy onto packaging.

**Why this priority**: FR-31 is a Should; marketing needs it before the launch of a product, not for production.

**Independent Test**: Approve a version where one INCI appears on two lines and water is q.s.; read its INCI list as marketing and as a technologist; compare the order with the totals.

**Acceptance Scenarios**:

1. **Given** an approved version, **When** a marketing user reads its INCI list, **Then** the list holds each INCI name once, by the ingredient's total in the version, highest first, counting every line of the ingredient and water q.s. with its computed share.
2. **Given** two ingredients with equal totals, **When** the list is read, **Then** they stand in alphabetical order.
3. **Given** a superseded version, **When** its INCI list is read, **Then** the list is answered as for the version in force.
4. **Given** a draft, a submitted or a not selected version, **When** its INCI list is read by anyone, **Then** it is refused as not approved (BR-19, BR-20); a discarded version is not found (research R3).
5. **Given** a technologist, **When** they read the INCI list, **Then** they get the same list (`Formula.Viewer` is a role of every business role).

---

### Edge Cases

- A version approved without a q.s. line whose total is within the tolerance of BR-01 but not exactly 100 % (for example 99.99 %): the export is refused before report-service is called, with a message that gives the total (FR-015); its sheet data is still answered.
- An unknown version id, or a discarded variant's, answers 404, as every read of a version's composition does (BR-26).
- The batch size of the export is 1 g: every line under 5 % rounds to 0.0 g and blocks the export (P5); the refusal names the first such raw material in the sheet's order.
- An accepted deviation whose internal limit applied at approval was not a number (a text condition): "Opis" gives the condition's text instead of a value.
- Two exports of the same version at once: each hands report-service its own card; nothing is shared or stored.
- report-service's answer is not a PDF, or its file has expired before it was read: treated as a failed card.
- The export wait is set below a few seconds: the export usually fails as not ready in time; the setting's documentation says so.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST answer the formula sheet data of an approved version, in force or superseded, for a batch size of 1 g to 1 000 kg with up to one decimal, to a caller with `Formula.Reader`: the formula number and name, the version number (never a variant letter), the product type, the batch size, each phase with its letter, description and lines in the composition's order, each line with its raw material code, trade name, INCI names, share, q.s. flag and batch mass, the total share, the total mass, the accepted deviations (INCI name, ingredient total, who decided and when), the approver and the approval time, and for a superseded version the replacing version's number and approval time (FR-38, BR-20; `getFormulaSheet`).
- **FR-002**: The system MUST compute each line's batch mass as its share × the batch size, a water q.s. line with its computed share, rounded half up to 0.1 g for batches up to 10 kg and to 1 g above, and the total mass as the sum of the rounded masses (FR-17, BR-17).
- **FR-003**: The system MUST refuse the sheet, the export and the INCI list of a version that is not approved or superseded with a conflict carrying the code `version-not-approved`, and MUST answer an unknown or discarded version with not found.
- **FR-004**: The system MUST refuse the sheet and the export to a caller without `Formula.Reader` (FR-20).
- **FR-005**: The system MUST offer the export of the formula sheet as a PDF for a batch size in whole grams from 1 g to 1 000 kg, to a caller with `Formula.Reader` (P5, Q4).
- **FR-006**: The export MUST refuse, before calling report-service, a batch for which a line's mass rounds to 0.0 g, with a conflict whose code names the refusal and whose detail names that line's raw material (code and trade name) (P5).
- **FR-007**: The export MUST hand report-service the card of the sheet of FR-001 for that batch size, mapped as User Story 2 scenario 2 and 3 say, with formula-maker's own client credentials (P6; GR-AUTH-007).
- **FR-008**: The export MUST wait for report-service's card up to the export wait, a setting with a default of 60 s, and MUST answer with the PDF report-service rendered when it is available within that time (Q1).
- **FR-009**: The export MUST answer with a server-side error when report-service fails the card, does not make it available within the export wait, cannot be reached, refuses the credentials or refuses the card: one status for a card that could not be prepared and another for one that was not ready in time, so the client words its message and offers to try again; the problem holds no detail of report-service's answer, which goes to formula-maker's log (Q1; GR-ERR-004).
- **FR-010**: The export MUST NOT store anything about the export: no report id, no card, no file (P6).
- **FR-011**: The system MUST answer the INCI list of an approved version, in force or superseded, to a caller with `Formula.Viewer`: each INCI name once, by the ingredient's total in the version (every line of the ingredient, water q.s. with its computed share), highest first, equal totals in alphabetical order, without shares or masses (FR-31, BR-19; `getInciList`).
- **FR-012**: The contract MUST describe the new export operation, drop the `x-planned` marker of `getFormulaSheet` and `getInciList`, and list each operation's 409 codes in `x-preconditions`; its version becomes 0.5.0, because the contract rules count two changes as breaking: the new `x-preconditions` code `version-not-approved` of `getFormulaSheet` and `getInciList`, and `FormulaSheet.totalSharePct` widened to `ShareSum` (an approved version may total 100.01 %, BR-01). No client is broken, as both operations were never served (review R1-1).
- **FR-013**: The system MUST call report-service only through an upstream entry `report_service` of formula-maker's list of upstreams (`contracts/upstreams.yaml`), with the roles report-service requires for a recipe card and for reading a report, and the identity provider manifest (`contracts/idp.yaml`) MUST declare the service's client that makes the call (GR-AUTH-001, GR-AUTH-002, GR-AUTH-008; review R1-4).
- **FR-014**: Every refusal MUST be a problem in the form every operation of the contract uses (GR-ERR-003).
- **FR-015**: The export MUST refuse, before calling report-service, a version whose total share is not exactly 100 %, with a conflict whose code names the refusal and whose detail gives the total, for example "Suma udziałów 99,99 % – karta wymaga dokładnie 100 %" (clarify 2026-12-11; report-service FR-09).

### Key Entities

- **Formula sheet** (computed value `formula_sheet`, contract `FormulaSheet`): the data of an approved version for a batch size; computed from the version, its composition, its approval and its deviations; never stored.
- **INCI list** (computed value `inci_list`, contract `InciList`): the INCI names of an approved version by ingredient total; never stored.
- **Recipe card** (report-service's `RecipeCardInput`): the formula sheet as report-service accepts it; built for one export and discarded.
- **Upstream `report-service`**: the entry of formula-maker's list of upstreams that names report-service's address, its audience and the authentication with client credentials.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every acceptance scenario of User Story 1, every batch mass and total equals the value of the rule of BR-17 computed by hand, for batches of 1 g, 5 kg, 10 kg, 10.0001 kg and 1 000 kg.
- **SC-002**: When report-service renders a card in its normal time (seconds), a technologist gets the PDF of a sheet in the same request, without a second step.
- **SC-003**: When report-service fails or is slow, the user gets an answer no later than the export wait plus the time limit of one call to report-service, never a request that hangs.
- **SC-004**: After any number of exports, formula-maker's database holds no row more than before.
- **SC-005**: The INCI list of a version and the order of the limit check's ingredient totals agree for every approved version (the initial data holds no formulas, so the tests build them).
- **SC-006**: No operation of the contract carries `x-planned: US-14` any more.

## Assumptions

- Known limitation of the integration: BR-01 accepts a total of 100 % ±0.01 %, while report-service's recipe card requires shares that sum to exactly 100 % (its FR-09). A version approved without water q.s. at a total other than exactly 100 % has sheet data but no PDF (FR-015); the user makes a new version, or uses water q.s. Whether report-service accepts the tolerance is the product owner's separate decision as report-service's product owner (clarify 2026-12-11).

- Batch scaling of a draft or of any version on the formula's page ("Partia", FR-17) stays computed by the client from the composition with the same rule; this story serves the batch masses of an approved version's sheet, which the PDF prints. FR-17 does not change (#79 P5).
- A raw material has exactly one ingredient in the first release (BR-15), so one formula line is one card item with one INCI name.
- The approval date on the card is the approval time's date in the company's time zone (Europe/Warsaw).
- report-service's contract 0.5.0 is the one published in `AdamixD/ai-factory-report-service` (`contracts/openapi.yaml`); its address, audience and formula-maker's credentials there are settings of the environment. report-service is not deployed yet (its T-05); the export is tested against a stub of its contract, and the address is set when report-service is deployed.
- The PDF answer carries a file name of the formula number, the version and the batch size.
- Polish wording of the problems on the screen is settled when the prototype switches to the backend (T-12); the API's `code` identifies each refusal.

## Sources *(mandatory)*

**Jira**: –

| Source | Reference | Used for |
|---|---|---|
| #111 | issue body, 2026-12-11 (decisions Q1–Q4) | scope, operations, acceptance, the PO proxy's answers |
| #79 | E4 epic grilling P4, P5, P6 | report-service's optional details, whole grams and 0.0 g, PDF at once and nothing stored |
| US-14 | `docs/roadmap.md` (E4) | the roadmap item |
| FR-17, FR-31, FR-38 | `docs/requirements/requirements.md` | the behaviour of this story |
| FR-20 | `docs/requirements/requirements.md` | roles: marketing sees no sheet |
| BR-01, BR-02, BR-03, BR-15, BR-16, BR-17, BR-19, BR-20 | `docs/domain-model.md` | total tolerance, water q.s., share precision, one ingredient per raw material, applied limits, batch rounding, marketing view, sheet only for approved versions |
| ADR-0002 | `docs/adr/ADR-0002-company-sign-in-with-application-roles-assigned-to-directory-groups.md` | application roles per operation |
| SRC-01@v2 §4.7, §6 | `docs/sources/SRC-01-product-brief/v2/content.md` | the formula sheet, the marketing view |
| SRC-02@v1 §7.1, §8.1 | `docs/sources/SRC-02-formulation-procedure/v1/content.md` | batch scaling, the formula sheet through report-service |
| report-service contract 0.5.0 | `AdamixD/ai-factory-report-service` `contracts/openapi.yaml` (develop, 2026-12-11) | `createRecipeCard`, `getReport`, `downloadReportFile`, `RecipeCardInput`, the 120 s bound, shares summing to exactly 100 (its FR-09) |
| report-service US-05 | AdamixD/ai-factory-report-service#29, PR AdamixD/ai-factory-report-service#36 | the optional recipe card details |
| T-08 | `specs/102-prototype-contract/research.md` R6 | the code `version-not-approved` |
| T-09 | `specs/082-invariant-vectors`, `tests/vectors/batch-size.json` | the batch size invariant |
| US-13 | `specs/109-approval-lifecycle-backend` | approval, applied limits, deviations, superseding |
| specs 018, 037 | `specs/018-batch-scaling`, `specs/037-formula-sheet-marketing-view` | the accepted prototype's rules |
