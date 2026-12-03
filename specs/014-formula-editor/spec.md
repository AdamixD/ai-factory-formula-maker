# Feature Specification: Formula editor – create a formula, phases, lines, live total and water q.s.

**Feature Branch**: `feat/14-formula-editor`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "US-03 (#14) Create a formula and edit its phases and lines with the live total and water q.s. (FR-06, FR-07, FR-08, FR-09; FR-04 second half; NFR-01, NFR-02), on mocks, with the decisions of the feature grilling of 2026-12-03 recorded under Clarifications."

## Clarifications

### Session 2026-12-03 (feature grilling with the product owner)

- Q: Which lines may be q.s.? → A: Only a water (Aqua) line, and at most one line per version; when water is in two phases, the author marks which of them is q.s. and the other keeps a typed share (BR-02).
- Q: How are changes to a composition saved? → A: Each change (adding, changing, removing or moving a line; adding, describing or removing a phase) is saved at once; there is no "Zapisz" button. Discarding a whole draft is FR-24 (US-06).
- Q: Where is the composition edited? → A: In the "Skład" section of the formula's details page. Everyone who may see the formula's work sees the composition read-only; only the author of the draft version sees the actions to change it.
- Q: How is a formula created? → A: With "Nowa receptura" on the formula list (also on the empty list), for technologists and senior technologists. The form asks for the number typed by the technologist in the existing format (letters, a hyphen, digits, such as KN-07), the name and the product type (leave-on or rinse-off); a number that already exists is refused. On creation the system opens the formula with draft version 1, authored by its creator, holding empty phases A "wodna", B "olejowa" and C "chłodzenia (cool-down)".
- Q: How are phases changed? → A: The author changes each phase's description; "Dodaj fazę" adds the first free letter up to E with an empty description to fill in; only an empty phase can be removed and at least one phase remains; letters never shift (after removing B the phases are A and C, and B can be added back); phases are always shown in letter order.
- Q: May the same raw material appear twice in one phase? → A: No: at most once per phase, while it may appear in several phases; adding it again to the same phase is refused with the hint to change the existing line's share (BR-24).
- Q: What happens with an inactive raw material in a composition? → A: It is not offered for new lines. Lines that hold it stay and show "Nieaktywny" in every version, approved ones too; a draft shows a warning above its composition naming those raw materials and advising to replace them; their share may be changed or the line removed; the warning does not block submission, the reviewer decides (FR-04).
- Q: How is the total shown? → A: One "Suma" under the composition with 3 decimals, recomputed at once after each change: green "W tolerancji" within 100.00 % ±0.01 %; amber with "Brakuje x %" or "Nadmiar x %" outside it; a q.s. water line's share is computed and labelled "q.s."; when the other lines exceed 100 % with a q.s. line, a red error "Pozostałe składniki przekraczają 100 % o x %". No sums per phase.
- Q: In what order are lines shown? → A: In the order they were added; the author moves a line up or down within its phase; a line moves to another phase by changing the line (choosing the phase).
- Q: What does a line show? → A: The raw material's code and trade name (such as "S-002 Gliceryna 99,5%"), its INCI, its function and the share in % w/w with 3 decimals. The raw material is picked from the active ones by searching its code, trade name or INCI. No price, mass or cost (batch scaling, US-07).
- Q: What are the rules for a share and the formula's name? → A: A share is greater than 0 and at most 100 %, with up to 3 decimals, typed with a comma or a dot. The formula's name and number do not change in this story; the product type changes with the limit check (FR-27, US-04); renaming a formula would be a new requirement.
- Q: Which sample compositions does the prototype show? → A: KN-07 v3 exactly as Tomasz Wróbel's sheet, with no corrections (water typed at 72.23 %, total 99.98 %, so "Brakuje 0,020 %"); the approved v1 and v2 hold the same composition with water q.s. (total 100 %; see the next session for v2's Phenoxyethanol); the other formulas get fictitious, realistic compositions that agree with what the formula list already says of them.

### Session 2026-12-03 (product owner, confirmation of the summary)

- Q: Is the summary of the ten decisions, the scope left for later stories and the new rule on one raw material per phase the shared understanding? → A: Yes; the product owner: "Potwierdzam podsumowanie US-03 (pkt 1–10 i zakres poza tym krokiem) oraz dopisanie reguły o jednym wystąpieniu surowca w fazie."

### Session 2026-12-03 (product owner, sample data of KN-07)

