# Feature Specification: Version approval

**Feature Branch**: `feat/20-version-approval`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "US-05 (#20) Submit, withdraw, approve or return a version, with limit blocks and deviations (FR-12, FR-13, FR-14, FR-15; related FR-29, FR-32, FR-20, FR-05, NFR-01, NFR-02, NFR-03; BR-01, BR-06…BR-10, BR-16), on mocks, with the decisions of the feature grilling of 2026-12-04 recorded under Clarifications."

## Clarifications

### Session 2026-12-04 (feature grilling with the product owner)

- Q: Where does approval happen? → A: On the formula page: a bar "Zatwierdzanie" above "Skład" with the version's state and the actions the user's role allows (author: submit / withdraw; reviewer: approve / return). Reviewers find submitted versions with the existing filter "W toku: Przesłana" on the formula list; no separate queue screen.
- Q: When may a deviation from an internal limit be requested, and how long is it valid? → A: The author requests it, with a justification, at an exceeded internal limit in the limit table of a draft or submitted version. The head of R&D accepts or rejects it on the formula page; only a head of R&D who is neither the author nor an editor of the version (four eyes, as for approval); a rejection needs a comment. An accepted deviation covers the ingredient's total at the time of acceptance: when the ingredient's total later rises, it lapses and must be requested again; when it falls, it stays. It is valid for that version only; whether it carries over to variants and later versions is decided in US-06. Never for a legal limit.
- Q: How are warnings (missing limit, text condition) acknowledged? → A: In the approval dialog the reviewer ticks each ingredient with a warning separately; approval is possible only when all are ticked; who and when is recorded and shown in the approved version's history.
- Q: What does a return need? → A: A mandatory comment; the author sees it above "Skład" until the next submission; every return stays in the version's history (who, when, comment).
- Q: Who has "edited" a version (four eyes for approval and deviations)? → A: The author and everyone who changed its composition (raw materials, shares, phases) or its product type; recorded with the version. Submitting or requesting a deviation does not make anyone an editor. In US-05 that is in practice the author (take-over is US-09).
- Q: Where does the head of R&D see deviation requests? → A: On the formula list a badge "Odstępstwo do decyzji" and a filter of the same name; the decision ("Przyjmij" / "Odrzuć") on the formula page, in the bar "Zatwierdzanie" and at the ingredient in the limit table.
- Q: What happens to the previous approved version on approval? → A: Already in US-05 approving a version marks the previous approved one superseded, so exactly one version is in force; the superseded version stays read-only in history.
- Q: Sample data? → A: KN-07 v3 (draft by Tomasz Wróbel, Phenoxyethanol above the internal limit, warnings) shows the live flow: deviation request → decision by dr Piotr Nowicki → submission → approval by Anna Kowal with the warnings acknowledged. ŻM-04 v2 (submitted by Kamil Duda) waits for a reviewer. ML-09 v2 (draft by Magdalena Sowa) carries an earlier return by Anna Kowal with a comment. History entries added to the sample data are marked in the data files as reconstructed for the prototype, and their dates agree with the existing history (nothing before the version was created). Fictitious data only.
- Q: Is the summary of decisions 1–8 and the scope the shared understanding? → A: Yes; the product owner: "Tak – to wspólne rozumienie US-05. Pisz spec, plan i zadania i buduj." Limits and deviations are checked on the total of each ingredient (INCI) over the whole version, as in US-02 and US-04.

### Review round 1 (product owner, 2026-12-04)

- Q: A separate list column "Odstępstwo" makes the formula list wider than the screen; may the badge sit in "W toku" and the filter become a value of the "W toku" filter, so a version waiting for a deviation decision is listed under "Odstępstwo do decyzji" rather than under "Szkic" or "Przesłana"? → A: Yes; the product owner: "zgadzam się z nową formą ustalenia 6. Znacznik w kolumnie „W toku” obok wersji i stanu oraz wartość filtra „Odstępstwo do decyzji” są OK – w tym czasie i tak nie da się zatwierdzić." This refines Clarifications 1 and 6 (research.md R8).
- Q: Which total does an accepted deviation cover? → A: The ingredient's total when it was accepted ("Poprawka sumy z chwili przyjęcia jest zgodna z moją decyzją"); once lapsed it stays lapsed until a new request is accepted.

### Wording (2026-12-04)

- The submitted state keeps its label from US-01, "Przesłana"; the author's action is "Prześlij do zatwierdzenia" and the reviewers' list filter is "W toku: Przesłana" (decision 1 named it "Złożona"; same meaning).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Submit and withdraw (Priority: P1)

The author of a draft sends it for approval when its total is 100 % within tolerance; the composition is then locked. While no decision is made, the author may withdraw it to a draft.

