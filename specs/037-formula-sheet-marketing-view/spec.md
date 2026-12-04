# Feature Specification: Formula sheet preview and marketing view

**Feature Branch**: `feat/37-formula-sheet-marketing-view`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "US-08 (#37) Formula sheet preview and marketing view (FR-19, FR-31; related FR-17, FR-20, FR-32, NFR-01; BR-17, BR-19, BR-20), on mocks, with the decisions of the feature grilling of 2026-12-04 recorded under Clarifications (grounded input on issue #37)."

## Clarifications

### Session 2026-12-04 (feature grilling with the product owner)

- Q: Who sees the formula sheet, and for which versions? → A: The technologist, senior technologist, head of R&D and regulatory; not marketing (the sheet has shares, BR-19). Only for an approved version: the one in force and a superseded one (both were approved, SRC-02@v1 §8.1). The sheet of a superseded version says "Wersja nieobowiązująca – zastąpiona przez v3 <date>" in its header, on screen and in print. A draft, submitted, not-selected or discarded variant has no sheet; instead of the action a short note "Kartę receptury można przygotować tylko dla zatwierdzonej wersji".
- Q: Where does it open and how is it printed? → A: "Karta receptury" in "Partia" (a sheet is always for a batch size) opens a separate page with a preview that looks like an A4 print, with "Drukuj" (the browser's print, which can also save a PDF). The page says "Podgląd. W wersji docelowej plik PDF przygotuje serwis raportów."; that note is not printed (it is for the app's user, not part of the sheet). After P3, "Eksportuj PDF" from report-service replaces "Drukuj".
- Q: The batch size on the sheet? → A: Taken from "Partia" (default 5 kg, quick 5 kg and 250 kg); the sheet page has the same "Wielkość partii" field and quick choices, so it changes without going back. Masses are rounded as in "Partia" (0,1 g up to 10 kg, 1 g above; SRC-02@v1 §7.1); the batch size is in the sheet's header.
- Q: What is on the sheet? → A: Exactly FR-19 and SRC-02@v1 §8.1: header – formula number and name, version ("v2", no variant letter), product type, batch size; phases (A, B, C…) with lines – INCI name, % w/w, batch mass; water q.s. with its computed share; the total 100 % and the batch mass at the bottom; a footer with the approver and the approval date and an empty "Podpis: ________" for the printed copy; an approved version with an accepted deviation (KR-15) gets one line "Zaakceptowane odstępstwo: Phenoxyethanol 0,95 % (dr Piotr Nowicki, 18 wrz 2026)". No trade names or raw material codes, no work data (author, history). A raw material column is a P3 question (E3), without a change request now.
- Q: Where does marketing see the composition? → A: A new section "Skład INCI" at the top of the formula page, for marketing only, for the version in force; choosing an earlier approved (superseded) version in "Wersje" shows its composition with "Wersja nieobowiązująca". Other roles do not have this section (they see the full "Skład").
- Q: The list's form? → A: One line as on the packaging, names separated by commas ("Aqua, Glycerin, Cetearyl Alcohol, …"), with "Kopiuj", which copies it to the clipboard and confirms with a short message.
- Q: The order? → A: By the ingredient's total share in the version: the same INCI from two raw materials counts once, with the sum of its shares; water q.s. with its computed share; equal totals alphabetically. No separate "below 1 % in any order" rule (a P3 or label question).
- Q: Sample data and screenshots? → A: Sample data unchanged (the sheet on KN-07 v2 and SR-11, the deviation on KR-15; marketing on KN-07). New states are documented by new region captures. The existing screenshots that change are listed to the product owner before implementation and taken in one CI wave.
- Q: Is this the shared understanding of US-08? → A: Yes; the product owner: "Wpisz ustalenia 1–8 na issue #37 jako grounded input. Potwierdzam je z góry, jeśli zgadzają się z odpowiedziami. Potem przejdź do kroków Spec Kit."

### Defaults (developer, within the grounded input)

