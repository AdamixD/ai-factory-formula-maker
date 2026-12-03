# Feature Specification: Walking skeleton – sign-in, role-based navigation and the formula list on mocks

**Feature Branch**: `feat/6-walking-skeleton`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "US-01 (#6) Walking skeleton: layout, navigation, role switch and formula list on mocks (FR-05, FR-20, NFR-01), with the decisions of the feature grilling of 2026-12-03 recorded under Clarifications."

## Clarifications

### Session 2026-12-03 (feature grilling with the product owner)

- Q: How does the prototype switch roles? → A: A start screen like the company's single sign-on: a "Zaloguj się" button, then a person picked from a list, no password. After sign-in the person's name and role are shown top right with "Wyloguj", which returns to the start screen. The signed-in person comes from the mocked "who am I" resource. For demos, the account menu also offers a quick switch to another person.
- Q: Which people does the prototype offer? → A: From the source materials: Tomasz Wróbel (technologist), Anna Kowal (senior technologist), dr Piotr Nowicki (head of R&D), Ewa Lis (regulatory). Invented: Kamil Duda (technologist), Magdalena Sowa (senior technologist), Julia Bąk (marketing). Each person has one role.
- Q: What does the side menu show while only the formula list exists? → A: The full menu by role, with viewing separate from editing. Formulas: every role. Raw materials and the ingredient dictionary (with limits): viewed by technologist, senior technologist, head of R&D and regulatory; raw materials edited only by a senior technologist, the dictionary and limits only by regulatory. Marketing sees only Formulas. A screen not built yet shows "Ekran w przygotowaniu".
- Q: What does the list show when a formula has an approved v3 and an open v4? → A: Two columns: "Wersja obowiązująca" (the latest approved version, or "–") and "W toku" (the open version's number and state: Szkic or Przesłana). Marketing does not see "W toku". The flag "niezgodna z aktualnym limitem" (FR-25) is shown next to the current approved version.
- Q: Which further columns, search and filters? → A: Add "Autor" (the author of the open version, otherwise of the current approved one) and "Ostatnia zmiana" (a date). Search by number and name; filters by state, product type and "tylko niezgodne"; sorted by number by default. Marketing sees neither the author nor the state filter.
- Q: What happens when a formula is clicked? → A: A page named "Szczegóły receptury" (never "karta": the formula sheet is the printed card of FR-19 and SRC-02@v1 §8.1) with a header (number, name, product type) and the list of versions with state, author and dates; the composition area shows "Ekran w przygotowaniu" until US-03. Marketing sees only approved versions in the history.
- Q: Which sample formulas? → A: KN-07 Krem nawilżający 50 ml and seven fictitious formulas that together cover every state. KN-07: v1 superseded, v2 approved, v3 a draft by Tomasz Wróbel holding exactly the values of the spreadsheet (SRC-06@v1), total 99.98 %, Phenoxyethanol 0.90 %. The data also holds a formula with Sensiva SC 50 (Ethylhexylglycerin, no limit) and with Parfum ("wg IFRA"), one with the same raw material in two phases, one with Glycerin from two raw materials (S-002 and S-003), one with Niacinamide close to its 5.0 % limit, and an approved version with an accepted deviation from an internal limit (the head of R&D's consent with a justification).
- Q: Which words does the interface use? → A: The department's language. Roles: Technolog, Senior technolog, Kierownik R&D, Regulatory, Marketing. States: Szkic, Przesłana, Zatwierdzona, Zastąpiona. Product type: leave-on, rinse-off.
- Q: What does a marketing user see on the list? → A: Only formulas with an approved version: number, name, product type, the current approved version with its approval date, and the compliance flag.

### Session 2026-12-03 (/speckit-clarify)

- Q: Does a marketing user see superseded versions in the details of a formula? → A: Yes: the version in force and every superseded version (each was approved once); never a draft or a submitted version.
- Q: (developer default, plan) How are the filters "stan" and "tylko niezgodne" shown? → A: As one filter per column, as the list block offers: "W toku" (Szkic, Przesłana, Brak), "Wersja obowiązująca" (Zgodna, Niezgodna z aktualnym limitem, Brak) and "Typ produktu"; "tylko niezgodne" is the choice "Niezgodna z aktualnym limitem". Marketing gets no "W toku" filter.
- Q: (developer default) What is "Ostatnia zmiana"? → A: The date of the last change of the version in progress; without one, the approval date of the version in force.

### Session 2026-12-03 (review round 2, product owner)

- Q: The company shell keeps the signed-in person in the sidebar footer; the person top right is a second copy. Where is the person shown? → A: Only in the sidebar footer (the company standard), with the quick switch and "Wyloguj"; this replaces "top right" of the first session. A request for an account place in the header goes to ai-factory-core.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Sign in as a person and see the formulas of my role (Priority: P1)

A person of the R&D department opens formula-maker, signs in by picking themselves from the list and lands on the formula list. They see every formula with its number, name, product type, the version in force, the version in progress, its author, the date of the last change and whether the version in force still complies with the current limits.

**Why this priority**: The formula list is the entry point of every later story and the first thing the product owner can judge; it proves the layout, the language and the role model at once.

**Independent Test**: Sign in as Tomasz Wróbel and check that the list shows the eight sample formulas with the columns above; KN-07 shows "v2 Zatwierdzona" in force and "v3 Szkic" in progress.

**Acceptance Scenarios**:

1. **Given** the start screen, **When** the user clicks "Zaloguj się" and picks Tomasz Wróbel, **Then** the formula list opens and the side panel shows "Tomasz Wróbel" with the role "Technolog".
2. **Given** a signed-in technologist, **When** the list loads, **Then** each formula shows its number, name, product type (leave-on or rinse-off), "Wersja obowiązująca", "W toku", "Autor" and "Ostatnia zmiana", sorted by number.
3. **Given** a formula whose only version is a draft (TN-03), **When** the list loads, **Then** "Wersja obowiązująca" shows "–" and "W toku" shows "v1 Szkic".
4. **Given** an approved current version flagged as not compliant (BL-05), **When** the list loads, **Then** the flag "niezgodna z aktualnym limitem" is shown next to its version in force.
5. **Given** a signed-in marketing user (Julia Bąk), **When** the list loads, **Then** only formulas with an approved version are listed, with number, name, product type, the version in force with its approval date and the compliance flag, and without "W toku" or "Autor".

---

### User Story 2 - Navigate by role, switch person and sign out (Priority: P1)

The side menu shows only the screens the signed-in person may open. Screens of later stories open a page that says the screen is being prepared. For a demonstration, the person can be switched from the account menu without signing out; "Wyloguj" returns to the start screen.

**Why this priority**: The role model (FR-20) decides what every later screen shows; the product owner must see it from the first prototype.

**Independent Test**: Sign in as Ewa Lis and check the menu (Receptury, Surowce, Słownik INCI); switch to Julia Bąk and check the menu shows only Receptury; sign out and land on the start screen.

**Acceptance Scenarios**:

1. **Given** a signed-in technologist, senior technologist, head of R&D or regulatory user, **When** the menu is shown, **Then** it holds "Receptury", "Surowce" and "Słownik INCI".
2. **Given** a signed-in marketing user, **When** the menu is shown, **Then** it holds only "Receptury".
3. **Given** any signed-in user who may view raw materials, **When** they open "Surowce" or "Słownik INCI", **Then** the page shows "Ekran w przygotowaniu".
4. **Given** a signed-in user on a page, **When** they switch to another person in the account menu, **Then** the side panel shows the new person and role, and the page stays open if the new person may see it, otherwise the formula list opens.
5. **Given** a signed-in user, **When** they choose "Wyloguj", **Then** the start screen is shown and no page of the application opens until someone signs in.
6. **Given** a marketing user, **When** they open the address of the raw materials screen directly, **Then** a "no access" page is shown with a way back to the formula list.

---

### User Story 3 - Find a formula by search and filters (Priority: P2)

A technologist looks for their own drafts, for the versions waiting for approval or for the formulas that no longer comply with a limit, by typing part of a number or name and by filtering.

**Why this priority**: With a few dozen formulas the list is usable only with search and filters; it is not needed to judge the layout.

**Independent Test**: Type "KN" and see only KN-07; filter "W toku" by "Przesłana" and see ŻM-04; filter "Wersja obowiązująca" by "Niezgodna z aktualnym limitem" and see BL-05.

**Acceptance Scenarios**:

1. **Given** the formula list, **When** the user types part of a number or a name, **Then** only formulas whose number or name contains it (ignoring case) are listed.
2. **Given** the formula list, **When** the user filters "W toku" by "Szkic", "Przesłana" or "Brak", **Then** only formulas whose version in progress is in that state (or that have none) are listed.
3. **Given** the formula list, **When** the user filters by product type, **Then** only formulas of that type are listed.
4. **Given** the formula list, **When** the user filters "Wersja obowiązująca" by "Niezgodna z aktualnym limitem", "Zgodna" or "Brak", **Then** only formulas whose version in force carries the compliance flag, does not carry it, or does not exist are listed.
5. **Given** search and filters that match nothing, **When** the list updates, **Then** an empty state says no formula matches and offers to clear the filters.
6. **Given** a search or filter, **When** the user reloads the page or shares its address, **Then** the same search and filters are applied.

---

### User Story 4 - Open the details of a formula and its version history (Priority: P3)

From the list, the user opens a formula and sees its header and every version with its state, author and dates; the composition comes with US-03.

**Why this priority**: It shows how the list leads into a formula; the composition itself belongs to later stories.

**Independent Test**: Open KN-07 and see v3 Szkic, v2 Zatwierdzona and v1 Zastąpiona with their authors and dates.

**Acceptance Scenarios**:

1. **Given** the formula list, **When** the user opens KN-07, **Then** the page "Szczegóły receptury" shows KN-07, "Krem nawilżający 50 ml", leave-on, and the versions v3 Szkic, v2 Zatwierdzona, v1 Zastąpiona, newest first, each with its author, its creation date and, for approved versions, the approver and the approval date.
2. **Given** an approved version with an accepted deviation (KR-15 v1), **When** its details are shown, **Then** the version history marks that it was approved with a deviation.
3. **Given** the details page, **When** it is shown, **Then** the composition area shows "Ekran w przygotowaniu".
4. **Given** a marketing user, **When** they open a formula, **Then** the history lists only versions that were approved (the version in force and superseded ones), never a draft or a submitted version.
5. **Given** an address of a formula that does not exist, or that a marketing user may not see, **When** it is opened, **Then** a "not found" page is shown with a way back to the list.

### Edge Cases

- The formula data cannot be loaded: the list or the details page shows an error with "Spróbuj ponownie"; the menu and the account stay usable.
- The formula data is loading: the list and the details page show a loading state.
- No formula exists at all (empty data): the list shows an empty state; for a technologist it says formulas will appear once created.
- A person opens any address before signing in: the start screen is shown, and after sign-in the requested page opens when the person may see it.
- A marketing user and a formula whose versions are all drafts or submitted (TN-03): the formula is absent from the list and its address shows "not found".
- A superseded version is never shown as the version in force or in progress; it appears only in the history.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST show a start screen with "Zaloguj się" and, after it, the list of the seven sample people with their roles; picking a person signs them in without a password.
- **FR-002**: The system MUST show the signed-in person's name and role in the side panel, with an account menu that offers "Wyloguj" and a quick switch to any other sample person.
- **FR-003**: The system MUST show in the side menu only the screens the signed-in role may view: "Receptury" for every role; "Surowce" and "Słownik INCI" for technologist, senior technologist, head of R&D and regulatory.
- **FR-004**: The system MUST show "Ekran w przygotowaniu" on screens planned for later stories ("Surowce", "Słownik INCI", the composition of a formula).
- **FR-005**: The system MUST refuse a screen the role may not view with a "no access" page that leads back to the formula list.
- **FR-006**: The system MUST list, for technologist, senior technologist, head of R&D and regulatory, every formula with its number, name, product type, version in force (number, "Zatwierdzona", or "–"), version in progress (number and "Szkic" or "Przesłana", or "–"), author and date of the last change (of the version in progress, otherwise the approval date of the version in force), sorted by number (covers FR-05 of the register).
- **FR-007**: The system MUST show the flag "niezgodna z aktualnym limitem" next to a version in force that carries the compliance flag (FR-25 of the register; in this story the flag is given by the sample data).
- **FR-008**: The system MUST list, for marketing, only formulas with an approved version, with number, name, product type, the version in force with its approval date and the compliance flag, and without the version in progress or the author (FR-21 of the register).
- **FR-009**: The system MUST let the user search the list by part of the number or the name, ignoring case, and filter it by the state of the version in progress ("W toku": Szkic, Przesłana, Brak), by the version in force ("Wersja obowiązująca": Zgodna, Niezgodna z aktualnym limitem, Brak) and by product type; marketing gets no "W toku" filter. Search and filters are kept in the page address.
- **FR-010**: The system MUST open "Szczegóły receptury" from a list row, with the number, name and product type and the versions newest first, each with state, author, creation date and, when approved, approver, approval date and whether a deviation was accepted; marketing sees only versions that were approved (approved or superseded).
- **FR-011**: The system MUST show every text in Polish, keeping INCI names, formula numbers and raw material codes as recorded (NFR-01 of the register), with roles named Technolog, Senior technolog, Kierownik R&D, Regulatory, Marketing, states named Szkic, Przesłana, Zatwierdzona, Zastąpiona and product types leave-on and rinse-off.
- **FR-012**: The system MUST hold sample data of eight formulas: KN-07 as in SRC-06@v1 (v1 superseded, v2 approved, v3 draft by Tomasz Wróbel) and seven fictitious formulas covering a draft-only formula, a submitted version, an approved version with no work in progress, an approved version with the compliance flag, an approved version with an accepted deviation, rinse-off products, and authors in several roles.
- **FR-013**: The system MUST show a loading state while data loads and an error state with a retry when it fails, on the list and on the details page.

### Key Entities *(include if feature involves data)*

- **User**: a sample person with a name, initials and one role (technologist, senior technologist, head of R&D, regulatory, marketing); the signed-in user is read from a "who am I" resource.
- **Formula**: number (unique, such as KN-07), name, product type; has versions.
- **Formula version**: version number, state (draft, submitted, approved, superseded), author, creation date, last change date; when approved: approver, approval date, whether a deviation was accepted, and the compliance flag.
- **Formula summary**: what the list shows for one formula: the version in force and the version in progress with their authors and dates.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: The product owner can sign in as any of the seven sample people and reach the formula list in at most 3 clicks.
- **SC-002**: For each of the five roles, the menu and the list show exactly what the Clarifications decide (checked person by person in the walkthrough).
- **SC-003**: Every one of the eight sample formulas appears on the list of an R&D role with the expected version in force and in progress; a marketing user sees exactly the seven formulas with an approved version and not TN-03.
- **SC-004**: Finding a formula by part of its number takes one typed entry, and every filter combination of User Story 3 gives the expected formulas.
- **SC-005**: Every screen of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-006**: No English text is visible to the user on any screen of the story, apart from INCI names, product types and codes.

## Assumptions

- The prototype runs on sample data only; nothing is saved, and reloading the browser keeps the signed-in person for the session only.
- Real sign-in and the source of users and roles are decided at P3 (roadmap E3); the "who am I" resource of the mocks is a stand-in.
- Each sample person has exactly one role; a person with several roles is a P3 question.
- In this story the compliance flag and the deviation mark come from the sample data; US-04 and US-05 compute them.
- The compositions of the sample formulas are added with US-03; this story holds list-level data consistent with them.
- The reference pages of the starting template (tasks, activity, settings) are removed; the catalogue showcase stays reachable outside the menu.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #6 | US-01 | the story and its scope |
| US-01 | docs/roadmap.md, epic E1 (#5) | the walking skeleton of prototype v1 |
| FR-05 | requirements register, accepted | the formula list and its columns |
| FR-20 | requirements register, accepted | roles and what each may do |
| FR-21 | requirements register, accepted | marketing sees only approved versions |
| FR-25 | requirements register, accepted | the compliance flag on the list |
| NFR-01 | requirements register, accepted | Polish user interface |
| SRC-01@v1 | §2, §3, §6 | the list, the roles and the marketing viewer |
| SRC-02@v1 | owner and §8.1 | dr Piotr Nowicki as head of R&D; "karta receptury" reserved for the printed sheet |
| SRC-03@v1 | §Surowce, §Limity | raw materials S-002, S-003, Sensiva SC 50, Parfum for the sample data |
| SRC-04@v1 | attendees | the names Tomasz Wróbel, Anna Kowal, Ewa Lis and their roles |
| SRC-06@v1 | rows 1–17 | KN-07 v3 as drafted by Tomasz Wróbel |