**Why this priority**: FR-12; three formulas reached a pilot batch with a total other than 100 % (SRC-01@v2 §1); approval (Story 2) has nothing to decide without a submitted version.

**Independent Test**: As Tomasz Wróbel open KN-07 v3 (total 99,980 %): "Prześlij do zatwierdzenia" is refused with the total; set the water to q.s., submit, see "Przesłana" and the composition locked; withdraw and edit again.

**Acceptance Scenarios**:

1. **Given** the draft KN-07 v3 by Tomasz Wróbel with the total 99,980 %, **When** he opens the formula, **Then** the bar "Zatwierdzanie" above "Skład" shows "Szkic" and "Prześlij do zatwierdzenia"; **When** he chooses it, **Then** the submission is refused with "Suma składu to 99,980 %; przesłać można tylko 100,00 % ±0,01 %" and nothing changes.
2. **Given** the draft with the total 100,000 %, **When** he submits it, **Then** it becomes "Przesłana", "Skład" can no longer be changed by anyone (no edit actions, the product type locked), the history records the submission (who, when) and the formula list shows "W toku: Przesłana".
3. **Given** the submitted version, **When** its author chooses "Wycofaj" and confirms, **Then** it is a draft again, editable by its author, and the history records the withdrawal; **Given** another user, **Then** "Wycofaj" is not offered.
4. **Given** a draft or a submitted version, **When** a user who is not its author opens it, **Then** submit and withdraw are not offered; regulatory and marketing are never offered any approval action.
5. **Given** a submission with an exceeded limit, a pending deviation or warnings, **When** the author submits, **Then** it is accepted: those block only approval, and the bar lists what still blocks approval.

---

### User Story 2 - Approve or return (Priority: P1)

A reviewer (senior technologist or head of R&D) who has not edited the version approves it, acknowledging each warning, or returns it with a comment. Approval is refused while a legal limit is exceeded or an internal limit is exceeded without an accepted deviation. Approval makes the version read-only, records the approver, the date and the limits applied, and marks the previous approved version superseded.

**Why this priority**: FR-13, FR-14, FR-29; zero formulas approved with a total or limit error is a goal of the brief (SRC-01@v2 §2, §4.3); the procedure requires the approval before a pilot batch (SRC-02@v1 §6.1).

**Independent Test**: As Anna Kowal open ŻM-04 v2 (submitted by Kamil Duda), approve it with its warnings ticked; ŻM-04 v1 becomes "Zastąpiona" and the list shows v2 in force. Open ML-09 v2 and see its earlier return.

**Acceptance Scenarios**:

1. **Given** ŻM-04 v2 submitted by Kamil Duda, **When** Anna Kowal (senior technologist) opens it, **Then** the bar offers "Zatwierdź" and "Zwróć"; **Given** Kamil Duda, a technologist, or a reviewer who edited the version, **Then** neither is offered and the bar says why ("Wersję zatwierdza recenzent, który jej nie edytował").
2. **Given** a submitted version with no blocking limit, **When** Anna chooses "Zatwierdź", **Then** a dialog lists every ingredient with a warning (missing limit or text condition) with its own tick box and enables the approval only when all are ticked; a version without warnings is approved after a plain confirmation.
3. **When** she approves, **Then** the version becomes "Zatwierdzona", read-only, with Anna Kowal and today's date as approver and approval date; the limits it was checked against are recorded with it (the compliance flag of US-04 is later computed from them); the previous approved version of the formula becomes "Zastąpiona"; the formula list shows the new version in force and no version in progress.
4. **Given** a submitted version that exceeds a legal limit, **When** a reviewer opens it, **Then** "Zatwierdź" is refused with the ingredient and its legal limit, and no deviation can help; **Given** one that exceeds an internal limit without an accepted deviation (a request pending, rejected or lapsed counts as none), **Then** "Zatwierdź" is refused with the ingredient and "wymaga przyjętego odstępstwa".
5. **Given** a submitted version, **When** a reviewer chooses "Zwróć", **Then** a comment is required; **When** she returns it with a comment, **Then** it is a draft again, its author sees the comment above "Skład" until the next submission, and the history keeps the return (who, when, comment).
6. **Given** ML-09 v2 (draft by Magdalena Sowa, returned on 26.11.2026 by Anna Kowal), **When** Magdalena opens it, **Then** the return comment is shown above "Skład" and the history lists the submission of 25.11.2026 and the return of 26.11.2026.
7. **Given** an approved version, **When** anyone opens it, **Then** no approval action is offered, nothing can be changed, and its history shows the approval and each warning acknowledgement (ingredient, who, when).

---

### User Story 3 - Deviation from an internal limit (Priority: P2)

