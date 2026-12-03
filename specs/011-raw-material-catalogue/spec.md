# Feature Specification: Raw material catalogue and ingredient dictionary with limits

**Feature Branch**: `feat/11-raw-material-catalogue`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "US-02 (#11) Raw material catalogue and ingredient dictionary with limits (FR-02, FR-03, FR-04, FR-28; NFR-01, NFR-02), on mocks, with the decisions of the feature grilling of 2026-12-03 recorded under Clarifications."

## Clarifications

### Session 2026-12-03 (feature grilling with the product owner)

- Q: Which internal limit of Niacinamide is loaded, the procedure's 5.0 % or the sheet's 10 %? → A: 5.0 % for leave-on and rinse-off from the procedure (SRC-02@v1 §5.1), as the starting value; regulatory has not confirmed it, so FR-03 keeps "to be confirmed by regulatory".
- Q: Is "Glycerine" of S-003 the same ingredient as "Glycerin" of S-002? → A: Yes: both raw materials point to the one ingredient Glycerin, and its limit applies to the sum from both (FR-03 keeps "to be confirmed by regulatory").
- Q: What if one limit of an ingredient is a number and the other a text condition? → A: The number is checked as usual and the text condition also needs the approver's acknowledgement (applied by US-04 and US-05; this story stores both and shows both).
- Q: How are ingredients without a limit kept? → A: Two different states: "bez ograniczeń" (not restricted: there is no maximum) and "brak danych" (missing: nobody assessed it). Only a missing limit or a text condition raises the approver's warning (CR-001: FR-28 replaces FR-01, FR-29 replaces FR-11). Initial load: Aqua, Caprylic/Capric Triglyceride, Cetearyl Alcohol, Glyceryl Stearate and Butyrospermum Parkii Butter are not restricted; Ethylhexylglycerin is missing.
- Q: Is Parfum's "wg IFRA" (the supplier's IFRA certificate) a legal or an internal limit? → A: Legal: no deviation is possible.
- Q: What does the raw material list show? → A: Columns Kod, Nazwa handlowa, INCI, Funkcja, Dostawca, Cena PLN/kg, Data ceny, Stan (Aktywny or Nieaktywny); search by code, name and INCI; filters Stan (default "Aktywne") and Dostawca; sorted by code; a row opens the raw material's details.
- Q: How does a new raw material get its code? → A: The system assigns the next free number S-NNN when it is saved; the code never changes.
- Q: What if the INCI of a new raw material is not in the dictionary? → A: The raw material's ingredient is picked only from the dictionary; regulatory adds a missing name first.
- Q: May the INCI of a raw material be changed after it is used in a formula? → A: No: the composition is locked once the raw material is used in any formula line; a changed composition is a new raw material and the old one is made inactive. Trade name, function, supplier and price stay editable.
- Q: How is the price date set? → A: Automatically, to the day the price changed; only the current price is kept (the price history lives in the ERP).
- Q: What do the raw material details show? → A: The data, the composition (INCI at 100 %), "Ostatnia zmiana: kto i kiedy" and "Używany w recepturach" (formula number, name and versions). A senior technologist has "Edytuj", "Oznacz jako nieaktywny" or "Aktywuj", and "Usuń", which works only for a raw material used nowhere and otherwise explains why not. The inactive mark and the warning inside a formula's composition come with the composition screen of US-03.
- Q: What does the ingredient dictionary list show? → A: Columns INCI, Leave-on, Rinse-off, Data weryfikacji (the oldest of the ingredient's limits) and Surowce (how many raw materials consist of it). Each product type column shows the effective limit (the lower of legal and internal) marked "prawny" or "wewn.", or "bez ograniczeń", or "brak danych"; a text condition shows its text (for example "wg IFRA"); a number plus a text condition shows the number with a mark that a condition needs acknowledgement. Search by name; a row opens the details with all four limits.
- Q: How does regulatory edit a limit? → A: A form with the kind (a number in % w/w with up to 3 decimals, a text condition, not restricted, or missing), the value or the text, the source (such as "CosIng – zał. V" or "PR-RD-04 pkt 5.1") and the verification date (today by default, may be earlier, never in the future); plus "Potwierdź aktualność", which renews the verification date without changing the limit.
- Q: When may an ingredient be renamed or deleted? → A: Only while no raw material consists of it.
- Q: What happens when regulatory lowers a limit? → A: In this story, a plain confirmation before saving; the formulas it affects and the compliance flag come with US-04.
- Q: Is the change history shown? → A: Only "Ostatnia zmiana: kto i kiedy" on a raw material, an ingredient and each limit; every change is recorded (NFR-02), and a history screen comes later, outside the prototype.

### Session 2026-12-03 (product owner, confirmation of the summary)

- Q: Who decided that the five ingredients are not restricted? → A: The product owner, not regulatory: their source is "decyzja PO 2026-12-03" and they have no verification date, so they wait for regulatory's confirmation while raising no warning in formulas.
- Q: Which filter does the dictionary list offer? → A: "Do weryfikacji": ingredients with a missing limit or with a limit that has no verification date (it replaces "Tylko brak danych").

- Q: Is the wording of FR-28 and FR-29 (CR-001) accepted? → A: Yes; the product owner: "akceptuję CR-001 oraz treść FR-28 i FR-29 (FR-01 i FR-11 do archiwum, specyfikacja i plan wskazują nowe numery)".

### Session 2026-12-03 (review round 2, product owner)

- Q: The eight columns of "Surowce" do not fit a 1280 px screen; may the function read under the trade name instead of in its own column? → A: Yes; the product owner: "funkcja pod nazwą handlową – akceptuję (kolumna „Nazwa handlowa / funkcja”), lista ma się mieścić bez przewijania w bok". This replaces the separate "Funkcja" column of the first session.

### Session 2026-12-03 (developer defaults, plan)

- Q: How does the "Stan" filter default to active raw materials? → A: The list block's filters start empty, so an empty "Stan" filter lists the active raw materials only and the page says so; choosing "Nieaktywny" lists the inactive ones and choosing both lists all. A default value for a filter is requested from ai-factory-core.
- Q: How is "Do weryfikacji" offered? → A: As the value "Do weryfikacji" of the list's filter "Weryfikacja", next to "Zweryfikowane" (the list block's filters choose among values of a column).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Browse the raw material catalogue (Priority: P1)