- Q: KN-07 v2 was approved on 2026-07-10, after the internal limit of Phenoxyethanol (0.8 % leave-on, SRC-02@v1 §5.1, in force from 2026-06-15), without a deviation; may it hold the sheet's 0.90 %? → A: No: v1 (approved 2026-03-18, before the procedure) holds the sheet's composition with water q.s.; v2 the same with Phenoxyethanol 0.800 % (water q.s. 72.350 %); v3, the draft, exactly the sheet with 0.90 %. No deviation is invented; the sample data says that the compositions of v1 and v2 are reconstructed for the prototype (the only source is the sheet of v3).

### Session 2026-12-03 (developer defaults, clarify)

- Q: Does removing a line or an empty phase ask for confirmation? → A: No: both concern only a draft, are saved at once and are easy to redo (the product owner chose saving without a "Zapisz" button).
- Q: How is a number typed in lower case treated? → A: It is stored in capitals with surrounding spaces removed ("kr-16 " becomes "KR-16"), and uniqueness is checked on that form.
- Q: What share does a water line get when q.s. is unmarked? → A: The line's form takes the computed share (empty when the other lines exceed 100 %), which the author may change before saving.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Build a composition with a live total (Priority: P1)

The author of a draft opens its formula, adds raw materials to phases with their shares, corrects and removes lines, orders them as they are added in the lab, and sees after every change whether the total is 100.00 % within the tolerance.

**Why this priority**: The composition is the formula; the department moved from spreadsheets because they did not watch the total (SRC-01@v1 §1). Without lines, no later story (limits, approval, scaling) has anything to work on.

**Independent Test**: Sign in as Tomasz Wróbel, open KN-07, see v3 exactly as the sheet with "Suma 99,980 %" and "Brakuje 0,020 %"; change the water share to 72.25 and see "W tolerancji"; add, move and remove a line.

**Acceptance Scenarios**:

1. **Given** Tomasz Wróbel, author of the draft KN-07 v3, **When** he opens KN-07, **Then** "Skład" shows phases A "wodna", B "olejowa" and C "chłodzenia (cool-down)" with the 14 lines of the sheet in its order, each with code and trade name, INCI, function and share with 3 decimals, and "Suma 99,980 %" in amber with "Brakuje 0,020 %".
2. **Given** the draft, **When** he changes the water line's share to 72,25, **Then** the change is saved at once and the total shows "100,000 %" in green with "W tolerancji".
3. **Given** the draft, **When** he chooses "Dodaj surowiec" in phase C, searches "panth", picks S-017 and enters 0.5, **Then** the line appears at the end of phase C and the total is recomputed at once.
4. **Given** the add form, **When** the share is empty, zero, negative, above 100 or has more than 3 decimals, or no raw material is picked, **Then** saving is refused with a message at the field; **When** the share is typed as "0,5" or "0.5", **Then** both are accepted.
5. **Given** phase A already holds S-002, **When** he adds S-002 to phase A again, **Then** it is refused with the hint to change the existing line's share; **When** he adds S-001 to phase C, **Then** it is accepted (water in two phases).
6. **Given** a line, **When** he changes its phase from B to A, **Then** it moves to the end of phase A; **When** he moves a line up or down, **Then** it changes places with its neighbour within the phase, and the first line cannot move up nor the last one down.
7. **Given** a line, **When** he removes it, **Then** it disappears and the total is recomputed.
8. **Given** a total of 100.008 % or 99.991 %, **When** it is shown, **Then** it is "W tolerancji"; **Given** 100.011 %, **Then** it is amber with "Nadmiar 0,011 %".

---

### User Story 2 - Water q.s. (Priority: P1)

The author marks one water line as q.s., and the system keeps its share at 100 % minus the other lines, so the total closes by itself; it shows an error when the other lines alone exceed 100 %.

**Why this priority**: The procedure allows water as q.s. (SRC-02@v1 §3.3), and KN-07's note "sumę poprawię na końcu, wodą" is exactly the manual step the system takes over.

**Independent Test**: In KN-07 v3, mark the water line in phase A as q.s.; see its share become 72.250 with "q.s." and the total 100,000 %; raise another share and see the water follow.

**Acceptance Scenarios**:

1. **Given** the draft KN-07 v3, **When** Tomasz marks the water line (S-001, Aqua) as q.s., **Then** its share becomes 72,250 labelled "q.s." and the total is "100,000 %" in green.
2. **Given** a q.s. water line, **When** another line's share changes or a line is added or removed, **Then** the water share follows at once and the total stays 100,000 %.
3. **Given** a q.s. water line, **When** the other lines add up to more than 100 %, **Then** the water share shows "–" and the total shows the red error "Pozostałe składniki przekraczają 100 % o x %".
4. **Given** a raw material other than water, **When** the author edits its line, **Then** q.s. is not offered.
5. **Given** water lines in phases A and C, one of them q.s., **When** the author marks the other one as q.s., **Then** it is refused with the hint that only one line may be q.s. and the other must be unmarked first, and the q.s. line keeps its mark.
6. **Given** a q.s. water line, **When** the author unmarks q.s. in the line's form, **Then** the share field takes the computed share (empty when there was none), which the author may change before saving; the share then stays typed.

---

### User Story 3 - Create a formula (Priority: P1)

A technologist or senior technologist creates a formula with its number, name and product type and lands on its draft version 1 with phases A, B and C ready for lines.

**Why this priority**: FR-06; today a new formula is a new spreadsheet copied by hand. The empty formula list must offer a way to start (deferred finding #9 R4-2).

**Independent Test**: Sign in as Kamil Duda, choose "Nowa receptura", enter "KR-16", "Krem pod oczy", leave-on; see the formula page with draft v1 by Kamil Duda and three empty phases; try "KN-07" and see it refused.

**Acceptance Scenarios**:

1. **Given** a technologist or senior technologist on "Receptury", **When** they choose "Nowa receptura", **Then** a form asks for the number, the name and the product type (leave-on or rinse-off).
2. **Given** the form with a new number "KR-16", the name "Krem pod oczy" and leave-on, **When** they create it, **Then** the formula page opens with draft version 1 authored by them, created today, and phases A "wodna", B "olejowa" and C "chłodzenia (cool-down)" without lines, and the formula appears on the list with v1 in progress as "Szkic".
3. **Given** the form, **When** the number already exists (also typed in lower case or with spaces around it, such as " kn-07"), **Then** creation is refused with a message at the number.
4. **Given** the form, **When** the number does not follow the format (letters, a hyphen, digits, such as "KN07" or "KN-"), the name is empty or no product type is chosen, **Then** creation is refused with a message at the field.
5. **Given** a head of R&D, regulatory or marketing user, **When** they open "Receptury", **Then** "Nowa receptura" is not offered, and the form's address shows "no access".
6. **Given** an empty formula list for a technologist, **When** it is shown, **Then** its empty state offers "Nowa receptura".

---

### User Story 4 - Phases A–E (Priority: P2)

The author describes each phase, adds phases D and E for multi-phase emulsions and removes a phase that is not needed.

**Why this priority**: FR-07; most formulas use A, B and C, so this matters less than lines and the total, but gels put the preservative in a cold phase whose description differs (SRC-04@v1 §Luźne).

**Independent Test**: In a draft, change C's description, add a phase (D), add a line to it, try to remove it, remove the line, remove D.

**Acceptance Scenarios**:

1. **Given** the author of a draft, **When** they change phase C's description to "zimna – konserwant", **Then** it is saved at once and shown with the phase.
2. **Given** a draft with phases A, B and C, **When** the author chooses "Dodaj fazę", **Then** phase D is added after C with an empty description and the author is asked to describe it.
3. **Given** a draft with five phases A–E, **When** it is shown, **Then** "Dodaj fazę" is not offered.
4. **Given** a phase with lines, **When** the author tries to remove it, **Then** it is refused with the reason that only an empty phase can be removed.
5. **Given** an empty phase B among A, B and C, **When** the author removes it, **Then** phases A and C remain with their letters; **When** they then choose "Dodaj fazę", **Then** phase B is added back between A and C.
6. **Given** a draft with only one phase, **When** it is shown, **Then** that phase cannot be removed.

---

### User Story 5 - Read-only composition and inactive raw materials (Priority: P2)

Everyone who may see a formula's work sees its composition read-only; an inactive raw material is marked in every version, and the draft that holds one warns its author.

**Why this priority**: FR-04's second half was left for the composition screen (US-02); reviewers and regulatory read compositions before US-05 lets them act on them.

**Independent Test**: Mark S-012 inactive as Anna Kowal; open KN-07 v3 as Tomasz Wróbel and see the warning and the mark; open KN-07 as Ewa Lis and see the composition without actions.

**Acceptance Scenarios**:

1. **Given** a technologist who is not the author, a senior technologist, the head of R&D or regulatory, **When** they open a formula, **Then** they see the composition of each version they choose without actions to change it.
2. **Given** a formula, **When** its page opens, **Then** "Skład" shows the open version if there is one, otherwise the version in force; another version is shown by choosing it in "Wersja" at the top of "Skład", and the choice is kept in the page address.
3. **Given** a submitted, approved or superseded version, **When** its author opens it, **Then** its composition is read-only.
4. **Given** S-012 marked inactive, **When** anyone opens a version that holds it, **Then** its line shows "Nieaktywny".
5. **Given** S-012 inactive and the draft KN-07 v3 that holds it, **When** its author opens it, **Then** a warning above the composition names "S-012 Sensiva SC 50" and advises to replace it; the line's share can still be changed and the line removed; **When** the line is removed, **Then** the warning disappears.
6. **Given** the add form, **When** the author searches for an inactive raw material, **Then** it is not offered.
7. **Given** a marketing user, **When** they open a formula, **Then** the composition is not shown in this story (the marketing view comes with US-08).

---

### Edge Cases

- A draft without lines shows each phase as empty with "Dodaj surowiec", and the total "0,000 %" in amber with "Brakuje 100,000 %".
- A q.s. water line whose other lines sum to exactly 100 % gets 0,000 %; the total is green.
- Removing a q.s. water line leaves the draft without q.s.; the total is recomputed from typed shares.
- Changing a q.s. water line's phase keeps its q.s. mark; it is still the only one.
- Adding or moving a raw material into a phase that already holds it is refused the same way (BR-24).
- A raw material made inactive while the author has the add form open is refused when saving, with the reason.
- Two people never edit the same draft: only the author edits; the prototype keeps the last change.
- Numbers are shown in Polish format: comma decimal separator, shares and totals with 3 decimals.
- A failed load shows one error with a retry under the header; a failed change shows an error and leaves the composition as it was.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST let a technologist or senior technologist create a formula with a number (letters, a hyphen, digits; stored in capitals without surrounding spaces; unique; never changed), a name and a product type (leave-on or rinse-off), creating draft version 1 authored by them with empty phases A "wodna", B "olejowa" and C "chłodzenia (cool-down)", and offer this action on the formula list, including its empty state (FR-06 of the register; BR-12).
- **FR-002**: The system MUST show a formula's composition in its "Skład" section: phases in letter order with their descriptions and, in each phase, its lines in their order with the raw material's code and trade name, INCI, function and share in % w/w with 3 decimals, and the total under them; the open version by default, any other visible version on choice.
- **FR-003**: The system MUST let only the author of a draft version change its composition; every change is saved at once; other people and other version states see it read-only (FR-07, FR-08 of the register).
- **FR-004**: The system MUST let the author change each phase's description, add the first free letter up to E, and remove an empty phase while at least one remains, keeping letters unchanged and phases in letter order (FR-07 of the register; BR-13).
- **FR-005**: The system MUST let the author add a line of an active raw material, found by part of its code, trade name or INCI, to a phase with a share greater than 0 and at most 100 % with up to 3 decimals (comma or dot), change its raw material, phase and share, move it up or down within its phase and remove it; a new or moved line goes to the end of its phase (FR-08 of the register; BR-03).
- **FR-006**: The system MUST refuse a second line of the same raw material in one phase, with the hint to change the existing line, and allow the same raw material in different phases (BR-24).
- **FR-007**: The system MUST recompute and show the total after every change with 3 decimals: "W tolerancji" when it is within 100.00 % ±0.01 %, otherwise "Brakuje x %" or "Nadmiar x %" (FR-09 of the register; BR-01).
- **FR-008**: The system MUST let the author mark one water (Aqua) line of the version as q.s. and set its share to 100 % minus the other lines at every change, labelled "q.s."; refuse q.s. for other raw materials and for a second line; and, when the other lines exceed 100 %, show an error with the excess instead of a share (FR-09 of the register; BR-02).
- **FR-009**: The system MUST exclude inactive raw materials from new lines, mark a line of an inactive raw material "Nieaktywny" in every version, and show on a draft that holds one a warning naming them, without blocking any action (FR-04 of the register; BR-14).
- **FR-010**: The system MUST update the version's last change date with every change of its composition and record who created a formula and its version and when (NFR-02 of the register).
- **FR-011**: The system MUST not show the composition to marketing in this story, and MUST show "no access" for the formula creation form to roles other than technologist and senior technologist (FR-20 of the register).
- **FR-012**: The system MUST hold sample compositions for every sample formula version: KN-07 v3 exactly as SRC-06@v1 rows 3–16 (total 99.98 %), KN-07 v1 the same with water q.s., KN-07 v2 the same with Phenoxyethanol 0.800 % and water q.s., and the others fictitious and consistent with the formula list's states.
- **FR-013**: The system MUST show every text in Polish, keeping INCI names, codes and trade names as recorded, numbers in Polish format (NFR-01 of the register), and show loading, empty and error states inside the page with a retry for errors.

### Key Entities *(include if feature involves data)*

- **Formula**: number (unique, never changed), name, product type, its versions.
- **Formula version**: version number, state, author, created and last changed dates; its phases.
- **Phase**: letter A–E (one of each per version), description; its lines in order.
- **Formula line**: raw material, share in % w/w with 3 decimals or q.s. (water only, one per version); position within its phase; a raw material at most once per phase.
- **Raw material (read here)**: code, trade name, INCI, function, active or inactive.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The KN-07 v3 composition shown by the prototype matches SRC-06@v1 rows 3–16 line by line (phase, raw material, INCI, share) and its total 99.98 %.
- **SC-002**: A technologist creates a formula and enters a 14-line composition with a q.s. water line in under 15 minutes in the walkthrough, without leaving the formula page.
- **SC-003**: After every change of a share, the total and the q.s. water share are up to date before the next action; no total outside 100.00 % ±0.01 % is ever shown as "W tolerancji".
- **SC-004**: For each of the five roles, the formula page and the formula list show exactly the actions of the Clarifications (checked person by person in the walkthrough).
- **SC-005**: Every screen of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-006**: No English text is visible to the user on any screen of the story, apart from INCI names, product types, codes and trade names.

## Assumptions

- The prototype runs on sample data in the browser; changes last until the page is reloaded, which brings the sample data back (as in US-01 and US-02).
- The product type is shown and chosen as "leave-on" and "rinse-off", as on the formula list.
- A new formula's phase descriptions are the procedure's names in Polish (SRC-02@v1 §3.1); "chłodzenia (cool-down)" keeps the department's word.
- Removing a line and removing an empty phase need no confirmation: both are saved at once, are easy to redo and concern only a draft.
- A senior technologist who is the author of a draft edits it like a technologist; nobody edits another person's draft (taking over is FR-23, US-06).
- The q.s. mark is part of the line; an approved version keeps the computed share it had.
- Sample shares of the other formulas are invented, realistic and fit the notes on the formula list (KR-15 with Phenoxyethanol 0.950 %, BL-05 with Glycerin from S-002 and S-003, SR-11 with Niacinamide 4.950 %, SZ-02 with citric acid in phases A and C); every approved version totals 100 % within the tolerance.
- The limit check, the product type change and the compliance flag (US-04), submission (US-05), copying, taking over and discarding (US-06), batch masses and cost (US-07) and the marketing view (US-08) are outside this story.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #14 | US-03 | the story and its scope |
| US-03 | docs/roadmap.md, epic E1 (#5) | the formula editor after the catalogue |
| #9 | R4-2 | the create action on the empty formula list |
| FR-06 | requirements register, accepted | creating a formula with draft version 1 and phases A–C |
| FR-07 | requirements register, accepted | phases A–E edited by the author |
| FR-08 | requirements register, accepted | lines of active raw materials with 3-decimal shares |
| FR-09 | requirements register, accepted | the live total and water q.s. |
| FR-04 | requirements register, accepted | the inactive mark and the draft warning |
| FR-12 | requirements register, accepted | the tolerance 100.00 % ±0.01 % shown with the total |
| FR-20 | requirements register, accepted | who creates and who edits |
| NFR-01 | requirements register, accepted | Polish user interface |
| NFR-02 | requirements register, accepted | who created a formula and when |
| SRC-02@v1 | §3.1, §3.2, §3.3, §4.1 | phases, the same raw material in several phases, q.s., the total rule |
| SRC-04@v1 | §Ustalenia, §Luźne | 3 decimals; the cold phase of gels |
| SRC-06@v1 | rows 3–17 | the KN-07 v3 sample composition and its total 99.98 % |
| SRC-01@v1 | §1, §4.2 | why the total must be watched; phases and the live sum |