The author requests a deviation with a justification for an ingredient over its internal limit; the head of R&D who has not edited the version accepts it or rejects it with a comment. An accepted deviation lets the version be approved at that total; it lapses when the total of the ingredient rises.

**Why this priority**: FR-15; the procedure allows exceeding an internal limit only with the written consent of the head of R&D (SRC-02@v1 §5.2); KN-07 v3 holds Phenoxyethanol 0,900 % above the internal 0,800 %.

**Independent Test**: As Tomasz Wróbel request a deviation for Phenoxyethanol in KN-07 v3; as dr Piotr Nowicki find KN-07 with the filter "Odstępstwo do decyzji" and accept it; KN-07 v3 then shows the accepted deviation and, once submitted, can be approved by Anna Kowal.

**Acceptance Scenarios**:

1. **Given** the draft KN-07 v3 with Phenoxyethanol 0,900 % over the internal 0,800 %, **When** its author chooses "Poproś o odstępstwo" in that row of the limit table and gives a justification, **Then** the request is recorded (who, when, total 0,900 %, justification), the row shows "Odstępstwo do decyzji" and the formula list shows the badge "Odstępstwo do decyzji" for KN-07.
2. **Given** an ingredient over its legal limit, **Then** no deviation can be requested and the row says so; **Given** an ingredient within its limits, **Then** none is offered; **Given** a pending request for the ingredient, **Then** no second request is offered.
3. **Given** the request, **When** dr Piotr Nowicki (head of R&D, not an editor) opens KN-07 via the filter "Odstępstwo do decyzji", **Then** the bar and the row offer "Przyjmij" and "Odrzuć" with the justification; **When** he accepts, **Then** the row shows "Odstępstwo przyjęte" with his name and date and the badge disappears from the list; **When** he rejects, **Then** a comment is required, the row shows "Odstępstwo odrzucone" with the comment, and the author may request again with a new justification.
4. **Given** a senior technologist, a technologist, or a head of R&D who edited the version, **Then** "Przyjmij" and "Odrzuć" are not offered.
5. **Given** an accepted deviation at 0,900 %, **When** the author lowers the ingredient's total to 0,850 %, **Then** the deviation stays; **When** the author raises it to 0,950 %, **Then** it lapses ("Odstępstwo wygasło – suma składnika wzrosła ponad przyjęte 0,900 %") and approval needs a new request; when the total falls within the internal limit, no deviation is needed.
6. **Given** a version approved with an accepted deviation, **Then** its history shows the request and the decision and the version shows "Z odstępstwem" as in US-04.

---

### Edge Cases

- A version's total may be submitted at exactly 99,990 % or 100,010 %; 99,989 % and 100,011 % are refused (tolerance ±0,01 %, BR-01).
- A water line marked q.s. whose other lines exceed 100 % makes the total invalid and the submission refused.
- A limit may change in the dictionary while a version is submitted; approval checks the limits as they are at the moment of approval and records those.
- A deviation request on a submitted version needs no withdrawal; a decision on it does not change the version's state.
- A returned or withdrawn draft keeps its deviations, which lapse only by the rule above.
- A formula with no approved version (TN-03) becomes approved v1 without superseding anything.
- Two users acting on the same version: an action on a version whose state has changed meanwhile is refused with a message to reload, and nothing changes.
- The head of R&D approves a version too (reviewer rights) when not an editor; a senior technologist never decides deviations.
- Marketing sees approved and superseded versions only, never the bar, the requests or the history entries other than the approval.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The system MUST show, above "Skład" on the formula page, a bar "Zatwierdzanie" with the chosen version's state, what blocks its approval, the last return comment of a draft, pending deviation requests, and only the actions the signed-in user may take (FR-20 of the register).
- **FR-002**: The system MUST let the author submit a draft only when its total is 100,00 % ±0,01 %, lock its composition and product type while it is submitted, and let the author withdraw it to a draft while no decision is made (FR-12 of the register; BR-01).
- **FR-003**: The system MUST let a user with reviewer rights (senior technologist or head of R&D) who is not an editor of the version approve or return a submitted version, and refuse both to everyone else (FR-13 of the register; BR-09).
- **FR-004**: The system MUST refuse approval while the version exceeds a legal limit, or exceeds an internal limit without an accepted deviation valid for the ingredient's current total, checking each ingredient's total over the whole version against the limits in force at that moment (FR-14 of the register; BR-04, BR-06, BR-07).
- **FR-005**: The system MUST require, before approval, an acknowledgement of each ingredient with a missing limit or a text condition for the version's product type, recording who and when (FR-29 of the register; BR-08).
- **FR-006**: On approval the system MUST make the version read-only, record the approver, the date, the applied limits and the acknowledgements, and mark the previous approved version of the formula superseded (FR-13, FR-32 of the register; BR-11, BR-16; NFR-03).
- **FR-007**: The system MUST require a comment for a return, make the version a draft again and show the comment to the author above "Skład" until the next submission (FR-13 of the register).
- **FR-008**: The system MUST let the author of a draft or submitted version request a deviation with a justification for an ingredient over its internal and within its legal limit, at most one pending per ingredient, recording the ingredient's total at the time (FR-15 of the register).
- **FR-009**: The system MUST let only a head of R&D who is not an editor of the version accept a deviation request, or reject it with a mandatory comment, recording who and when (FR-15 of the register; BR-07).
- **FR-010**: The system MUST treat an accepted deviation as covering the ingredient's total when it was accepted, as lapsed for good once the ingredient's total in the version rises above that total (a later fall does not restore it; a new request does), and as valid for that version only.
- **FR-011**: The system MUST record as editors of a version its author and everyone who changes its composition or product type.
- **FR-012**: The system MUST keep, for each version, a history of submissions, withdrawals, returns with comments, deviation requests and decisions, approval and warning acknowledgements (who, when, what), and show it on the formula page (NFR-02 of the register).
- **FR-013**: The system MUST show on the formula list, in "W toku" next to the open version and its state, a badge "Odstępstwo do decyzji" for a formula whose open version has a pending deviation request, and offer the value of the same name in the filter "W toku", under which such a formula is listed instead of under its state, to everyone who sees work in progress (FR-05 of the register; Review round 1).
- **FR-014**: The system MUST refuse an action on a version whose state changed since it was shown, with a message to reload.
- **FR-015**: The system MUST show every text in Polish (NFR-01 of the register).

