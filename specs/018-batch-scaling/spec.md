# Feature Specification: Batch scaling and batch cost

**Feature Branch**: `feat/18-batch-scaling`

**Created**: 2026-12-03

**Status**: Draft

**Input**: User description: "US-07 (#18) Batch scaling and batch cost (FR-17, FR-18; related FR-19, FR-20, FR-21, NFR-01; BR-03, BR-17), on mocks, with the decisions of the feature grilling of 2026-12-03 recorded under Clarifications."

## Clarifications

### Session 2026-12-03 (feature grilling with the product owner)

- Q: Where and for whom is scaling shown? → A: A section "Partia" on the formula page under "Skład", for the chosen version – drafts included – and for everyone who sees the composition (technologists, senior technologist, head of R&D, regulatory); marketing does not (US-08).
- Q: How is the batch size entered? → A: One field with the unit g or kg, 5 kg by default (pilot batch), quick choices "5 kg" and "250 kg"; recomputed as it is typed; kept in the page address, never saved; from 1 g to 1 000 kg, kg with up to 3 decimals.
- Q: What if the composition does not total 100 % or a q.s. water line has no share? → A: Masses are always computed from the shares; under the table the total of masses and its difference from the batch size; when the composition total is outside the tolerance, an amber note "Skład nie sumuje się do 100 % – masy nie dają pełnej partii"; a q.s. water line without a share shows "–" and the red error as in the total. Nothing is blocked.
- Q: Does batch cost (FR-18) stay in US-07, although catalogue prices may be outdated (prices live in the ERP, SRC-04@v1)? → A: Yes: each line's cost (mass after rounding × price PLN/kg, 2 decimals, zł), the batch cost and the cost of 1 kg; under the table "Ceny z katalogu, najstarsza z dnia 02.09.2026". ERP integration is outside the prototype.
- Q: In which units are masses shown? → A: Up to 10 kg in grams with 0.1 g ("3611,5 g"); above 10 kg in kilograms with 3 decimals ("180,575 kg", 1 g precision), per SRC-02@v1 §7.1. The table follows the phases and line order of "Skład", with the columns raw material, % w/w, mass, price PLN/kg and cost.
- Q: Which prices does an approved version from months ago use? → A: Always the current catalogue prices, for every version: the batch cost is an estimate for today; no price history is kept.
- Q: Are old prices warned about? → A: No: only the oldest price date is shown (FR-18); ERP and price freshness are management's decision.

### Session 2026-12-03 (product owner, defaults and confirmation)

- Q: Which defaults apply to rounding and cost? → A: Rounding half up; a line's cost is its rounded mass × its price with 2 decimals; the batch cost is the sum of the line costs; the cost of 1 kg is the batch cost divided by the batch size; an inactive raw material counts like any other; the printable formula sheet is US-08 (FR-19).
- Q: Is the summary of decisions 1–7, the defaults and the scope the shared understanding? → A: Yes; the product owner: "Tak – potwierdzam podsumowanie US-07 (pkt 1–7, domyślne i zakres)."

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Masses for a batch (Priority: P1)

Everyone who sees a formula's composition enters a batch size and sees the mass of every line, rounded as the procedure says, with the total of masses and its difference from the batch size.

**Why this priority**: FR-17; today the technologist multiplies the spreadsheet by hand before a pilot batch (SRC-01@v1 §4.5), and three pilot batches in 2026 went out with a total other than 100 % (SRC-01@v1 §1).

**Independent Test**: Open KN-07 v3 as Tomasz Wróbel; "Partia" shows 5 kg with water "3611,5 g", the total of masses "4999,0 g" and the difference "−1,0 g" with the amber note; choose "250 kg" and see water "180,575 kg".

**Acceptance Scenarios**:

1. **Given** KN-07 v3 (total 99,980 %), **When** Tomasz opens the formula, **Then** "Partia" under "Skład" shows the batch size 5 kg and, in the phases and line order of the composition, each line's raw material, % w/w and mass in grams with 0,1 g: S-001 "3611,5 g", S-002 "250,0 g", S-016 "2,5 g"; under the table "Suma mas 4999,0 g", "Różnica −1,0 g" and the amber note "Skład nie sumuje się do 100 % – masy nie dają pełnej partii".
2. **Given** that section, **When** he chooses "250 kg", **Then** the masses are in kilograms with 3 decimals: S-001 "180,575 kg", and the page address keeps the size.
3. **Given** the field, **When** he types 1,5 with the unit kg, or 1500 with the unit g, **Then** the masses are computed for 1 500 g at once; **When** he types 0, a negative number, more than 1 000 kg, letters or more than 3 decimals in kg, **Then** the field shows the problem and the table keeps the last valid size.
4. **Given** a version with a q.s. water line within 100 % (KN-07 v2), **When** "Partia" is shown, **Then** the water's mass is computed from its computed share and the total of masses equals the batch size within rounding.
5. **Given** a q.s. water line whose other lines exceed 100 %, **When** "Partia" is shown, **Then** the water's mass is "–" and the red error of the total is shown; the other masses are still computed.
6. **Given** a batch of exactly 10 kg, **When** it is shown, **Then** masses are in grams with 0,1 g; **Given** 10,001 kg, **Then** in kilograms with 3 decimals.
7. **Given** a draft, **When** its author changes a line in "Skład", **Then** "Partia" is recomputed at once with the batch size kept.
8. **Given** a marketing user, **When** they open a formula, **Then** "Partia" is not shown.

---

### User Story 2 - Batch cost (Priority: P2)

With the masses, the section shows each line's price and cost, the batch cost and the cost of 1 kg from the catalogue prices, with the oldest price date used.

