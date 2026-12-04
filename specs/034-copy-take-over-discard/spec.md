# Feature Specification: Copy a formula, take over and discard a draft

**Feature Branch**: `feat/34-copy-take-over-discard`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "US-09 (#34) Copy a formula, take over and discard a draft (FR-22, FR-23, FR-24 → FR-35 by CR-004; related FR-06, FR-20, FR-31, FR-32, NFR-01, NFR-02, NFR-03; BR-09, BR-10, BR-11, BR-12, BR-14, BR-25), on mocks, with the decisions of the feature grilling of 2026-12-04 recorded under Clarifications. Since US-06 every draft is a variant with a letter."

## Clarifications

### Session 2026-12-04 (feature grilling with the product owner)

- Q: What can be taken over, and by whom? → A: A variant in state draft whose author is someone else, by a technologist or a senior technologist ("Przejmij wariant", with a confirmation). The taker becomes the author and joins the editors; the previous author stays among the editors, so the four-eyes rule still applies to them. The variant's history gets "Przejęty od <previous author>". A submitted variant cannot be taken over (it first returns to draft: withdrawn by its author or returned by a reviewer). Pending deviation requests stay with the variant.
- Q: Who discards a variant, when, and what remains? → A: Only its author, only in state draft (a submitted one is withdrawn first), after the confirmation "Odrzucić v3 B? Tej operacji nie można cofnąć." The composition and the deviation requests are deleted; the other variants and the version in force do not change. A trace stays in the formula: "v3 C odrzucony – who, when". The letter never comes back (the next is v3 D); "Utworzony z v3 C" in another variant gets "(odrzucony)". When the author is unavailable, another technologist takes the variant over and then discards it.
- Q: Discarding the only variant of a formula without an approved version (v1 A)? → A: The formula disappears from the list; the dialog warns "Receptura KN-09 zniknie z listy, bo nie ma innej wersji. Numeru KN-09 nie będzie można użyć ponownie."; afterwards the formula list opens with a message. The number stays reserved for ever (a trial batch may already exist in the lab; the same logic as letters). With several variants of v1, discarding one keeps the formula.
- Q: Copy a formula – from what, where, what is copied? → A: "Kopiuj recepturę" on the formula page for technologists and senior technologists; it copies the version or variant being viewed – any: in force, superseded, not selected, draft or submitted, also someone else's. The dialog asks for the new number and name (hint "Kopia – <name>"); the product type, phases and lines carry over. The result is a new formula v1 A (draft), author the copier, history "Skopiowana z KN-07 v3 B"; deviation requests and warning acknowledgements do not carry over (a conscious decision belongs to a concrete composition). The new formula opens after saving. An inactive raw material stays in the copy with the existing warning "Skład zawiera surowiec nieaktywny".
- Q: Where does the trace of a discarded variant show? → A: As a row in "Wersje": "v3 C", state "Odrzucony", its author and "odrzucił <who>, <date>"; it cannot be opened or ticked for the comparison (no composition is left). The letter stays taken.
- Q: What does someone see who uses a reserved number? → A: A new formula or a copy with KN-09 is refused with a message at the number field: "Numer KN-09 należał do receptury odrzuconej <date> przez <who>. Podaj inny numer." The discarded formula shows nowhere else.
- Q: Sample data? → A: No change. KN-07 v3 A (Tomasz Wróbel) shows the take-over (for example by Kamil Duda), TN-03 v1 A (Kamil Duda, its only version) the discard of a whole formula; end-to-end captures document the new states; no existing page screenshot changes.
- Q: Is this the shared understanding of US-09? → A: Yes; the product owner: "Tak – to wspólne rozumienie US-09. Zapisy trwałe (BR-12, nowa reguła, słownik) w tym samym PR są OK. Pisz spec, plan i zadania i buduj."

### Review round 1 (product owner and maintainer, 2026-12-04)

- Q: The new buttons change 34 existing screenshots (17 states, light and dark) while the sample data stay unchanged; is that accepted? → A: Yes (product owner, 1a): data unchanged; the existing-screen baselines change only by the new buttons, taken in one CI wave. Clarification 7 meant the sample data.
- Q: Names are never declined (research R4): "Przejęty" with "poprzedni autor: Tomasz Wróbel", "odrzucenie: Tomasz Wróbel, 15 gru 2026", "… odrzuconej 15 gru 2026 (odrzucenie: Kamil Duda)"; are these the wordings? → A: Yes (product owner, 2a): "Those wordings, without name inflection, are correct Polish."
- Q: FR-24 says "delete"; the product keeps a record and a reserved number. Change request? → A: Yes (maintainer via the PO-proxy session, 3a): "Przyjmuję CR-004 i FR-35" – FR-24 is deprecated (→ FR-35) and FR-35 accepted.