- Names are never declined and nobody is addressed with gendered verbs (US-09 research R4): the footer reads "Zatwierdzenie: Anna Kowal, 10 lip 2026", not "Zatwierdził(a)". Dates use the app's medium date format (as in "Historia").
- Shares on the sheet, the deviation's total included, have three decimals as everywhere in the app (BR-03): "Zaakceptowane odstępstwo: Phenoxyethanol 0,950 % (dr Piotr Nowicki, 18 wrz 2026)"; the grilling's "0,95 %" was an example of the content, not of the format (review round 1).
- The superseded version's header names the version that replaced it and the date of that approval: KN-07 v1 → "Wersja nieobowiązująca – zastąpiona przez v2 10 lip 2026".

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Preview and print the formula sheet of an approved version (Priority: P1)

A technologist, senior technologist, head of R&D or regulatory user opens the formula sheet of an approved version for a batch size, checks it and prints it (or saves it as PDF from the print dialog), for the pilot batch and the documentation required by the procedure.

**Why this priority**: FR-19 (Must) and SRC-02@v1 §8.1: every approved formula has a printed sheet; it is the last Must story of prototype v1.

**Independent Test**: As Anna Kowal (senior technologist) open KN-07, choose v2 in "Wersje", in "Partia" choose 250 kg, then "Karta receptury": a page shows the sheet of KN-07 v2 for 250 kg – header, phases A–C with INCI, % w/w and masses in kg, total 100 % and 250 kg, "Zatwierdzenie: Anna Kowal, 10 lip 2026", "Podpis"; "Drukuj" opens the print dialog; the printed page holds only the sheet.

**Acceptance Scenarios**:

1. **Given** an approved version (in force or superseded) chosen on a formula's page, **When** a technologist, senior technologist, head of R&D or regulatory user looks at "Partia", **Then** it offers "Karta receptury".
2. **When** they choose it, **Then** a page "Karta receptury" opens for that formula, version and batch size, with the sheet: the formula number and name, the version without a variant letter ("v2"), the product type and the batch size; each phase with its letter and description and its lines (INCI name, % w/w, batch mass) in the order of the composition; water q.s. with its computed share; a total row with 100 % and the batch mass; the approver and the approval date ("Zatwierdzenie: Anna Kowal, 10 lip 2026") and an empty signature field "Podpis".
3. **Given** the sheet page, **Then** it shows the note "Podgląd. W wersji docelowej plik PDF przygotuje serwis raportów." and offers "Drukuj", "Wielkość partii" with the quick choices 5 kg and 250 kg, and a way back to the formula.
4. **When** the user changes the batch size on the sheet page, **Then** the masses and the header follow at once, rounded as in "Partia" (0,1 g up to 10 kg, 1 g above), and the address keeps the size; an invalid size shows the same message as in "Partia" and the sheet keeps the last valid size.
5. **When** the user chooses "Drukuj", **Then** the browser's print opens, and the printed page holds only the sheet: no navigation, no note "Podgląd…", no buttons or field.
6. **Given** KR-15 v1, approved with an accepted deviation, **Then** the sheet shows "Zaakceptowane odstępstwo: Phenoxyethanol 0,950 % (dr Piotr Nowicki, 18 wrz 2026)".
7. **Given** the sheet, **Then** it shows no trade names, raw material codes, author, editors or history.

---

### User Story 2 - No sheet for anything but an approved version (Priority: P1)

The sheet exists only for an approved version: a superseded version's sheet says it is no longer in force, a version still at work has no sheet, and marketing has none.

**Why this priority**: BR-20 and BR-19; a sheet of a version that was never approved, or one that is out of date without saying so, could reach the lab.

**Independent Test**: As Anna Kowal open KN-07 v1 (superseded) → "Karta receptury": the header says "Wersja nieobowiązująca – zastąpiona przez v2 10 lip 2026" and the print shows it. Open KN-07 v3 A (draft): "Partia" shows "Kartę receptury można przygotować tylko dla zatwierdzonej wersji" and no action. As Julia Bąk (marketing) open the sheet's address: the page says the sheet is not available.

**Acceptance Scenarios**:

1. **Given** a superseded version (KN-07 v1), **When** its sheet opens, **Then** its header says "Wersja nieobowiązująca – zastąpiona przez v2 10 lip 2026", on screen and in print.
2. **Given** a draft, submitted, not-selected or discarded variant chosen on a formula's page, **Then** "Partia" shows "Kartę receptury można przygotować tylko dla zatwierdzonej wersji" instead of the action.
3. **Given** the sheet's address of a version that is not approved, or that does not exist, **Then** the page says that the sheet is available only for an approved version, with a way back to the formula.
4. **Given** a marketing user, **Then** no formula page offers "Karta receptury", and the sheet's address shows that the page is not available to them (as "Porównanie").
5. **Given** the sheet's address of a formula that does not exist, **Then** the page shows "not found".