**Why this priority**: FR-18 (Should); the department estimates the cost of a pilot batch before ordering raw materials (SRC-01@v1 §4.6); prices come from the catalogue until the ERP question is settled.

**Independent Test**: In KN-07 v3 at 5 kg see S-005 HyaluronLow "2150,00 zł/kg" and "21,50 zł", the batch cost "76,39 zł", "15,28 zł/kg" and "Ceny z katalogu, najstarsza z dnia 02.09.2026".

**Acceptance Scenarios**:

1. **Given** KN-07 v3 at 5 kg, **When** "Partia" is shown, **Then** each line shows its price in PLN/kg and its cost = rounded mass × price with 2 decimals (S-005: 10,0 g × 2150,00 zł/kg = 21,50 zł; S-008: 125,0 g × 21,00 zł/kg = 2,63 zł); the batch cost is the sum of the line costs, 76,39 zł, and the cost of 1 kg 15,28 zł.
2. **Given** the prices, **When** they are shown, **Then** under the table "Ceny z katalogu, najstarsza z dnia 02.09.2026" names the oldest price date of the lines' raw materials, with no warning about its age.
3. **Given** a senior technologist changes a raw material's price in the catalogue, **When** a formula that uses it is opened again, **Then** its lines and batch cost use the new price and date, for every version.
4. **Given** a q.s. water line without a share, **When** the cost is shown, **Then** its cost is "–" and the batch cost is shown without it, marked as incomplete.

---

### Edge Cases

- A version without lines shows "Partia" with a short message that there is nothing to scale yet.
- An inactive raw material's line is scaled and costed like any other.
- The same raw material in two phases has two lines, each with its mass and cost.
- A size typed with a comma or a dot is accepted ("1,5" and "1.5").
- An address with an invalid batch size falls back to 5 kg.
- Rounding is half up at 0,1 g (up to 10 kg) or 1 g (above); costs at 0,01 zł; the difference is the total of masses minus the batch size, with its sign.
- Numbers are shown in Polish format: a decimal comma, and a space between thousands from 10 000 on ("3611,5 g", "12 345,0 g").

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST show, on the formula page under "Skład", a section "Partia" for the chosen version to everyone who sees the composition and not to marketing (FR-20, FR-21 of the register).
- **FR-002**: The system MUST let the person enter a batch size as a number with the unit g or kg (comma or dot, up to 3 decimals in kg, whole tenths of a gram in g), from 1 g to 1 000 kg, offer "5 kg" and "250 kg", start at 5 kg, keep the size in the page address and save nothing (FR-17 of the register).
- **FR-003**: The system MUST compute each line's mass as its share × the batch size, a q.s. line with its computed share, rounded half up to 0,1 g for batches up to 10 kg and to 1 g above, and show it in grams with 1 decimal up to 10 kg and in kilograms with 3 decimals above (BR-17; SRC-02@v1 §7.1).
- **FR-004**: The system MUST show the lines in the phases and order of the composition with raw material, % w/w, mass, price PLN/kg and cost, and under them the total of masses, its difference from the batch size, the batch cost, the cost of 1 kg and the oldest price date used (FR-17, FR-18 of the register).
- **FR-005**: The system MUST show, without blocking anything, an amber note when the composition total is outside 100,00 % ±0,01 %, and "–" with the red error of the total for a q.s. line without a share.
- **FR-006**: The system MUST compute each line's cost as its rounded mass in kg × the raw material's current catalogue price, rounded half up to 0,01 zł, the batch cost as the sum of line costs and the cost of 1 kg as the batch cost / the batch size, for every version (FR-18 of the register).
- **FR-007**: The system MUST recompute the section at once after every change of the batch size and of the composition.
- **FR-008**: The system MUST show every text in Polish with numbers in Polish format (NFR-01 of the register).

### Key Entities *(include if feature involves data)*

- **Batch (computed)**: the batch size in grams and, per line, its mass and cost; never stored (domain model: computed on request).
- **Raw material (read here)**: its price in PLN/kg and the price date, from the catalogue as it is now.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: For KN-07 v3 at 5 kg and 250 kg, every mass and cost matches a hand calculation from SRC-06@v1 and the catalogue prices.
- **SC-002**: A technologist gets the masses of a 5 kg pilot batch without typing anything, and of any other size within one action.
- **SC-003**: No mass is shown with more precision than the procedure allows (0,1 g up to 10 kg, 1 g above).
- **SC-004**: Every screen of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-005**: No English text is visible to the user apart from INCI names, codes and trade names.

## Assumptions

- The prototype runs on sample data in the browser; prices are the catalogue's sample prices dated 02.09.2026.
- The batch size field is per page view; another person opening the same link sees the same size.
- Approval, versions and the formula sheet are other stories (US-05, US-06, US-08).

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #18 | US-07 | the story and its scope |
| US-07 | docs/roadmap.md, epic E1 (#5) | batch scaling after the formula editor |
| FR-17 | requirements register, accepted | batch masses, rounding, total and difference |
| FR-18 | requirements register, accepted | batch cost from catalogue prices with the oldest date |
| FR-19 | requirements register, accepted | the formula sheet left to US-08 |
| FR-20 | requirements register, accepted | who sees the section |
| FR-21 | requirements register, accepted | marketing does not see masses or cost |
| NFR-01 | requirements register, accepted | Polish user interface |
| BR-03, BR-17 | docs/domain-model.md | 3-decimal shares; rounding of masses |
| SRC-01@v1 | §1, §4.5, §4.6 | why masses and cost are needed |
| SRC-02@v1 | §7.1 | the mass formula and rounding |
| SRC-04@v1 | §Ustalenia | pilot batch 5 kg, production 250–500 kg; prices in the ERP |
| SRC-06@v1 | rows 3–16 | the KN-07 v3 composition of the examples |