### Defaults confirmed with the summary

- "Przejmij wariant" and "Odrzuć wariant" sit in "Zatwierdzanie" next to "Prześlij do zatwierdzenia" and "Wycofaj"; each opens a confirmation dialog.
- After discarding a variant the formula page shows the variant or version it opens with on entry; after discarding a whole formula, the formula list with a message.
- Regulatory, the head of R&D and marketing see none of these actions, nor "Kopiuj recepturę" (they do not edit formulas).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Take over a colleague's draft variant (Priority: P1)

A technologist takes over a draft variant whose author is away; from then on they are its author and can edit, submit or discard it, while the previous author stays among its editors.

**Why this priority**: FR-23; work on a variant must not stop when its author is unavailable, and discarding someone else's variant goes through the take-over.

**Independent Test**: As Kamil Duda open KN-07 v3 A (draft, Tomasz Wróbel): "Przejmij wariant" → confirm; "Zatwierdzanie" and "Wersje" show Kamil Duda as the author, "Skład" can be edited, and "Historia" ends with "Przejęty" (Kamil Duda; "poprzedni autor: Tomasz Wróbel").

**Acceptance Scenarios**:

1. **Given** KN-07 v3 A, a draft by Tomasz Wróbel, **When** Kamil Duda (technologist) opens it, **Then** "Zatwierdzanie" offers "Przejmij wariant" and not "Prześlij do zatwierdzenia" or "Odrzuć wariant".
2. **Given** that page, **When** Kamil chooses "Przejmij wariant", **Then** a dialog asks "Przejąć wariant v3 A?" and explains that he becomes its author and Tomasz Wróbel stays among those who edited it.
3. **When** he confirms, **Then** v3 A has Kamil Duda as author, its editors are Tomasz Wróbel and Kamil Duda, its history ends with the entry "Przejęty" by Kamil Duda, today, with "poprzedni autor: Tomasz Wróbel", its pending deviation requests are unchanged, and Kamil can edit "Skład", submit and discard it.
4. **Given** the taken-over variant is submitted, **Then** Tomasz Wróbel, who stays an editor, cannot approve it or decide its deviations (BR-09).
5. **Given** a submitted variant of someone else (KN-07 v3 B, Kamil Duda), **When** Tomasz Wróbel opens it, **Then** "Przejmij wariant" is not offered.
6. **Given** the author's own draft, an approved, superseded or not-selected version, **Then** "Przejmij wariant" is not offered.
7. **Given** a regulatory, head of R&D or marketing user, **Then** "Przejmij wariant" is not offered.

---

### User Story 2 - Discard a draft variant (Priority: P1)

The author of a draft variant discards it; its composition is deleted, a trace stays in "Wersje", its letter is never used again, and when it was the formula's only version the formula disappears while its number stays reserved.

**Why this priority**: FR-35 (CR-004, replacing FR-24); abandoned variants must not clutter the list or wait for a decision, and the record of what existed stays readable.

**Independent Test**: As Tomasz Wróbel start KN-07 v3 C, then "Odrzuć wariant" → confirm: the page shows v3 A, "Wersje" has a row "v3 C" with "Odrzucony" and "odrzucenie: Tomasz Wróbel, 15 gru 2026"; "Nowy wariant" then creates v3 D. As Kamil Duda discard TN-03 v1 A: the formula list opens without TN-03; a new formula TN-03 is refused with "Numer TN-03 należał do receptury odrzuconej 15 gru 2026 (odrzucenie: Kamil Duda). Podaj inny numer."

**Acceptance Scenarios**:

1. **Given** KN-07 v3 A, a draft by Tomasz Wróbel, **When** Tomasz opens it, **Then** "Zatwierdzanie" offers "Odrzuć wariant".
2. **When** he chooses it, **Then** a dialog asks "Odrzucić v3 A? Tej operacji nie można cofnąć." and says that the composition and the deviation requests are deleted and the other variants and the version in force stay.
3. **When** he confirms, **Then** v3 A has no composition or deviation requests, "Wersje" shows the row "v3 A" with the state "Odrzucony", its author and "odrzucenie: Tomasz Wróbel, <date>", the row cannot be opened or ticked, the page shows the version it opens with on entry, and a message confirms the discard.
4. **Given** a discarded v3 C and a variant created from it, **Then** the history of that variant shows "Utworzony z v3 C (odrzucony)".
5. **Given** v3 C discarded, **When** someone starts a variant of version 3, **Then** it is v3 D (the letter C is never used again).
6. **Given** a submitted variant, **Then** its author is not offered "Odrzuć wariant" (the variant is withdrawn first).
7. **Given** someone else's draft, an approved, superseded or not-selected version, **Then** "Odrzuć wariant" is not offered.
8. **Given** TN-03 with only the draft v1 A (Kamil Duda) and no approved version, **When** Kamil chooses "Odrzuć wariant", **Then** the dialog adds "Receptura TN-03 zniknie z listy, bo nie ma innej wersji. Numeru TN-03 nie będzie można użyć ponownie."; after confirming, the formula list opens without TN-03 with a message, and the address of TN-03 shows "not found".
9. **Given** TN-03 discarded, **When** anyone creates or copies a formula with the number TN-03, **Then** it is refused at the number field with "Numer TN-03 należał do receptury odrzuconej <date> (odrzucenie: <who>). Podaj inny numer."
10. **Given** a formula with v1 A and v1 B and no approved version, **When** the author of v1 B discards it, **Then** the formula stays with v1 A and the row "v1 B – Odrzucony".

