# Feature Specification: Parallel variants and the comparison of two variants

**Feature Branch**: `feat/29-parallel-variants`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "US-06 (#29) Parallel variants of a formula, one approved as the next version, and the side-by-side comparison of two variants (FR-32, FR-33; related FR-05, FR-12…FR-15, FR-20, FR-31, NFR-01, NFR-02, NFR-03; BR-07, BR-09, BR-10, BR-11, BR-25), on mocks, with the decisions of the feature grilling of 2026-12-04 recorded under Clarifications."

## Clarifications

### Session 2026-12-04 (feature grilling with the product owner)

- Q: How does an approved variant show its letter? → A: The approved version is "v3" everywhere (list, version in force, formula page); the versions table and the history add "wariant B". A variant not selected is "v3 A" with the state "Niewybrany".
- Q: Does a single draft have a letter; who starts a variant? → A: Every draft of the next version is a variant with a letter, also the only one ("v3 A"; a new formula starts at "v1 A"). "Nowy wariant" is on the formula page for technologists and senior technologists (not regulatory, not marketing, not the head of R&D, who does not edit formulas); it copies the latest approved version or, when the formula has none, an open variant the person chooses. The existing sample drafts get the letter A.
- Q: Do deviations carry over to a variant? → A: No; each variant requests its own; the head of R&D decides on a concrete composition.
- Q: Where and how are two variants compared? → A: A separate screen "Porównanie" opened from the "Wersje" table (tick two rows → "Porównaj"); one table by phase with the raw material, its share and its phase on the left and on the right; markers "tylko w v3 A", "inny udział", "inna faza"; any two versions or variants of the formula, the approved one included; the address keeps the choice; a state "Brak różnic" when the compositions are identical.
- Q: May several variants be submitted at once? → A: Any number; approving one closes every other variant of that version, drafts and submitted, as "Niewybrany"; their pending deviation requests get a history entry "wygasła – wariant niewybrany"; the approval dialog warns "Zatwierdzenie zamknie jako niewybrane: v3 A (przesłany), …"; the author of a variant not selected sees on its page which variant was approved and by whom.
- Q: How does the formula list show several open variants? → A: "W toku" shows "v3: 2 warianty" and the badge of the furthest state (Odstępstwo do decyzji > Przesłana > Szkic); the "W toku" filter matches when any variant matches; "Autor" lists the variants' authors, comma-separated; with one variant nothing changes ("v3 A" and its state).
- Q: Which variant does the formula page open with? → A: The viewer's latest-changed open variant; without one, the latest-changed open variant; without open variants, the version in force. Another is chosen in "Wersje" (and in "Skład" as before). Marketing sees only approved versions.
- Q: Sample data and the test clock (#27 R3-7)? → A: In US-06, with one wave of changed screenshots: KN-07 gets v3 B (Kamil Duda, submitted, Phenoxyethanol lowered, Sensiva SC 50 – Ethylhexylglycerin, S-012 – raised); the existing drafts get A. Sample dates do NOT move (some come from sources or US-03); instead the end-to-end tests run with a fixed date after the last sample event, 2026-12-15.
- Q: Is the summary of decisions 1–8 and the defaults the shared understanding? → A: Yes; the product owner: "Tak – to wspólne rozumienie US-06 (ustalenia 1–8 i wartości domyślne). Pisz spec, plan i zadania i buduj."

### Defaults confirmed with the summary

- Letters A…Z, the next free letter of the version; at Z "Nowy wariant" is disabled with the reason.
- A new variant copies the phases, the lines and the product type of its source, never its deviations, acknowledgements or history; its history starts with "Utworzony z v2" (or "z v3 A"); its author is the person who started it.
- Comparison: rows in the order of the left side's phases and lines, then the rows only in the right side; a share difference shown as "+0,300" / "−0,300" (right minus left); not for marketing (like "Partia").
- The end-to-end clock: the product's own sign-in helper fixes the date 2026-12-15 for its tests (the shared test state belongs to ai-factory-core, which is asked for a configurable fixed time).

### Sample KN-07 v3 B (product owner, 2026-12-04)

- KN-07 v3 A already holds Sensiva SC 50 0,100 % in phase C and a raw material appears once per phase (BR-24), so v3 B raises it: Phenoxyethanol 0,900 → 0,600 %, Sensiva SC 50 0,100 → 0,400 %, water 72,250 %, total 100,000 % (v3 B is submitted, so its total is within the tolerance). Created by Kamil Duda from v2 on 01.12.2026, submitted on 02.12.2026. The marker "tylko w …" is shown by a test in which a technologist adds a line to a new variant.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Start and work on parallel variants (Priority: P1)

A technologist starts a variant of a formula; it is a draft of the next version with the next free letter, copied from the latest approved version (or, without one, from an open variant chosen by the person). Several variants of one version exist at once, each edited, submitted and given deviations on its own.

**Why this priority**: FR-32; the brief replaces "one draft at a time" by parallel variants of the next version (SRC-01@v2 §4.4); without variants nothing can be compared or selected.

**Independent Test**: As Tomasz Wróbel open KN-07 (v3 A his draft, v3 B Kamil Duda's submitted variant): "Wersje" lists v3 A and v3 B; "Nowy wariant" creates v3 C from v2 with its history "Utworzony z v2"; the formula list shows "v3: 3 warianty".

**Acceptance Scenarios**:

1. **Given** KN-07 with v2 in force and the open variants v3 A (draft, Tomasz Wróbel) and v3 B (submitted, Kamil Duda), **When** Tomasz Wróbel opens KN-07, **Then** the page opens with v3 A (his latest-changed open variant), "Wersje" lists v3 B, v3 A, v2 and v1 with their states and authors, and "Skład" offers every version and variant in its choice.
2. **Given** that page, **When** Tomasz chooses "Nowy wariant" and confirms, **Then** a draft v3 C is created with his name as author, today's date, the phases, lines and product type of v2 and no deviations; its history starts with "Utworzony z v2"; the page shows v3 C.
3. **Given** TN-03 with only the draft v1 A and no approved version, **When** Kamil Duda chooses "Nowy wariant", **Then** he must choose the open variant to copy ("v1 A"), and the new draft is v1 B with the history "Utworzony z v1 A".
4. **Given** a formula with no open variants and an approved version (SR-11 v1), **When** a technologist chooses "Nowy wariant", **Then** the draft is v2 A copied from v1.
5. **Given** variants A…Z of a version, **Then** "Nowy wariant" is disabled with the reason "Wersja ma już warianty A–Z.".
6. **Given** a head of R&D, regulatory or marketing user, **Then** "Nowy wariant" is not offered.
7. **Given** two variants of one version, **When** each author edits, submits, withdraws or requests a deviation on their own variant, **Then** nothing changes in the other variant, and a deviation accepted for one variant does not count for another.
8. **Given** a new formula, **When** it is created, **Then** its first draft is "v1 A".

---

### User Story 2 - Approve one variant, close the others (Priority: P1)

A reviewer approves one submitted variant: it becomes the next approved version, the previous approved version is superseded and every other variant of that version, draft or submitted, becomes "Niewybrany", read-only, kept in history.

**Why this priority**: FR-32, BR-25; exactly one version is in force and the not-selected variants stay in the history (SRC-01@v2 §4.4).

**Independent Test**: As Anna Kowal open KN-07 v3 B (submitted by Kamil Duda) and approve it: the dialog warns that v3 A (szkic) closes; after approval KN-07 shows v3 in force, v2 "Zastąpiona", v3 A "Niewybrany"; Tomasz Wróbel sees on v3 A that v3 (wariant B) was approved by Anna Kowal.

**Acceptance Scenarios**:

1. **Given** KN-07 v3 B submitted and v3 A a draft, **When** Anna Kowal chooses "Zatwierdź" on v3 B, **Then** the dialog says "Zatwierdzenie zamknie jako niewybrane: v3 A (szkic)." together with the warnings to acknowledge, as in US-05.
2. **When** she approves, **Then** v3 B becomes the approved v3 (shown as "v3" in the list, in "Skład" and in the page header of the version; "Wersje" and "Historia" add "wariant B"), v2 becomes "Zastąpiona", v3 A becomes "Niewybrany", read-only, with a history entry "Wariant niewybrany" naming the approved variant, the approver and the date.
3. **Given** a variant not selected with a pending deviation request, **When** another variant is approved, **Then** its history gets "Prośba o odstępstwo wygasła – wariant niewybrany" for that ingredient and the formula list no longer shows "Odstępstwo do decyzji" for it.
4. **Given** a variant not selected, **When** its author opens it, **Then** the bar "Zatwierdzanie" shows "Wariant niewybrany" with "Zatwierdzono v3 (wariant B): Anna Kowal, 15 gru 2026." and no action is offered; nobody can change, submit, approve or request a deviation on it.
5. **Given** several submitted variants, **Then** each may be approved or returned independently until one is approved; after that none of the others can be.
6. **Given** an approved variant with no other variants (only v3 A), **When** approved, **Then** nothing becomes not selected and the dialog shows no such warning.

---

### User Story 3 - Compare two versions or variants (Priority: P1)

A user who sees work in progress ticks two rows of "Wersje" and chooses "Porównaj"; a screen "Porównanie" shows the two compositions side by side by phase and marks what differs.

**Why this priority**: FR-33; the technologist and the reviewer must see how two variants differ before choosing (SRC-01@v2 §4.4).

**Independent Test**: As Anna Kowal open KN-07, tick v3 A and v3 B, choose "Porównaj": the table shows phases A, B, C; water, Phenoxyethanol and Sensiva SC 50 are marked "inny udział" with "+0,020", "−0,300" and "+0,300"; reloading the address shows the same comparison.

**Acceptance Scenarios**:

1. **Given** the "Wersje" table, **When** a user ticks one row, **Then** "Porównaj" stays disabled with the hint "Zaznacz dwie wersje"; **When** two rows are ticked, **Then** "Porównaj" opens "Porównanie"; a third row cannot be ticked while two are.
2. **Given** "Porównanie" of v3 A (left) and v3 B (right), **Then** one table lists, phase by phase, each raw material (code and trade name) with its phase and share on the left and on the right; a line present on one side only is marked "tylko w v3 A" (or "tylko w v3 B"); a line whose share differs is marked "inny udział" with the difference right minus left ("+0,300" / "−0,300"); a line in another phase is marked "inna faza"; unchanged lines are shown without a marker; the totals of both sides close the table.
3. **Given** the comparison, **When** the user reloads or shares the address, **Then** the same two versions are compared; **Given** an address with a version the formula does not have, **Then** the screen says so and links back to the formula.
4. **Given** two versions with identical compositions (a new variant compared with its source), **Then** the screen shows "Brak różnic" above the table.
5. **Given** the user swaps the sides ("Zamień strony"), **Then** left and right swap and the differences change sign.
6. **Given** a marketing user, **Then** there are no tick boxes, no "Porównaj" and the address of "Porównanie" shows "Brak dostępu".

---

### User Story 4 - Formula list and page with several variants (Priority: P2)

The formula list and the formula page show several open variants without losing what US-01…US-05 show for one.

**Why this priority**: FR-05; reviewers find work through the list's "W toku" column and filter (US-05).

**Independent Test**: As Anna Kowal open the formula list: KN-07 shows "v3: 2 warianty" with "Przesłana", authors "Kamil Duda, Tomasz Wróbel"; the filter "W toku: Szkic" also lists KN-07; ŻM-04 shows "v2 A" with "Przesłana".

**Acceptance Scenarios**:

1. **Given** KN-07 with two open variants, **Then** the list's "W toku" shows "v3: 2 warianty" and the badge of the furthest state over its variants (Odstępstwo do decyzji > Przesłana > Szkic), and "Autor" lists the variants' authors, comma-separated, without repeats.
2. **Given** the "W toku" filter with "Szkic", "Przesłana" or "Odstępstwo do decyzji", **Then** a formula is listed when any of its open variants matches.
3. **Given** a formula with one open variant, **Then** the list shows "v2 A" and its state as before.
4. **Given** a user with open variants of their own, **When** opening the formula, **Then** the page shows the one they changed last; otherwise the open variant changed last; otherwise the version in force; an address naming a version keeps it.
5. **Given** marketing, **Then** the list and the page show only approved versions without letters, exactly as before.

---

### Edge Cases

- A formula whose open variants are all returned to drafts keeps them all open; approving is possible only for a submitted variant.
- Starting a variant while another variant of the version is submitted is allowed; the new one starts from the approved version, not from the submitted one.
- A version number never has open variants and an approved variant at the same time: approval closes the others at once.
- Letters are never reused within a version, even after a variant is not selected; the next free letter follows the highest one given.
- Two reviewers acting at once: an action on a variant whose state changed meanwhile (for example closed as not selected) is refused with a message to reload, and nothing changes (US-05).
- The comparison of a variant with itself is refused: the same row cannot be both sides.
- A q.s. water line is compared by its share computed from the other lines; its marker "q.s." is shown on its side.
- Raw materials are matched by code; one raw material in two phases of one side (allowed in different phases) is matched phase by phase first, then the remaining ones as "inna faza".
- Comparison of a version against a superseded or not-selected one is allowed; they are read-only and keep their compositions.
- A variant not selected never becomes a source for a new variant in this story (E7, FR-34).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST identify every formula version by its formula, its version number and, for versions created from US-06 on, a letter A…Z; every open version (draft or submitted) has a letter (FR-32 of the register; BR-10).
- **FR-002**: The system MUST let a technologist or a senior technologist start a variant: a draft of the formula's next version number (the number after the latest approved version, or the number of the open variants) with the next free letter, copied from the latest approved version or, when the formula has none, from an open variant the person chooses; the copy has the source's phases, lines and product type, the person as author and editor, and no deviations, acknowledgements or approval events (FR-32; Clarifications 2, 3).
- **FR-003**: The system MUST allow any number of open variants of one version number at a time and no open variants of two different numbers (BR-10), and refuse a variant beyond Z.
- **FR-004**: The system MUST keep each variant's composition, product type, editors, deviations, approval events and history to itself; all approval rules of US-05 apply per variant (FR-12…FR-15; BR-07, BR-09).
- **FR-005**: On the approval of one variant the system MUST make it the approved version, mark the previous approved version superseded, and make every other variant of that version number, draft or submitted, not selected: read-only, never approved later, with a history entry naming the approved variant, the approver and the date; pending deviation requests of those variants expire: they get a history entry "wygasła – wariant niewybrany", stop waiting for a decision and are never decided (FR-32; BR-25).
- **FR-006**: The approval dialog MUST list the variants the approval will close as not selected, with their states.
- **FR-007**: The system MUST show an approved or superseded version by its number alone ("v3") in the formula list, the version in force and the version choice, and add "wariant B" in "Wersje" and "Historia"; open and not-selected variants are shown as "v3 A" (Clarification 1).
- **FR-008**: The formula list MUST show, for a formula with several open variants, "v3: N warianty" with the badge of the furthest state (Odstępstwo do decyzji > Przesłana > Szkic) and the comma-separated authors; the "W toku" filter MUST match a formula when any open variant matches (FR-05; Clarification 6).
- **FR-009**: The formula page MUST open with the viewer's latest-changed open variant, otherwise the latest-changed open variant, otherwise the version in force, unless the address names a version (Clarification 7).
- **FR-010**: The system MUST offer, in "Wersje", tick boxes for at most two rows and "Porównaj", which opens "Porównanie" of the two ticked versions; the address keeps both versions (FR-33).
- **FR-011**: "Porównanie" MUST show one table by phase with each line's raw material, phase and share on the left and on the right, mark lines only on one side ("tylko w v3 A"), lines with a different share ("inny udział", with the signed difference right minus left) and lines in another phase ("inna faza"), show both totals, and show "Brak różnic" when the compositions are identical (FR-33; Clarification 4).
- **FR-012**: Marketing MUST see neither variants, nor "Nowy wariant", nor the comparison (FR-31; FR-20).
- **FR-013**: The history of a variant MUST record its creation ("Utworzony z v2"), and the not-selected closure, alongside the events of US-05 (NFR-02).
- **FR-014**: The sample data MUST give the existing drafts the letter A and add KN-07 v3 B as in Clarifications; no existing sample date changes; the end-to-end tests run on the fixed date 2026-12-15.

### Key Entities *(include if feature involves data)*

- **Formula version (variant)**: gains a letter (A…Z; none for the versions approved before variants existed in the sample data) and the state "not selected"; its history gains the events "created from" and "not selected", and "deviation request lapsed – variant not selected".
- **Variant comparison**: two versions of one formula and the rows of their lines matched by raw material and phase, each with a marker (only left, only right, different share, different phase, none) and the share difference; computed, not stored.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: After any approval, every formula has at most one approved version and no open variant of the approved version number.
- **SC-002**: A technologist starts a second variant of KN-07 and compares it with v3 B in under 1 minute.
- **SC-003**: Every difference between two compositions (a line only on one side, a different share, a different phase) is marked in the comparison; identical compositions show "Brak różnic".
- **SC-004**: Every variant not selected can be read back with its composition and history, and names the variant that was approved.
- **SC-005**: Every screen of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-006**: No English text is visible to the user apart from INCI names, codes and trade names.

## Assumptions

- The prototype runs on sample data in the browser; actions last until the page is reloaded, as in earlier stories.
- The versions approved before US-06 in the sample data (v1 and v2 of KN-07 and others) have no letter; they were made before variants existed and show as "v2".
- "Nowy wariant" follows the rights of creating and editing formulas (technologist and senior technologist), as decided in the grilling.
- Discarding, taking over and copying a draft (US-09), a variant from a not-selected variant (E7, FR-34) and the formula sheet with the marketing view (US-08) are other items.
- No notifications are sent; the list's state, badge and filters show what waits.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #29 | US-06 | the story, its grilling and its grounded input |
| US-06 | docs/roadmap.md, epic E1 (#5) | replaces new versions (FR-16 → FR-32, CR-003) |
| #27 | review R3-7 | the fixed end-to-end date after the last sample event |
| FR-32 | requirements register, accepted (CR-003) | parallel variants, one approved, the others not selected |
| FR-33 | requirements register, accepted (CR-003) | the comparison of two versions or variants |
| FR-34 | requirements register, accepted, Could (E7) | out of scope: a variant from a not-selected variant |
| FR-05, FR-12…FR-15, FR-20, FR-31 | requirements register, accepted | the list, the approval flow, rights, marketing view |
| NFR-01, NFR-02, NFR-03 | requirements register, accepted | Polish interface, audit trail, permanent approved versions |
| BR-07, BR-09, BR-10, BR-11, BR-24, BR-25 | docs/domain-model.md | deviations per version, four eyes, variants, permanence, one line per raw material and phase, not selected |
| CR-003 | docs/requirements/changes.md | parallel variants instead of one draft |
| SRC-01@v2 | §4.4 | variants worked on in parallel, compared side by side, one approved, the rest kept in history |
| SRC-02@v1 | §6.2 | a change of an approved formula is a new version |
