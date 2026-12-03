# Feature Specification: Live limit check per ingredient, warnings, product type changes and the compliance flag

**Feature Branch**: `feat/17-limit-check`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "US-04 (#17) Live limit check per ingredient with warnings, product type changes and the compliance flag (FR-10, FR-25, FR-27, FR-29; related FR-05, FR-14, FR-15, FR-28, NFR-01, NFR-03), on mocks, with the decisions of the feature grilling of 2026-12-03 recorded under Clarifications."

## Clarifications

### Session 2026-12-03 (feature grilling with the product owner)

- Q: Where is the limit check shown? → A: A table "Limity składników" under the total in "Skład": one row per INCI ingredient of the version with its total % w/w, the limit that applies (legal or internal, for the version's product type) and its state; rows with a problem first. A line whose ingredient exceeds a limit gets a mark.
- Q: Which states and words? → A: "W limicie" (green; equal to the limit is within); "Przekroczony limit wewnętrzny o x %" (amber, "zatwierdzenie tylko z odstępstwem"); "Przekroczony limit prawny o x %" (red, "zatwierdzenie niemożliwe"); "Brak danych" or the text condition (e.g. "wg IFRA") as an amber warning "do potwierdzenia przez zatwierdzającego", a numeric limit of the same ingredient still checked; "Bez ograniczeń" with no warning. The same terms as the ingredient dictionary of US-02: one term per concept in the whole application.
- Q: Does an exceeded limit block anything in the editor? → A: No: in a draft it is information only; the block comes at approval (US-05, FR-14).
- Q: How does the product type change (FR-27)? → A: The product type becomes a property of the version. The author of a draft changes it on the formula page ("Zmień typ produktu", with a confirmation) and the limit check is recomputed at once. Submitted, approved and superseded versions show it read-only; the formula list shows the current version's type. Changing an approved formula's type is a new version (US-06).
- Q: What does the compliance flag show beyond the list (FR-25)? → A: On the formula page, at the approved version, a red message naming the ingredient, its total, the limit applied at approval and the current limit (e.g. "Xanthan Gum 1,800 % – zatwierdzono przy limicie 2,000 %, aktualny limit wewnętrzny 1,500 %"); the version stays unchanged, with the note that a fix is a new version (US-06). Its row in "Limity składników" has the same state.
- Q: When does the flag appear and disappear? → A: Computed on every read, only for the approved current version (not superseded ones): set when an ingredient's total exceeds the current numeric effective limit and that limit is lower than the applied limit, or the applied limit was not a number ("Brak danych", a text condition, "Bez ograniczeń"); it disappears by itself when the limit goes back up. A version approved with a deviation at the same limit gets no flag (BR-16).
- Q: Which sample data do approved versions get? → A: Applied limits are the dictionary's limits, except BL-05 v1, approved while the internal limit of Xanthan Gum was 2,000 % (later lowered to 1,500 %), so BL-05 v1 shows a computed flag. That history is invented for the prototype (not in the source materials) and is marked so in the sample data, like the reconstructed KN-07 v1/v2 compositions.
- Q: Does regulatory see the effect of lowering a limit before saving? → A: Yes: the confirmation asked when a limit is lowered (US-02) lists the approved formulas that will become not compliant with the current limit (e.g. "BL-05 v1 i KN-07 v2"); this completes US-02 decision 2a.

### Session 2026-12-03 (product owner, clarification)

- Q: What does a row show when an ingredient exceeds both its internal and its legal limit (Phenoxyethanol 1,200 % in leave-on: internal 0,800 %, legal 1,000 %)? → A: The legal excess: red "Przekroczony limit prawny o 0,200 %" with "zatwierdzenie niemożliwe", because a deviation cannot help (1a).
- Q: What do approved and superseded versions show in "Limity składników"? → A: The state alone, without the approval hints; "zatwierdzono z odstępstwem" where the version was approved with a deviation (KR-15); an ingredient that carries the compliance flag is red with "niezgodny z aktualnym limitem" (2a).
- Q: Does marketing see the flag message? → A: No: marketing sees only the flag on the formula list; the message with the ingredient and its concentration is shown only to people who see the composition (3a).
- Q: Which formulas does the confirmation of a lower limit name? → A: Every approved current version of the limit's product type that will carry the flag for that ingredient after saving, including those that already carry it (such as BL-05 v1 when Xanthan Gum is lowered further) (4a).

### Session 2026-12-03 (developer defaults, clarify)

- Q: Do submitted versions keep the hints? → A: Yes: a submitted version waits for the approver, so its rows keep "zatwierdzenie niemożliwe", "zatwierdzenie tylko z odstępstwem" and "do potwierdzenia przez zatwierdzającego" as a draft's do (2a concerns approved and superseded versions).
- Q: Which limit does a row name when the legal limit is exceeded although the internal one is lower? → A: The legal one ("1,000 % prawny"), so the excess reads against the limit shown; otherwise the row names the limit that applies.
- Q: Does a warning mark the line too? → A: No: only an exceeded limit marks a line; warnings are shown in the table.
- Q: How does the author pick the new product type? → A: There are two types, so "Zmień typ produktu" proposes the other one; the confirmation names both and says that the limit check will be recomputed.
- Q: How does the flag message name an applied limit that was not a number? → A: With the dictionary's term: "zatwierdzono przy: brak danych", "zatwierdzono przy warunku „wg IFRA”" or "zatwierdzono przy: bez ograniczeń".
- Q: What if the formulas affected by a lower limit cannot be read? → A: The confirmation says so and still lets regulatory lower the limit; the flags then show on the list.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Live limit check of a composition (Priority: P1)

Everyone who sees a formula's composition sees under its total every ingredient of the version with its total over all lines and phases, the limit that applies for the version's product type and whether it is within, exceeded or needs the approver's attention; for the author of a draft the table follows every change of a line, and the lines over a limit are marked.

**Why this priority**: FR-10 is why the department leaves spreadsheets: limits were checked by hand against a separate sheet (SRC-01@v1 §4.3), and KN-07 v3 holds Phenoxyethanol 0.90 % above the internal 0.80 % of the procedure (SRC-02@v1 §5.1). Without the check, approval (US-05) has nothing to block on.

**Independent Test**: Sign in as Tomasz Wróbel, open KN-07 v3, see Phenoxyethanol 0,900 % "Przekroczony limit wewnętrzny o 0,100 %" first and the S-011 line marked; change its share to 0,8 and see "W limicie".

**Acceptance Scenarios**:

1. **Given** Tomasz Wróbel, author of the draft KN-07 v3 (leave-on), **When** he opens KN-07, **Then** "Limity składników" under the total lists each INCI ingredient once with its total with 3 decimals, the limit with its kind and its state, rows with a problem first: Phenoxyethanol 0,900 % at "0,800 % wewnętrzny" with amber "Przekroczony limit wewnętrzny o 0,100 %" and "zatwierdzenie tylko z odstępstwem"; Ethylhexylglycerin "Brak danych", Parfum "wg IFRA" and Citric Acid "q.s. do pH 5,0–5,5", each amber with "do potwierdzenia przez zatwierdzającego"; then "W limicie" and "Bez ograniczeń".
2. **Given** the draft, **When** it is shown, **Then** the S-011 line in phase C carries a mark that its ingredient exceeds the internal limit; lines whose ingredient has only a warning carry none.
3. **Given** the draft, **When** Tomasz changes the S-011 share to 0,8, **Then** the Phenoxyethanol row shows "W limicie" (equal to the limit is within) and the line's mark disappears, at once.
4. **Given** the draft, **When** he changes the S-011 share to 1,2, **Then** the row shows red "Przekroczony limit prawny o 0,200 %" at "1,000 % prawny" with "zatwierdzenie niemożliwe", and the line's mark names the legal limit.
5. **Given** a version where one ingredient comes from two raw materials (BL-05 v1: Glycerin from S-002 3 % and S-003 2 %) or from one raw material in two phases (SZ-02 v1: Citric Acid in A and C), **When** it is shown, **Then** the ingredient has one row with the sum (Glycerin 5,000 %; Citric Acid 0,250 %).
6. **Given** a version with a q.s. water line, **When** it is shown, **Then** Aqua's total is the computed water share and its row shows "Bez ograniczeń" without a warning.
7. **Given** an ingredient with both a numeric limit and a text condition for the product type, **When** its total is above the number, **Then** the row shows the excess and the warning; **When** it is not, **Then** it shows "W limicie" and the warning.
8. **Given** a submitted version (ŻM-04 v2), **When** it is shown, **Then** its rows carry the same hints as a draft's.
9. **Given** a draft whose ingredient exceeds a limit, **When** its author keeps editing, **Then** nothing is refused: the check is information only until approval (US-05).

---

### User Story 2 - Product type of a draft version (Priority: P1)

The author of a draft changes its product type between leave-on and rinse-off; the limit check applies the other type's limits at once. Every other version shows its type read-only.

**Why this priority**: FR-27 and BR-04: the same composition can be within the rinse-off limits and over the leave-on ones (SRC-02@v1 §1, §5.1); today a formula that turns out to be rinse-off is re-checked by hand.

**Independent Test**: As Tomasz Wróbel, change KN-07 v3 to rinse-off and see Phenoxyethanol "W limicie" at "1,000 % prawny" (legal and internal are both 1,000 %; the legal one is named); change it back and see the excess again.

**Acceptance Scenarios**:

1. **Given** the author of a draft, **When** they open the formula, **Then** "Skład" shows the version's product type with "Zmień typ produktu".
2. **Given** the draft KN-07 v3 (leave-on), **When** Tomasz chooses "Zmień typ produktu", **Then** a confirmation names leave-on and rinse-off and says that the limit check will be recomputed; **When** he confirms, **Then** v3 becomes rinse-off, the change is saved at once, and the Phenoxyethanol row shows "W limicie" at "1,000 % prawny" (legal and internal are both 1,000 %; the legal one is named).
3. **Given** the confirmation, **When** he cancels, **Then** nothing changes.
4. **Given** a submitted, approved or superseded version, or a draft of another author, **When** anyone opens it, **Then** its product type is shown read-only without "Zmień typ produktu".
5. **Given** KN-07 with v2 (leave-on) in force and the draft v3 changed to rinse-off, **When** the formula list is shown, **Then** KN-07 shows leave-on, the type of its version in force; **Given** TN-03 with only a draft, **Then** the list shows the draft's type.
6. **Given** a new formula created with "Nowa receptura" as rinse-off, **When** its draft v1 opens, **Then** v1 is rinse-off and the table uses the rinse-off limits.
7. **Given** the formula page, **When** its version history is shown to anyone who sees the formula (marketing included), **Then** each version shows its product type.

---

### User Story 3 - Compliance flag of an approved version (Priority: P1)

When an approved current version exceeds a limit lowered after its approval, it carries the flag "Niezgodna z aktualnym limitem" on the list and, for people who see the composition, a red message on its page naming the ingredient, its total, the applied and the current limit; the version stays unchanged.

**Why this priority**: FR-25 and NFR-03: approved versions never change, yet the department must see which products in production no longer meet the current limits (SRC-02@v1 §5.1). The list shows a stored flag today; this story computes it.

**Independent Test**: Open BL-05 as Ewa Lis and see the red message for Xanthan Gum; raise Xanthan Gum's internal leave-on limit to 2,0 in the dictionary and see the flag gone on the list and the page.

**Acceptance Scenarios**:

1. **Given** BL-05 v1, approved with the applied internal limit of Xanthan Gum 2,000 %, holding 1,800 %, with the current internal limit 1,500 %, **When** anyone who sees the composition opens BL-05 at v1, **Then** a red message reads "Xanthan Gum 1,800 % – zatwierdzono przy limicie 2,000 %, aktualny limit wewnętrzny 1,500 %" with the note that the approved version stays unchanged and a fix is a new version.
2. **Given** that version, **When** "Limity składników" is shown, **Then** the Xanthan Gum row shows red "Przekroczony limit wewnętrzny o 0,300 %" with "niezgodny z aktualnym limitem" and no approval hint.
3. **Given** the formula list, **When** it is shown to any role, marketing included, **Then** BL-05 carries the flag; marketing sees no message and no concentration.
4. **Given** regulatory raises Xanthan Gum's internal leave-on limit to 2,000 % or more, **When** the list or BL-05's page is shown again, **Then** BL-05 carries no flag.
5. **Given** KR-15 v1, approved with an accepted deviation for Phenoxyethanol 0,950 % at the internal limit 0,800 % that still applies, **When** it is shown, **Then** it carries no flag and its Phenoxyethanol row shows "Przekroczony limit wewnętrzny o 0,150 %" with "zatwierdzono z odstępstwem".
6. **Given** an approved version whose applied limit for an ingredient was not a number (missing, a text condition or not restricted), **When** regulatory sets a numeric limit below its total, **Then** the version carries the flag.
7. **Given** a superseded version (KN-07 v1) that exceeds a current limit, **When** it is shown, **Then** it carries no flag and its rows show the state alone; drafts and submitted versions never carry the flag.

---

### User Story 4 - See the affected formulas before lowering a limit (Priority: P2)

When regulatory lowers a numeric limit in the ingredient dictionary, the confirmation names the approved formulas that will carry the compliance flag after saving.

**Why this priority**: It completes US-02 decision 2a: regulatory decides knowing the effect on products in production; the flag itself (story 3) works without it.

**Independent Test**: As Ewa Lis, lower Phenoxyethanol's internal leave-on limit to 0,7 and see the confirmation name "KN-07 v2 i KR-15 v1"; cancel and see nothing changed.

**Acceptance Scenarios**:

1. **Given** regulatory lowers Phenoxyethanol's internal leave-on limit from 0,800 % to 0,700 %, **When** they save, **Then** the confirmation names "KN-07 v2 i KR-15 v1" as the approved formulas that will be not compliant with the current limit.
2. **Given** regulatory lowers Xanthan Gum's internal leave-on limit from 1,500 % to 1,400 %, **When** they save, **Then** the confirmation names "BL-05 v1", which already carries the flag.
3. **Given** a lower limit that no approved current version will exceed, **When** they save, **Then** the confirmation says that no approved formula becomes not compliant.
4. **Given** the confirmation, **When** regulatory confirms, **Then** the limit is saved and the named formulas carry the flag on the list; **When** they cancel, **Then** nothing changes.

---

### Edge Cases

- A version without lines shows "Limity składników" with a short message that there is nothing to check yet.
- A q.s. water line has no computed share when the other lines exceed 100 %; Aqua's total then counts only water lines with typed shares.
- Equal legal and internal numbers name the legal limit (as the dictionary does), so an excess there is "Przekroczony limit prawny".
- A lower internal limit that stays above the legal one does not change the limit that applies (BR-05), so the confirmation names no formula because of it.
- A text condition or "Brak danych" never sets the flag by itself; only a current numeric limit can (BR-16).
- Changing a limit to a text condition, to "Bez ograniczeń" or removing it is not a lowering: no confirmation, and a flag that rested on that number disappears.
- A raw material made inactive still counts in the check.
- A limit changed by regulatory while a draft is open shows at the next load of the composition.
- A failed product type change shows an error and leaves the version as it was.
- Numbers are shown in Polish format with 3 decimals.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST show, under the total of every composition a person may see, a table "Limity składników" with one row per INCI ingredient of the version: its total in % w/w with 3 decimals over all lines and phases (a q.s. line with its computed share), the limit with its kind ("prawny" or "wewnętrzny"), a text condition, "Bez ograniczeń" or "Brak danych", and its state (FR-10 of the register; BR-04).
- **FR-002**: The system MUST compare each total at 3 decimals with the lower of the ingredient's legal and internal number for the version's product type (the legal one on equal numbers) and show "W limicie" when the total is at most that limit; "Przekroczony limit prawny o x %" (red) when the total is above the legal number, x being the total minus the legal number; otherwise "Przekroczony limit wewnętrzny o x %" (amber) (BR-05, BR-06, BR-07).
- **FR-003**: The system MUST show a missing limit or a text condition for the product type as an amber warning, still checking any numeric limit of the same ingredient, and show "Bez ograniczeń" with no warning when the ingredient's limits for the product type are only not restricted (FR-29 of the register; BR-08).
- **FR-004**: The system MUST order the rows: legal limit exceeded, internal limit exceeded, warning, the rest; within each group by decreasing total, then INCI name.
- **FR-005**: For a draft and a submitted version, the system MUST add the approval hints ("zatwierdzenie niemożliwe", "zatwierdzenie tylko z odstępstwem", "do potwierdzenia przez zatwierdzającego"); for approved and superseded versions it MUST show the state alone, "zatwierdzono z odstępstwem" for an internal excess of a version approved with a deviation, and "niezgodny z aktualnym limitem" for a flagged ingredient.
- **FR-006**: The system MUST mark each line whose ingredient exceeds a limit, naming the kind of the limit exceeded.
- **FR-007**: The system MUST recompute the table and the marks at once after every change of a line and of the product type, and MUST NOT refuse any change of a draft because of the check (FR-14 of the register blocks approval, US-05).
- **FR-008**: The system MUST hold the product type on each version: v1 of a new formula takes the type chosen at creation; the author of a draft changes it with "Zmień typ produktu" after a confirmation, saved at once; every other version and person sees it read-only (FR-27 of the register; BR-11).
- **FR-009**: The formula list MUST show the product type of the version in force, otherwise of the open version; the version history MUST show each version's type.
- **FR-010**: The system MUST keep with each approved and superseded version the applied limits recorded at its approval: the effective limit of each of its ingredients (BR-16).
- **FR-011**: The system MUST compute the compliance flag on every read, only for the approved current version: set when, for an ingredient, its total exceeds the current numeric effective limit and that limit is lower than the applied limit or the applied limit was not a number (FR-25 of the register; BR-16).
- **FR-012**: The system MUST show on the formula page, when the flagged approved version is chosen and the person sees the composition, a red message per flagged ingredient naming its total, the applied limit (a number with its kind, or the dictionary's term) and the current limit with its kind, and that the version stays unchanged and a fix is a new version; the list MUST show the flag to every role (FR-05 of the register; NFR-03).
- **FR-013**: The confirmation of a lower numeric limit MUST name every approved current version of the limit's product type that will carry the flag for that ingredient after saving, those already flagged included, or say that none will; when they cannot be read, it MUST say so and still allow saving.
- **FR-014**: The system MUST hold sample applied limits equal to the dictionary's current effective limits, except BL-05 v1 with Xanthan Gum's internal limit at 2,000 % (invented history, marked so in the sample data).
- **FR-015**: Marketing MUST NOT see the composition, the limit table nor the flag message (US-08); every text MUST be Polish with the dictionary's terms and numbers in Polish format (NFR-01 of the register).

### Key Entities *(include if feature involves data)*

- **Formula version**: gains its product type and, once approved, its applied limits; its compliance flag is computed, never stored.
- **Applied limit**: per ingredient of an approved version, the effective limit at approval: a number with its kind, a text condition, not restricted or missing.
- **Ingredient check (computed)**: per ingredient of a version, its total, the limit that applies for the version's product type, the excess and the warning.
- **Compliance issue (computed)**: per ingredient of an approved current version, its total, the applied and the current limit, when BR-16 flags it.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For every sample version, each ingredient's total and state match a hand calculation from its composition and the dictionary (checked ingredient by ingredient in the walkthrough).
- **SC-002**: After each change of a share or of the product type, the table is up to date before the next action; no total above its limit is ever shown as "W limicie".
- **SC-003**: At the start exactly one sample formula (BL-05) carries the flag, on the list and on its page; raising Xanthan Gum's limit back removes it in both places with no other step.
- **SC-004**: No formula carries the flag after saving a lower limit unless the confirmation named it.
- **SC-005**: Every screen of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation; no state is told by colour alone.
- **SC-006**: No English text is visible to the user apart from INCI names, product types, codes and trade names; the limit terms are the dictionary's.

## Assumptions

- Everyone who sees the composition sees the limit table: technologists, senior technologists, the head of R&D and regulatory; marketing does not (US-08).
- Totals and limits are compared at 3 decimals (BR-03); the excess "o x %" is the total minus the limit.
- Sample versions take their formula's current product type.
- Every raw material consists of one ingredient at 100 % (US-02), so an ingredient's total is the sum of the shares of the lines whose raw material has that INCI.
- The prototype runs on sample data in the browser; changes last until the page is reloaded (as in US-01 to US-03).
- Approval, warning acknowledgement and deviations (US-05), new versions and the type change of an approved formula (US-06), batch (US-07) and the marketing view (US-08) are outside this story.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #17 | US-04 | the story and its scope |
| US-04 | docs/roadmap.md, epic E1 (#5) | the limit check after the formula editor |
| FR-10 | requirements register, accepted | the live limit check per ingredient |
| FR-25 | requirements register, accepted | the compliance flag after a limit change |
| FR-27 | requirements register, accepted | the product type of a version |
| FR-29 | requirements register, accepted | the warning for a missing or text limit |
| FR-05 | requirements register, accepted | the compliance flag on the formula list |
| FR-14 | requirements register, accepted | the approval hints (the block is US-05) |
| FR-15 | requirements register, accepted | deviations shown on approved versions |
| FR-28 | requirements register, accepted | the dictionary's limits and their terms |
| NFR-01 | requirements register, accepted | Polish user interface |
| NFR-03 | requirements register, accepted | approved versions stay unchanged |
| BR-04, BR-05, BR-06, BR-07, BR-08, BR-11, BR-16, BR-21 | docs/domain-model.md | the check, the effective limit, the hints, the warnings, the version's type and the flag |
| SRC-01@v1 | §4.3 | the live limit check in the editor |
| SRC-02@v1 | §1, §5.1, §5.2 | product types, the limits and deviations |
| SRC-03@v1 | §Limity | the limit sheet behind the dictionary |