---

### User Story 3 - Copy a formula under a new number (Priority: P2)

A technologist copies the version or variant they are viewing into a new formula with a new number and name; the copy is a draft v1 A of their own, with the same product type, phases and lines and a record of its source.

**Why this priority**: FR-22; a new product often starts from an existing formula (SRC-04@v1 §Ustalenia); it is Should, after the take-over and discard that clean up drafts.

**Independent Test**: As Tomasz Wróbel open KN-07 v3 B, "Kopiuj recepturę", number "KN-20", name "Krem nawilżający – próba": KN-20 opens with the draft v1 A (author Tomasz Wróbel) with the phases and lines of KN-07 v3 B, history "Skopiowana z KN-07 v3 B"; the formula list shows KN-20 "v1 A – Szkic".

**Acceptance Scenarios**:

1. **Given** a technologist or senior technologist on any version or variant of a formula (in force, superseded, not selected, draft or submitted, also someone else's), **Then** "Kopiuj recepturę" is offered.
2. **When** they choose it, **Then** a dialog "Kopiuj recepturę" names the source ("Kopia: KN-07 v3 B") and asks for the number and the name, the name prefilled with "Kopia – <name>".
3. **When** they save a free number and a name, **Then** a new formula is created with the draft v1 A, its author and only editor the copier, today's dates, the source's product type, phases and lines in their order, no deviation requests, no acknowledgements, and a history starting with "Skopiowana z KN-07 v3 B"; its page opens and a message confirms the copy.
4. **Given** a number already in use or reserved by a discarded formula, or an invalid number or an empty name, **Then** the dialog stays open with the message at its field (as on "Nowa receptura").
5. **Given** a source line with an inactive raw material, **Then** the copy keeps it and "Skład" shows "Skład zawiera surowiec nieaktywny".
6. **Given** a regulatory, head of R&D or marketing user, **Then** "Kopiuj recepturę" is not offered.
7. **Given** a discarded variant's row, **Then** it cannot be chosen, so it cannot be copied.

---

### Edge Cases

- The person opens a variant that someone else took over or discarded in the meantime: the action is refused with a reason ("Wariant ma już innego autora." / "Wariant nie jest już szkicem.") and the page reloads the formula.
- A discarded variant that is the latest-changed open variant: the page opens with the next variant by the existing rule, never with a discarded one.
- The address names a discarded variant (`?version=v3C`): the page shows the version it opens with on entry, as for an unknown version.
- The comparison address names a discarded variant: "Porównanie" shows that the version does not exist, as for an unknown version.
- A discarded variant does not count on the formula list ("W toku", authors, filters), and does not stop a new variant of the same number.
- Discarding the last open variant of a formula with an approved version: the formula stays with its version in force; the next variant takes the next letter of the same number.
- A copy's source is a not-selected variant: allowed (it is a second path to what E7 defers; the copy is a new formula, not a variant).
- Marketing never sees discarded variants (it sees only approved versions).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST let a technologist or a senior technologist take over a variant in state draft whose author is someone else: the taker becomes the author and is added to the editors, the previous author stays among the editors, and the variant's history records "taken over from <previous author>" with who and when; the variant's composition, product type and deviation requests do not change (FR-23; Clarification 1).
- **FR-002**: The system MUST refuse a take-over of a submitted, approved, superseded, not-selected or discarded version, of one's own variant, and by a user without the right to edit formulas.
- **FR-003**: The system MUST let the author of a variant in state draft discard it: its composition and deviation requests are deleted, it becomes a discarded record with its number, letter, author, who discarded it and when, shown in "Wersje" with the state "Odrzucony" and without composition; the other versions and variants do not change (FR-35; Clarifications 2, 5).
- **FR-004**: The system MUST refuse a discard by anyone but the author, of a version not in state draft, and by a user without the right to edit formulas.
- **FR-005**: A discarded variant's letter MUST never be used again in its version number; a history entry "Utworzony z v3 C" of another variant MUST show "(odrzucony)" when v3 C is discarded (BR-10).
- **FR-006**: When the discarded variant was the formula's only version that was not discarded, and the formula has no approved or superseded version, the system MUST remove the formula from the list and from every screen and keep its number reserved, with who discarded it and when (FR-35; Clarification 3).
- **FR-007**: The system MUST refuse a new formula and a copy whose number is in use or reserved by a discarded formula; the reserved case names the date and the person: "Numer KN-09 należał do receptury odrzuconej <date> (odrzucenie: <who>). Podaj inny numer." (names are never declined, research R4) (BR-12; Clarification 6).
- **FR-008**: The system MUST let a technologist or a senior technologist copy any version or variant they can open (not a discarded one) into a new formula with a new number and name: a draft v1 A with the copier as author and only editor, today's dates, the source's product type, phases and lines in their order, no deviation requests, no acknowledgements, and a history entry "Skopiowana z <formula> <version>" (FR-22; Clarification 4).
- **FR-009**: Discarded variants MUST NOT count as open variants: not on the formula list, not in the choice of the version a page opens with, not as sources of "Nowy wariant", not in the comparison, and not for marketing.
- **FR-010**: "Przejmij wariant", "Odrzuć wariant" and "Kopiuj recepturę" MUST each ask for confirmation in a dialog; a refusal shows in the dialog, which stays open; success closes it with a message (defaults).
- **FR-011**: Regulatory, the head of R&D and marketing MUST see none of these actions (FR-20; FR-31).
- **FR-012**: The sample data MUST NOT change (Clarification 7); existing screenshots change only by the new buttons (review round 1, decision 1).

### Key Entities *(include if feature involves data)*

- **Formula version (variant)**: gains the state "discarded" (no composition, no deviations; with who discarded it and when); its history gains the events "taken over from" and, for the first version of a copy, "copied from <formula> <version>".
- **Reserved formula number**: the number of a discarded formula with who discarded it and when; it blocks the number for every new formula and copy.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: A technologist takes over a colleague's draft variant and edits it in under 30 seconds.
- **SC-002**: After any discard, the discarded variant's letter and a discarded formula's number are never offered or accepted again, and the discard can be read back (who, when) in "Wersje" or at the number field.
- **SC-003**: A technologist copies a formula into a new one in under 1 minute, and the copy's composition equals the source's line for line.
- **SC-004**: Every screen state of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-005**: No English text is visible to the user apart from INCI names, codes and trade names.

## Assumptions

- The prototype runs on sample data in the browser; actions last until the page is reloaded, as in earlier stories.
- The take-over, the discard and the copy follow the right to edit formulas (technologist and senior technologist), like "Nowy wariant".
- A discarded formula is kept only as its reserved number with who and when; it cannot be opened or restored.
- A variant from a not-selected variant (E7, FR-34) and the formula sheet with the marketing view (US-08) are other items.
- No notifications are sent; the previous author learns of a take-over from the variant's page.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #34 | US-09 | the story, its grilling and its grounded input |
| US-09 | docs/roadmap.md, epic E1 (#5) | copy a formula, take over and discard a draft |
| FR-22 | requirements register, accepted | copy a formula into a new one with a record of its source |
| FR-23 | requirements register, accepted | take over a draft |
| FR-24 | requirements register, deprecated (→ FR-35, CR-004) | discard a draft, and the formula when it was its only version |
| FR-35 | requirements register, accepted (CR-004) | discard a draft variant, keeping its record, and the formula with a reserved number |
| CR-004 | docs/requirements/changes.md | FR-24 → FR-35, decided in review round 1 |
| FR-34 | requirements register, accepted, Could (E7) | out of scope: a variant from a not-selected variant |
| FR-06, FR-20, FR-31, FR-32 | requirements register, accepted | creating formulas, rights, the marketing view, variants |
| NFR-01, NFR-02, NFR-03 | requirements register, accepted | Polish interface, audit trail, permanent approved versions |
| BR-09, BR-10, BR-11, BR-12, BR-14, BR-25, BR-26 | docs/domain-model.md | four eyes, variants and letters, permanence, unique and never reused numbers, inactive raw materials, not selected, take-over and discard (BR-12 extended and BR-26 added by this story) |
| #29 | US-06 (specs/029-parallel-variants) | every draft is a variant with a letter |
| SRC-04@v1 | §Ustalenia | copying an existing formula as the start of a new one |