A technologist, senior technologist, head of R&D or regulatory opens "Surowce" and finds a raw material by its code, trade name or INCI, sees its supplier, price and the date of the price, and opens its details to see its composition and the formulas that use it.

**Why this priority**: Every formula is built from the catalogue (US-03); the department must trust the catalogue holds the raw materials and prices of the sheet before anything else.

**Independent Test**: Sign in as Tomasz Wróbel, open "Surowce" and check that the 16 raw materials of the sheet are listed with their data; open S-011 and see Phenoxyethanol at 100 % and the formulas that use it.

**Acceptance Scenarios**:

1. **Given** a signed-in technologist, **When** they open "Surowce", **Then** the active raw materials are listed by code with Kod, Nazwa handlowa / funkcja (the function under the trade name), INCI, Dostawca, Cena PLN/kg, Data ceny and Stan.
2. **Given** the list, **When** the user types "glycerin", **Then** S-002, S-003 (Glycerin) and S-012 (Ethylhexylglycerin) are listed (by name or INCI), and typing "S-01" lists the codes that contain it.
3. **Given** the list, **When** the user picks the supplier "Nordchem GmbH", **Then** only its raw materials are listed; **When** they pick "Nieaktywny" in the Stan filter, **Then** the inactive raw materials are listed, marked "Nieaktywny" (both values list all).
4. **Given** the list, **When** the user opens S-003, **Then** the details show its data, the composition "Glycerin 100 %", "Ostatnia zmiana" with who and when, and "Używany w recepturach" with BL-05 and its versions.
5. **Given** a technologist, head of R&D or regulatory, **When** they open a raw material, **Then** they see no edit, inactivate or delete action.
6. **Given** a marketing user, **When** they open the address of "Surowce", **Then** the "no access" page is shown.

---

### User Story 2 - Maintain raw materials as a senior technologist (Priority: P1)

A senior technologist adds a raw material with its trade name, function, supplier, price and ingredient picked from the dictionary; the system gives it the next code. They correct its data and price, make it inactive when it is withdrawn, reactivate it, and delete it only when no formula uses it.

**Why this priority**: FR-02 and FR-04 make the senior technologist the owner of the catalogue; without it, prices and withdrawals stay in the spreadsheet.

**Independent Test**: Sign in as Anna Kowal, add a raw material, check its code is the next free one, change its price and see the price date become today, delete it; then try to delete S-011 and see why it cannot be deleted.

**Acceptance Scenarios**:

1. **Given** a senior technologist on "Surowce", **When** they choose "Dodaj surowiec", fill in the trade name, function, supplier, price and pick an ingredient from the dictionary, and save, **Then** the raw material gets the next free code, is active, has today as its price date and its composition is that ingredient at 100 %.
2. **Given** the form, **When** a required field is empty, the price is not a positive number with at most 2 decimals, or no ingredient is picked, **Then** saving is refused with a message at the field.
3. **Given** a raw material, **When** the senior technologist changes its price and saves, **Then** the price date becomes today and "Ostatnia zmiana" shows them and now; **When** they change only the supplier, **Then** the price date stays.
4. **Given** a raw material used in a formula (S-011), **When** the senior technologist edits it, **Then** the ingredient cannot be changed, with the reason that the raw material is used in formulas.
5. **Given** a raw material used in a formula, **When** the senior technologist chooses "Usuń", **Then** deletion is refused with the reason and the advice to mark it inactive.
6. **Given** a raw material used in N formulas, **When** the senior technologist chooses "Oznacz jako nieaktywny" and confirms a dialog that names N, **Then** its state becomes "Nieaktywny" and it disappears from the default list; **When** they choose "Aktywuj", **Then** it is active again.
7. **Given** a raw material used nowhere, **When** the senior technologist chooses "Usuń" and confirms, **Then** it disappears from the catalogue, and its code is never given again.

---

### User Story 3 - Browse the ingredient dictionary and its limits (Priority: P1)

A person of R&D or regulatory opens "Słownik INCI", sees for each ingredient the limit that applies to leave-on and to rinse-off products, with whether it is legal or internal, and finds the ingredients that still wait for regulatory's assessment.

**Why this priority**: The limit check of US-04 reads these limits; the department must see that the dictionary holds the limits of the sheet and the procedure, and which ones are still open.

**Independent Test**: Sign in as Tomasz Wróbel, open "Słownik INCI" and check Phenoxyethanol (leave-on 0.800 % wewn., rinse-off 1.000 %), Niacinamide (5.000 % wewn.), Parfum ("wg IFRA" prawny) and Ethylhexylglycerin ("brak danych"); filter "Do weryfikacji".

**Acceptance Scenarios**:

1. **Given** a signed-in technologist, **When** they open "Słownik INCI", **Then** every ingredient is listed by name with Leave-on, Rinse-off, Data weryfikacji and Surowce.
2. **Given** Phenoxyethanol (legal 1.000/1.000, internal 0.800/1.000), **When** the list loads, **Then** leave-on shows "0,800 %" marked "wewn." and rinse-off "1,000 %" (legal and internal equal).
3. **Given** Parfum (legal text "wg IFRA"), Citric Acid (internal texts) and Ethylhexylglycerin (no limit), **When** the list loads, **Then** Parfum shows "wg IFRA" marked "prawny", Citric Acid shows its texts, and Ethylhexylglycerin shows "brak danych" in both columns.
4. **Given** Aqua (not restricted by the product owner's decision, no verification date), **When** the list loads, **Then** it shows "bez ograniczeń" and its verification date "–".
5. **Given** the list, **When** the user picks the filter "Do weryfikacji", **Then** only ingredients with a missing limit or a limit without a verification date are listed (Ethylhexylglycerin and the five not restricted by the product owner, among others).
6. **Given** the list, **When** the user opens Salicylic Acid, **Then** the details show its four limits (legal and internal for leave-on and rinse-off), each with its kind, value or text, source, verification date and "Ostatnia zmiana", the effective limit per product type, and the raw materials that consist of it (S-013).

---

### User Story 4 - Keep ingredients and limits as regulatory (Priority: P2)

Regulatory adds an ingredient, records or changes each of its four limits with its source and verification date, confirms that a limit is still current, and renames or deletes an ingredient that no raw material uses.

**Why this priority**: FR-28 makes regulatory the owner of the limits; the prototype must show that only regulatory changes them and how.

**Independent Test**: Sign in as Ewa Lis, set Ethylhexylglycerin's internal leave-on limit to a number, confirm Aqua's limit as current, add an ingredient and delete it.

**Acceptance Scenarios**:

1. **Given** regulatory on an ingredient's details, **When** they edit its internal leave-on limit, choose "liczba", enter 0.300, a source and a verification date, and save, **Then** the limit shows "0,300 %" with that source and date, and "Ostatnia zmiana" shows them and now.
2. **Given** the limit form, **When** the number is not between 0 and 100 or has more than 3 decimals, the text of a condition is empty, the source is empty, or the verification date is in the future, **Then** saving is refused with a message at the field.
3. **Given** a numeric limit, **When** regulatory saves a lower number, **Then** a confirmation asks before saving, and the limit changes only on yes.
4. **Given** Aqua's limit without a verification date, **When** regulatory chooses "Potwierdź aktualność", **Then** the verification date becomes today, the kind and source stay, and Aqua leaves the filter "Do weryfikacji" once all its limits have a date.
5. **Given** regulatory on "Słownik INCI", **When** they add an ingredient with a name not yet in the dictionary, **Then** it is listed with "brak danych" in both columns; **When** the name already exists (ignoring case and spaces), **Then** saving is refused.
6. **Given** an ingredient no raw material consists of, **When** regulatory renames or deletes it, **Then** the change is made; **Given** an ingredient a raw material consists of, **Then** rename and delete are refused with the reason.
7. **Given** a technologist, senior technologist or head of R&D, **When** they open an ingredient, **Then** they see no edit, confirm, rename or delete action.

---

### Edge Cases

- A raw material whose only ingredient was deleted cannot exist: an ingredient used by a raw material cannot be deleted.
- An inactive raw material keeps its code, data and its "Używany w recepturach" list; it can be edited (price, supplier) and reactivated.
- The next code after deletions continues from the highest code ever given (a deleted S-018 is not reused).
- Two people edit the same record: the prototype keeps the last save (no concurrent editing in the mocks).
- An ingredient whose legal and internal limits are both numbers and equal shows the number marked "prawny".
- An ingredient with one product type not restricted and the other missing shows each column by its own state.
- Search with no match shows an empty state with a way to clear the search; a failed load shows an error with a retry inside the page.
- Prices are shown in Polish format (comma decimal separator, two decimals), limits with three decimals.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST list raw materials for technologist, senior technologist, head of R&D and regulatory with Kod, Nazwa handlowa / funkcja (the function under the trade name, so the list fits the screen), INCI, Dostawca, Cena PLN/kg, Data ceny and Stan, sorted by code, searchable by part of the code, the trade name or the INCI ignoring case, filterable by Stan (without a choice only active raw materials are listed; "Aktywny", "Nieaktywny" or both) and by Dostawca; search and filters are kept in the page address (FR-02 of the register).
- **FR-002**: The system MUST show a raw material's details: code, trade name, function, supplier, price in PLN/kg with its date, state, composition (ingredient and share 100 %), "Ostatnia zmiana" (who and when) and "Używany w recepturach" (formula number, name, version numbers).
- **FR-003**: The system MUST let only a senior technologist add a raw material with trade name, function, supplier, price in PLN/kg (positive, up to 2 decimals) and one ingredient picked from the dictionary at 100 %; on save it assigns the next free code S-NNN, sets the state active and the price date to today (FR-02 of the register; BR-15).
- **FR-004**: The system MUST let only a senior technologist edit a raw material's trade name, function, supplier and price; a price change sets the price date to today; the ingredient can change only while no formula line uses the raw material (BR-22).
- **FR-005**: The system MUST let only a senior technologist mark a raw material inactive after a confirmation naming how many formulas use it, and reactivate it; IF the raw material is used in any formula line THEN the system MUST refuse to delete it and say why; otherwise it deletes it after a confirmation; codes are never reused (FR-04 of the register; BR-14).
- **FR-006**: The system MUST list ingredients for technologist, senior technologist, head of R&D and regulatory with INCI, Leave-on, Rinse-off, Data weryfikacji (the oldest date of its limits, "–" when one has none) and Surowce (the number of raw materials that consist of it), sorted by name, searchable by part of the name, with the filter "Do weryfikacji" (a missing limit or a limit without a verification date).
- **FR-007**: The system MUST show, per product type, the effective limit: the lower of the legal and internal numbers, marked "prawny" or "wewn." (equal numbers are "prawny"); a text condition by its text and kind; a number together with a text condition as the number with a mark that a condition needs acknowledgement; "bez ograniczeń" when the only limits are not restricted; "brak danych" when there is neither a legal nor an internal limit (FR-28 of the register; BR-05).
- **FR-008**: The system MUST show an ingredient's details: its name, the four limits (legal and internal × leave-on and rinse-off) each with kind, value or text, source, verification date and "Ostatnia zmiana", the effective limit per product type and the raw materials that consist of it.
- **FR-009**: The system MUST let only regulatory set each limit as a number in % w/w (0 < value ≤ 100, up to 3 decimals), a text condition, not restricted, or missing (removing it), with a required source (except for missing) and a verification date not in the future, today by default; saving a number lower than the current one asks for confirmation first (FR-28 of the register; BR-18, BR-21).
- **FR-010**: The system MUST let only regulatory confirm a limit as current, which sets its verification date to today and records who and when without changing the limit.
- **FR-011**: The system MUST let only regulatory add an ingredient with a unique name (ignoring case and surrounding spaces), starting with all limits missing, and rename or delete an ingredient only while no raw material consists of it (BR-23).
- **FR-012**: The system MUST record, for every change of a raw material, an ingredient or a limit, who changed it and when, and show the last one as "Ostatnia zmiana" (NFR-02 of the register).
- **FR-013**: The system MUST start with the 16 raw materials of SRC-03@v1 §Surowce (S-003 pointing to Glycerin), the limits of SRC-03@v1 §Limity and the internal limits of SRC-02@v1 §5.1 (the procedure's value where they differ, so Niacinamide 5.000 %), Parfum's "wg IFRA" as a legal limit, the five ingredients not restricted by the product owner's decision without a verification date, and Ethylhexylglycerin missing (FR-03 of the register).
- **FR-014**: The system MUST show "no access" for these screens to marketing, and no change actions to roles that may only view (FR-20 of the register).
- **FR-015**: The system MUST show every text in Polish, keeping INCI names, codes and supplier names as recorded, numbers in Polish format (NFR-01 of the register), and show loading, empty and error states inside the page with a retry for errors.

### Key Entities *(include if feature involves data)*

- **Raw material**: code S-NNN (assigned, never reused), trade name, function, supplier, price in PLN/kg, price date, state (active or inactive), composition (one ingredient at 100 %), last change (who, when); used in formula lines.
- **Ingredient**: INCI name (unique), its limits, last change (who, when); raw materials consist of it.
- **Limit**: ingredient, kind of limit (legal or internal), product type (leave-on or rinse-off), form (number in % w/w with 3 decimals, text condition, or not restricted), source, verification date (may be empty), last change (who, when); at most one per ingredient, kind and product type; none means missing.
- **Formula line (read here)**: which raw material a formula version uses, so the catalogue can tell where a raw material is used.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Every raw material and limit of the source sheet and the procedure appears in the prototype with the values of the Clarifications (checked row by row against SRC-03@v1 and SRC-02@v1 §5.1).
- **SC-002**: A person finds any raw material by part of its code, name or INCI with one typed entry, and every ingredient waiting for regulatory with one filter.
- **SC-003**: A senior technologist adds a raw material in under one minute, and every refused action (delete a used raw material, change its ingredient) tells them why.
- **SC-004**: For each of the five roles, the screens show exactly the actions of the Clarifications (checked person by person in the walkthrough).
- **SC-005**: Every screen of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-006**: No English text is visible to the user on any screen of the story, apart from INCI names, product types, codes and supplier names.

## Assumptions

- The prototype runs on sample data in the browser; changes last until the page is reloaded, which brings the sample data back (as for the formulas of US-01).
- Function and supplier are free text (the catalogue has no field with suggestions yet; requested from ai-factory-core).
- The sample data adds one fictitious raw material that no formula uses and one ingredient that no raw material uses, so deletion can be shown; their names are invented.
- Procedure limits carry the source "PR-RD-04 pkt 5.1" and the date the procedure took effect (2026-06-15); sheet limits carry the sheet's source and date.
- Legal and internal limits that both sources give (Salicylic Acid) are loaded as two limits.
- Formula lines are added to the sample data now (consistent with US-01's formulas and KN-07 as in SRC-06@v1) so "Używany w recepturach" and the delete rule work; US-03 shows them.
- The inactive mark and warnings inside a composition (FR-04), the limit check and the compliance flag after a limit change come with US-03 and US-04.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #11 | US-02 | the story and its scope |
| US-02 | docs/roadmap.md, epic E1 (#5) | the catalogue before the formula editor |
| FR-02 | requirements register, accepted | raw material data, price and composition |
| FR-03 | requirements register, accepted | initial load of raw materials and limits |
| FR-04 | requirements register, accepted | inactive raw materials instead of deletion |
| FR-28 | requirements register, accepted (CR-001) | limits as number, text or not restricted, with source and date |
| FR-29 | requirements register, accepted (CR-001) | which limits raise a warning, for what the dictionary shows |
| FR-20 | requirements register, accepted | who views and who changes |
| NFR-01 | requirements register, accepted | Polish user interface |
| NFR-02 | requirements register, accepted | who changed what and when |
| SRC-03@v1 | §Surowce, §Limity | raw materials S-001…S-016 and the limit sheet |
| SRC-02@v1 | §5.1 | internal limits of the procedure |
| SRC-04@v1 | §Ustalenia, §Do zrobienia | Ethylhexylglycerin limit missing; Ewa Lis as regulatory |
| SRC-06@v1 | rows 3–16 | KN-07 v3 lines for "Używany w recepturach" |
