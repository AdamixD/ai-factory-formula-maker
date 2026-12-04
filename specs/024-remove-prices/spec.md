# Feature Specification: Remove the batch cost and the raw material prices

**Feature Branch**: `feat/24-remove-prices`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "T-01 (#24) Remove the batch cost from "Partia" and the raw material price and price date from the catalogue, its forms and the prototype's sample data (FR-30, CR-002; FR-18 withdrawn), done before the P2 acceptance; the decisions of the product owner are recorded under Clarifications."

## Clarifications

### Session 2026-12-04 (feature grilling with the product owner)

- Q: What does "Partia" show once the cost is gone? → A: The columns raw material, % w/w and mass; the footer "Suma mas"; under the table only "Wielkość partii" and "Różnica"; the section's description "Masy wybranej wersji dla wielkości partii; nic nie jest zapisywane." Nothing takes the cost's place – no note about the ERP.
- Q: What changes in the raw material catalogue? → A: The list loses the columns "Cena PLN/kg" and "Data ceny"; the raw material page loses "Cena" and "Data ceny"; the form loses the price field, its section "Cena i skład" becomes "Skład", and the edit form's description about the price date goes without a replacement.
- Q: How does the error of a q.s. water line without a share read in "Partia"? → A: "Woda q.s. nie ma masy, więc masy nie dają pełnej partii."
- Q: Are the prices only hidden or removed from the sample data? → A: Removed from the data entirely, so none can return in the P3 data model.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - "Partia" without a cost (Priority: P1)

Everyone who sees a formula's composition scales it to a batch and sees the masses only: no price, no cost, no cost of 1 kg and no price date.

**Why this priority**: CR-002 withdrew FR-18: costing is done in the ERP and the product keeps no raw material prices (SRC-01@v2 §4.6). A cost shown from outdated catalogue prices would be read as valid at the P2 acceptance.

**Independent Test**: Open KN-07 v3 as Tomasz Wróbel; "Partia" at 5 kg shows the columns "Surowiec", "% w/w" and "Masa", "Suma mas 4999,0 g" and "Różnica −1,0 g", and no "zł" anywhere in the section.

**Acceptance Scenarios**:

1. **Given** KN-07 v3, **When** Tomasz opens the formula, **Then** "Partia" shows each line's raw material, % w/w and mass (S-005 HyaluronLow "0,200" and "10,0 g"), the footer "Suma mas 4999,0 g", under the table "Wielkość partii" and "Różnica" only, and no price, cost, cost of 1 kg or price date.
2. **Given** a q.s. water line whose other lines exceed 100 %, **When** "Partia" is shown, **Then** the water's mass is "–" and the error says "Woda q.s. nie ma masy, więc masy nie dają pełnej partii."
3. **Given** the masses of US-07 (rounding, units, the address, the notes, marketing), **When** "Partia" is used, **Then** they behave as before.

---

### User Story 2 - A raw material catalogue without prices (Priority: P1)

A senior technologist keeps raw materials with their code, trade name, function, supplier and composition, and no price; everyone who sees the catalogue sees no price or price date.

**Why this priority**: FR-30 replaces FR-02: the product keeps no price (CR-002).

**Independent Test**: As Anna Kowal open "Surowce": the columns are "Kod", "Nazwa handlowa / funkcja", "INCI", "Dostawca" and "Stan"; add a raw material without any price field; edit S-011's supplier and see the page with no "Cena" or "Data ceny".

**Acceptance Scenarios**:

1. **Given** the raw material list, **When** anyone who sees it opens it, **Then** it has no "Cena PLN/kg" or "Data ceny" column.
2. **Given** a raw material's page, **When** it is opened, **Then** "Dane surowca" shows code, trade name, function, supplier, state and the last change, without "Cena" or "Data ceny".
3. **Given** the add or edit form, **When** a senior technologist opens it, **Then** it has no price field; its second section is "Skład"; the edit form has no description about a price date; saving keeps the person and time of the change.
4. **Given** the mock API, **When** a raw material is created or updated with a price in the request, **Then** the price is not kept and no response carries a price or a price date.

### Edge Cases

- The sample data keep no price: the 17 raw materials of the initial load (SRC-03@v1 §Surowce) are loaded without the sheet's prices.
- The UI catalogue showcase (`CatalogueShowcase.tsx`, core-managed reference content) keeps its sample "Cost per kilogram" popover: it is not product data.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: "Partia" MUST show no price, line cost, batch cost, cost of 1 kg or price date (CR-002, FR-18 withdrawn); masses, rounding and notes stay as US-07 (FR-17).
- **FR-002**: The raw material list, page and form MUST show and accept no price or price date (FR-30).
- **FR-003**: The raw material, its summary, the composition line's raw material and the mock API MUST carry no price or price date; a price sent to the mock API is not kept (FR-30).
- **FR-004**: The prototype's sample data MUST hold no price (CR-002).

### Key Entities

- **Raw material**: code, trade name, function, supplier, state, composition, last change – no price and no price date (FR-30).
- **Batch**: size, unit, the masses of its lines, total, difference and whether every line has a mass – no cost.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: No screen of the prototype shows "zł", "Cena", "Koszt" or "Data ceny" for a raw material or a batch.
- **SC-002**: No domain schema, mock handler or sample data file of `web/src` holds a price or a price date.

## Assumptions

- Specs `011-raw-material-catalogue` and `018-batch-scaling` stay as history; this spec records the removal.
- The register, glossary and domain model already record CR-002 (PR #26). The roadmap is refreshed with `af-roadmap` on this branch, the next work branch after US-05: US-05 `done` (PR #28 merged), US-06 `ready` with its issue #29, T-01 `in-progress`.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #24 | T-01 | the task and its scope |
| T-01 | docs/roadmap.md, epic E1 (#5) | done before the P2 acceptance |
| US-05, US-06 | docs/roadmap.md, #20, #29 | the roadmap refresh on this branch |
| CR-002 | docs/requirements/changes.md | batch cost and prices withdrawn |
| FR-30 | requirements register, accepted | the catalogue without prices (replaces FR-02) |
| FR-18 | requirements register, deprecated | the batch cost that leaves |
| FR-17 | requirements register, accepted | the masses that stay |
| SRC-01@v2 | §4.1, §4.6 | costing is done in the ERP |
