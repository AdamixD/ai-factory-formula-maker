# Feature Specification: The product owner's fixes of prototype v1 before P3

**Feature Branch**: `feat/46-prototype-fixes-before-p3`

**Created**: 2026-12-05

**Status**: Draft

**Input**: User description: "T-03 #46: the product owner's fixes of prototype v1 before P3 (docs/ux/acceptance/prototype-v1.md Decisions): (1) #43 the unstable e2e capture 'TN-03 without phase B'; (2) #15 R7-1 with #17 R3-1 – the line dialog's error summary runs past the dialog card with the q.s. error, cutting off 'Dodaj surowiec'; (3) #27 R3-3 – a variant with a pending deviation request is missing from the formula list filter 'W toku: Szkic'/'Przesłana'; (4) FR-36 (CR-005) – the variant comparison marks a different total 'inna suma +0,020' (right minus left)."

## Clarifications

### Session 2026-12-05 (grounded input)

The scope and the wording were decided by the product owner at the P2 acceptance (`docs/ux/acceptance/prototype-v1.md`, Decisions and CR-005; issue #46); no product question was open when this spec was written.

- Q: One task or four? → A: One task T-03, one branch and one pull request; #43 is closed by it (product owner, P2 acceptance).
- Q: How is a different total marked in the comparison? → A: In the row "Suma % w/w", in the column "Różnice", as a different share is marked: "inna suma +0,020", the signed difference right minus left with three decimals (CR-005, FR-36). Equal totals leave the cell empty, as today.
- Q: Which filter values does a variant with a pending deviation request match? → A: Its own state ("Szkic" or "Przesłana") and "Odstępstwo do decyzji"; its cell already shows both badges. A formula still matches a value when any of its open variants does (US-06 Clarification 6).
- Q: How is the capture "TN-03 without phase B" made stable? → A: The test waits until every section of the formula page has loaded before it opens the phase menu, so the page no longer scrolls by a varying amount while sections above "Skład" grow and the capture is taken at the same position every run; it stays a page capture (a capture of the section "Skład" alternated on a sub-pixel bottom edge in the emulated container, specs/038-unstable-limits-e2e research R4). A change of core's `checkState` would be a request to ai-factory-core, not a product edit.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The comparison shows that the totals differ (Priority: P1)

A technologist compares two variants of a formula whose totals differ (KN-07 v3 A 99,980 % beside v3 B 100,000 %). Today the row "Suma % w/w" shows both totals without a marker, so the difference is easy to miss; every other difference of the table is marked.

**Why this priority**: It is a requirement change accepted by the product owner (CR-005, FR-36) and the only new behaviour of this task.

**Independent Test**: Open the comparison of KN-07 v3 A and v3 B; the row "Suma % w/w" is marked "inna suma +0,020"; swap the sides and it reads "inna suma −0,020".

**Acceptance Scenarios**:

1. **Given** two variants whose totals differ, **When** a user opens their comparison, **Then** the row "Suma % w/w" shows "inna suma" with the signed difference, right minus left, in % w/w with three decimals ("inna suma +0,020").
2. **Given** that comparison, **When** the user selects "Zamień strony", **Then** the sign of the difference turns ("inna suma −0,020").
3. **Given** two versions with equal totals, **When** a user compares them, **Then** the row "Suma % w/w" has no marker.
4. **Given** two versions whose totals differ, **When** they are compared, **Then** the notice "Brak różnic" is not shown, even if no line differs.

---

### User Story 2 - The line dialog keeps its content inside the card with the q.s. error (Priority: P1)

A technologist ticks q.s. for a second water line. The dialog shows the error summary and the error at the field "q.s.". Today the summary's long message stays on one line and pushes the dialog's content about 16 px past the card's right edge, so "Dodaj surowiec" is cut off. The product owner calls it a functional defect.

**Why this priority**: A button cut off in a dialog blocks the user's next step.

**Independent Test**: Trigger the second q.s. error in the line dialog at the e2e viewport; every element of the form, "Dodaj surowiec" included, lies inside the dialog card, and the long message wraps.

**Acceptance Scenarios**:

1. **Given** the line dialog with the error "Tylko jedna linia może być q.s. Najpierw odznacz q.s. w drugiej linii wody.", **When** the summary is shown, **Then** its item wraps within the dialog and no content runs past the dialog card.
2. **Given** that summary, **When** the user selects its item, **Then** the focus still moves to the field it names.
3. **Given** the other dialog forms with an error summary (phase description, the formula's dialogs), **When** their summary is shown, **Then** they look as before when the message fits on one line.

---

### User Story 3 - The "W toku" filter finds a version with a pending deviation request (Priority: P2)

The head of R&D or a technologist filters the formula list by "W toku: Szkic" or "Przesłana". A formula whose draft or submitted variant has a deviation request waiting for a decision is missing from that result today, though its cell shows the state.

**Why this priority**: A formula that is missing from a filter result looks as if it had no work in progress.

**Independent Test**: Request a deviation on a draft variant whose formula has no other draft, then filter the list by "Szkic": the formula is listed.

**Acceptance Scenarios**:

1. **Given** KN-07 with the draft v3 A, the submitted v3 B and a pending deviation request on v3 A, **When** a user filters "W toku" by "Szkic", **Then** KN-07 is listed.
2. **Given** a formula whose only open variant is submitted and has a pending deviation request, **When** a user filters by "Przesłana", **Then** the formula is listed; filtered by "Odstępstwo do decyzji", it is listed too.
3. **Given** the same list, **When** it is sorted or shown without a filter, **Then** the column "W toku" shows what it shows today.

---

### User Story 4 - The editor's acceptance test is stable (Priority: P2)

The team relies on the acceptance test of the phases (formula-editor US4). Its page capture "TN-03 without phase B" sometimes differs from its baseline because the page is scrolled by a varying amount, which turns a pipeline red with no change to the application (#43).

**Why this priority**: An unstable test costs a CI cycle and hides real failures.

**Independent Test**: Run the test repeatedly in the CI test container; the capture is the same every time.

**Acceptance Scenarios**:

1. **Given** the test of the phases of TN-03, **When** it removes phase B, **Then** it opens the phase menu only after every section of the page has loaded and the page is at the same position at every capture.
2. **Given** the unchanged application, **When** the web pipeline runs the test, **Then** the capture matches its baseline on the first attempt, in both colour modes.

### Edge Cases

- A comparison where a q.s. line has no computable share on one side: the totals are still numbers and the marker follows them.
- A difference smaller than the tolerance of the total (±0,01) is still marked: the comparison compares thousandths, as for shares.
- A formula with two open variants, one draft with a pending request and one submitted: it matches "Szkic", "Przesłana" and "Odstępstwo do decyzji".
- Marketing sees no work in progress and no filter "W toku" (FR-21): unchanged.
- An error summary with two items in the line dialog: each item wraps on its own.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The comparison of two versions or variants MUST mark a different total in the row "Suma % w/w" with "inna suma" and the signed difference right minus left in % w/w with three decimals, as a different share is marked (FR-36).
- **FR-002**: The comparison MUST show the notice "Brak różnic" only when no line differs and the totals are equal.
- **FR-003**: The error summary of a dialog form MUST wrap a long message within the dialog, so no content of the dialog runs past its card; its items keep moving the focus to their fields.
- **FR-004**: A formula MUST match the "W toku" filter value of its open variant's state ("Szkic", "Przesłana") also while that variant has a pending deviation request, besides "Odstępstwo do decyzji".
- **FR-005**: The acceptance test of the phases MUST wait until every section of the formula page has loaded before it uses the phase menu, and its capture "TN-03 without phase B" MUST be the same on every run.
- **FR-006**: The changes MUST NOT edit files owned by ai-factory-core, add retries or lengthen timeouts as a fix.

### Key Entities

- **Comparison**: two versions or variants of one formula, their lines by phase, their totals and the markers of each difference (FR-36).
- **Work status of a formula**: the values a formula matches in the filter "W toku" – the states of its open variants and "Odstępstwo do decyzji" when one of them has a pending deviation request.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: In the comparison of KN-07 v3 A and v3 B the row "Suma % w/w" reads "inna suma +0,020"; with the sides swapped "inna suma −0,020".
- **SC-002**: With the second q.s. error shown, every element of the line dialog lies inside the dialog card (0 px past its edge) at the e2e viewport, in both colour modes.
- **SC-003**: After a deviation request on KN-07 v3 A, the list filtered by "Szkic" shows KN-07.
- **SC-004**: The web pipeline of the pull request and of `develop` after the merge pass with no rerun of the phase test.

## Assumptions

- The marker reuses the look of "inny udział" (an informational badge); the product owner's example "inna suma +0,020" sets the text.
- A deviation request is possible on a draft or a submitted version (US-05), so both states are covered.
- The section capture of "Skład" is not used for "TN-03 without phase B": it alternated in the emulated container (specs/038-unstable-limits-e2e research R4); the page capture is stable once the page is not scrolled.
- Changed page-level baselines come from one CI run of the web pipeline; changed region baselines are rendered locally in the pinned Playwright container (ai-factory-core spec 061).

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #46 | issue, 2026-12-05 | the task and its four parts |
| FR-36 | docs/requirements/requirements.md; CR-005 in docs/requirements/changes.md | the different-total marker |
| #43 | issue and comment, 2026-12-05 | the unstable capture and the findings |
| #15 | R7-1 (round 7 of specs/014-formula-editor/review.md) | the line dialog overflow |
| #17 | R3-1 (round 3 of specs/017-limit-check/review.md) | the dialog capture that locked the overflow in |
| #27 | R3-3 (round 3 of specs/020-version-approval/review.md) | the pending-deviation filter |
| T-03 | docs/roadmap.md, Now | the roadmap item |
| docs/ux/acceptance/prototype-v1.md | Decisions, Changes requested (2026-12-05) | the product owner's decisions on the scope |
| specs/038-unstable-limits-e2e | research.md R4 | what was tried for #43 |
| specs/029-parallel-variants | spec Clarification 6, research R6 and R8 | the "W toku" filter by any variant; the comparison |
| specs/020-version-approval | spec FR-013, research R8 | the value "Odstępstwo do decyzji" |