### Key Entities *(include if feature involves data)*

- **Formula version**: gains its editors, its history of approval events, its last return comment, its applied limits and its warning acknowledgements on approval.
- **Deviation**: one ingredient of one version; requested (author, date, total, justification), accepted or rejected (head of R&D, date, comment on rejection), lapsed when the ingredient's total rises above the accepted total.
- **Warning acknowledgement**: one ingredient of one version with a missing limit or a text condition, acknowledged by the approver at approval (who, when).
- **Applied limit**: the effective limit of each ingredient recorded with the version on approval (BR-16).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: No version can reach "Zatwierdzona" with a total outside 100,00 % ±0,01 %, with an exceeded legal limit, with an exceeded internal limit without a valid accepted deviation, or with an unacknowledged warning.
- **SC-002**: No version can be approved, and no deviation decided, by a person who edited that version.
- **SC-003**: The full flow on KN-07 v3 (fix the total, request a deviation, decide it, submit, approve) takes a prepared tester under 5 minutes.
- **SC-004**: Every approval event of a version can be read back from its history with who and when.
- **SC-005**: Every screen of the story passes an accessibility scan (WCAG 2.1 A and AA) in light and dark mode with no violation.
- **SC-006**: No English text is visible to the user apart from INCI names, codes and trade names.

## Assumptions

- The prototype runs on sample data in the browser; actions last until the page is reloaded, as in earlier stories.
- One open version per formula (BR-10 as in US-04); parallel variants and the carry-over of deviations to them are US-06.
- No notifications are sent; the list's state, badge and filters show what waits.
- Take-over and discarding a draft (US-09), the formula sheet and the marketing view (US-08) and the removal of prices (T-01) are other items.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #20 | US-05 | the story and its scope |
| US-05 | docs/roadmap.md, epic E1 (#5) | one draft at a time; the flow lets US-06 turn the draft into a variant (CR-003) |
| FR-12 | requirements register, accepted | submit and withdraw |
| FR-13 | requirements register, accepted | approve or return |
| FR-14 | requirements register, accepted | approval blocked by limits |
| FR-15 | requirements register, accepted | deviation from an internal limit |
| FR-29 | requirements register, accepted | warning acknowledgement before approval |
| FR-32 | requirements register, accepted (CR-003) | the previous approved version superseded |
| FR-05, FR-20 | requirements register, accepted | the list, its filters and who may act |
| NFR-01, NFR-02, NFR-03 | requirements register, accepted | Polish interface, audit trail, permanent approved versions |
| BR-01, BR-04, BR-06…BR-11, BR-16 | docs/domain-model.md | tolerance, limit sums, blocks, four eyes, one open version, applied limits |
| SRC-01@v2 | §1, §2, §3, §4.3, §4.4 | why approval and its blocks are needed; the reviewer role |
| SRC-02@v1 | §4.1, §4.2, §5.2, §6.1 | the total rule, deviations, approval before a pilot batch |
| SRC-04@v1 | §Ustalenia | reviewers and deviations agreed by R&D |