---

### User Story 3 - Marketing sees the INCI list of an approved version (Priority: P2)

A marketing user opens a formula and sees the ingredients of the version in force as one comma-separated line of INCI names in descending order, without shares or masses, and copies it into their materials.

**Why this priority**: FR-31 (Should); marketing needs the ingredient list for packaging and materials without seeing the recipe.

**Independent Test**: As Julia Bąk (marketing) open KN-07: "Skład INCI" shows "Aqua, Caprylic/Capric Triglyceride, Glycerin, Niacinamide, Butyrospermum Parkii Butter, Cetearyl Alcohol, Glyceryl Stearate, Phenoxyethanol, Tocopherol, Xanthan Gum, Parfum, Sodium Hyaluronate, Ethylhexylglycerin, Citric Acid" for v2; "Kopiuj" copies it and a message confirms it; choosing v1 in "Wersje" shows v1's list with "Wersja nieobowiązująca".

**Acceptance Scenarios**:

1. **Given** a marketing user on a formula's page, **Then** a section "Skład INCI" is the first section and shows the version in force as one line of INCI names separated by commas, with no share, mass, phase, trade name or code.
2. **Given** the list, **Then** its order is by each ingredient's total share in the version, highest first: the same INCI from two raw materials appears once with the sum of their shares; water q.s. counts with its computed share; equal totals are in alphabetical order.
3. **When** the user chooses "Kopiuj", **Then** the line is copied to the clipboard and a short message confirms it; when copying fails, a message says so.
4. **When** the user chooses a superseded version in "Wersje", **Then** "Skład INCI" shows that version's list and says "Wersja nieobowiązująca".
5. **Given** a technologist, senior technologist, head of R&D or regulatory user, **Then** the page has no "Skład INCI" (they see the full "Skład").
6. **Given** a marketing user, **Then** the page still shows no work in progress (no drafts, variants, authors or "Partia"), as before.

---

### Edge Cases

- The sheet's address has no batch size or an invalid one: the sheet uses the default 5 kg, as "Partia" does.
- The sheet's address has no version: the sheet is of the version in force; a formula without one (only drafts) shows that the sheet is available only for an approved version.
- The sheet's address names a variant letter of an approved version ("?version=2B"): it is the same version (approved versions have no letter on the sheet).
- The largest batch (1 000 kg) or the smallest one (1 g): masses keep the rounding rule and the sheet stays on one A4 page width without overflowing.
- Loading the formula or its composition fails: the sheet page shows an error with a retry, the marketing section shows an error with a retry.
- A formula whose approved version uses an inactive raw material: the sheet and the INCI list show it as usual (the approved version is permanent).
- Marketing on a formula with only one approved version: "Skład INCI" shows it without the note "Wersja nieobowiązująca".

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST offer "Karta receptury" in "Partia" to the technologist, senior technologist, head of R&D and regulatory, only when the chosen version is approved (in force or superseded); for any other chosen version "Partia" MUST show "Kartę receptury można przygotować tylko dla zatwierdzonej wersji" instead (FR-19, BR-20; Clarification 1).
- **FR-002**: "Karta receptury" MUST open a separate page for the formula, the version and the batch size, kept in its address, so it can be reloaded and shared (Clarification 2).
- **FR-003**: The sheet MUST show the formula number and name, the version without a variant letter, the product type, the batch size, each phase with its letter, description and lines (INCI name, % w/w, batch mass) in the composition's order, water q.s. with its computed share, the total share and the total batch mass, the approver and the approval date, and an empty signature field; nothing else from the work on the version (FR-19; Clarification 4).
- **FR-004**: Batch masses on the sheet MUST be computed and rounded exactly as in "Partia" (FR-17, BR-17; SRC-02@v1 §7.1).
- **FR-005**: The sheet page MUST let the user change the batch size with the same field, validation and quick choices as "Partia" (Clarification 3).
- **FR-006**: The sheet of a superseded version MUST state "Wersja nieobowiązująca – zastąpiona przez v<n> <date>" in its header, visible on screen and in print (Clarification 1).
- **FR-007**: The sheet of a version approved with an accepted deviation MUST list each accepted deviation: INCI name, total, who accepted it and when (Clarification 4).
- **FR-008**: "Drukuj" MUST open the browser's print; the print MUST contain only the sheet, without the application's navigation, the note "Podgląd…", buttons or fields (Clarification 2).
- **FR-009**: The sheet page MUST NOT be available to marketing, and MUST refuse a version that is not approved or does not exist with a message and a way back to the formula (BR-19, BR-20).
- **FR-010**: The system MUST show marketing a section "Skład INCI" on a formula's page: the chosen approved version (by default the one in force) as one line of INCI names separated by commas, without shares or masses, with "Kopiuj" that copies the line and confirms it with a short message; a superseded version is marked "Wersja nieobowiązująca" (FR-31, BR-19; Clarifications 5, 6).
- **FR-011**: The INCI list MUST be ordered by each ingredient's total share in the version, highest first, counting the same INCI once with the sum of its shares and water q.s. with its computed share; equal totals in alphabetical order (Clarification 7).
- **FR-012**: The other roles MUST NOT see "Skład INCI"; marketing MUST still see no work in progress (FR-20, FR-31).
- **FR-013**: The sample data MUST NOT change (Clarification 8).

### Key Entities *(include if feature involves data)*

- **Formula sheet**: a view of one approved formula version for a batch size: header (number, name, version, product type, batch size, and for a superseded version the version that replaced it and when), phases with lines (INCI, % w/w, mass), totals, accepted deviations, approver and approval date. Computed on request, not stored (domain model: formula sheet, produced by report-service after P3).
- **INCI list**: the ingredients of one approved version as INCI names ordered by total share, without shares; what marketing sees.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A technologist gets from a formula's page to a printed sheet of an approved version for a chosen batch size in under 1 minute.
- **SC-002**: For every approved sample version, the sheet's masses equal those of "Partia" for the same batch size, line for line.
- **SC-003**: No screen offers a sheet of a version that is not approved, and no marketing screen shows a share or a mass.
- **SC-004**: A marketing user copies the INCI list of a formula in under 15 seconds.
- **SC-005**: Every screen state of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-006**: No English text is visible to the user apart from INCI names, codes and trade names.

## Assumptions

- The prototype runs on sample data in the browser, as in earlier stories; the sheet is a preview printed by the browser. The PDF through report-service and the payload agreed with it are P3 questions (E3) and replace "Drukuj" later.
- An approved version always totals 100 % (the approval requires it), so the sheet has no "does not total 100 %" warning.
- The product type is shown with its Polish label, as elsewhere in the app.
- The "below 1 % in any order" rule for the INCI list and a raw material column on the sheet are P3 questions (docs/roadmap.md, E3), not part of this story.
- No change to the requirements register is needed: FR-19 and FR-31 hold as they are; BR-20 is made precise in the domain model (an approved version is in force or superseded).

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #37 | US-08 | the story, its grilling and its grounded input |
| US-08 | docs/roadmap.md, epic E1 (#5) | formula sheet preview and marketing view |
| E3 | docs/roadmap.md | the report-service payload, the raw material column and the "below 1 %" rule stay P3 questions |
| FR-19 | requirements register, accepted | the formula sheet's content for a batch size |
| FR-31 | requirements register, accepted | the marketing view: approved versions as INCI names in descending order |
| FR-17, FR-20, FR-32, NFR-01 | requirements register, accepted | batch masses, rights, variants, Polish interface |
| BR-17, BR-19, BR-20 | docs/domain-model.md | mass rounding, marketing sees no shares, a sheet only for an approved version |
| SRC-02@v1 | §7.1, §8.1 | mass rounding; the printed sheet of every approved formula |
| SRC-01@v2 | §3, §4.7, §6 | viewers export the sheet; the sheet as PDF from report-service; marketing and the full composition |
| #18 | US-07 (specs/018-batch-scaling) | "Partia", the batch size field and its address |
| #34 | US-09 (specs/034-copy-take-over-discard) | names are never declined (research R4) |
