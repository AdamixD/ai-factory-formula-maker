# Feature Specification: Stable acceptance test of the compliance flag after a limit change

**Feature Branch**: `fix/38-unstable-limits-e2e`

**Created**: 2026-12-04

**Status**: Draft

**Input**: User description: "Issue #38 (type fix): Unstable e2e test formula-limits US3 'the flag disappears when regulatory raises the limit back'. Defect of FR-25 (its acceptance test, specs/017-limit-check US3), triaged with af-triage on 2026-12-04."

## Clarifications

### Session 2026-12-04 (triage)

- Q: Is this a defect or a requirements change? → A: Defect: the acceptance test of FR-25 (specs/017-limit-check User Story 3) must verify it reliably; the test waits for a heading that is already on the page before the save, so it races the save. The application meets FR-25.
- Q: fix or hotfix? → A: fix, from `develop` (the product owner, maintainer decision delegated, 2026-12-04: fixed now, before the P2 acceptance).
- Q: Retries or longer timeouts as the fix? → A: No: the test waits for the right event (the save is done), not longer for the wrong one.
- Q: Is "Maximum update depth exceeded" in the failed run part of this defect? → A: No. It is printed by the unit tests (`src/app/bootstrap.test.tsx`, which passes), in another step of the job and another process; "The service did not answer" is the expected error of a passing unit test (`src/components/blocks/states.test.tsx`). The render loop warning gets its own follow-up issue.

### Session 2026-12-05 (product owner, after the first CI run of the pull request)

- Q: The pull request's CI failed on another unstable state, the page capture "TN-03 without phase B" of `web/e2e/formula-editor.spec.ts` US4 (dark, 15% of the pixels differ, passed on retry). Fix it here? → A: If it is the same class as #38 (the capture is taken before the state settles), fix it in this pull request; otherwise a separate P2 issue, a rerun and a word to the product owner before the merge. Outcome: investigated (research R4); the cause is larger – the section capture that would replace the page capture also differs between runs in its bottom row – so it stays with #43 and this pull request does not change `formula-editor.spec.ts`.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - The compliance flag test passes on every run (Priority: P1)

The team relies on the acceptance test of FR-25: regulatory raises the internal leave-on limit of Xanthan Gum back to 2 %, and BL-05 loses its "Niezgodna z aktualnym limitem" flag in the list and on its page. Today the test sometimes fails although the application behaves correctly, which turns `develop` red and blocks every merge.

**Why this priority**: A red `develop` blocks the merge train and the P2 acceptance of prototype v1.

**Independent Test**: Run the test many times in a row, and with the save of the limit answering later than usual; it passes every time.

**Acceptance Scenarios**:

1. **Given** the test of the flag after a limit change and a save that answers 80 ms later than usual, **When** the test saves the limit, opens "Receptury", checks the list and opens BL-05, **Then** today the notice "Zapisano limit: wewnętrzny Leave-on" never leaves and the test fails waiting for it (as on `develop`, run 47392960366); after the fix the test passes.
2. **Given** a save that answers 180 ms or 1.5 s later, **When** the test runs, **Then** today it reaches the list before the limit is saved and fails on BL-05's flag; after the fix it waits for the save and passes.
3. **Given** the unchanged application, **When** the test runs 30 times in a row in both colour modes in the CI test container, **Then** it passes every time.

### Edge Cases

- The save answers before the test checks for the notice: the test still sees the notice (it stays 5 s) and waits for it to leave.
- The save answers after the test's first check: the test keeps waiting for the notice instead of moving on.
- The checked screenshots of the test do not change.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: After "Zapisz limit", the acceptance test of FR-25 MUST wait until the limit is saved – the notice of the saved limit is shown and the ingredient's own page is open – before it waits for the notice to leave and moves on.
- **FR-002**: The test MUST keep checking what it checks today (the list without the flag, BL-05's limit "W limicie", no flag on BL-05's page, the same screenshots).
- **FR-003**: The fix MUST NOT add retries, longer timeouts, changes to the application or changes to files owned by ai-factory-core.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: With the save delayed by 80, 180 and 1,500 ms, the current test fails on every run and the fixed test passes on every run (at least 3 runs each).
- **SC-002**: The fixed test passes 30 times in a row in each colour mode in the CI test container.
- **SC-003**: `develop` is green in the web pipeline after the merge, with no rerun.

## Assumptions

- Cause (from triage): the test waits for a level-1 heading named "Xanthan Gum", matched as part of the name, so the limit form's own heading "Xanthan Gum: limit wewnętrzny Leave-on" satisfies it before the save ends. The wait for the notice to leave then passes at once when the notice is not shown yet. The notice appears later; the shared state check of core (`e2e/state.ts`) pauses the notices' timers while a notice is shown, so it stays until the test fails.
- The application is right: the save, the notice (closed after 5 s) and the flag of FR-25 behave as specified.
- The delayed save is a local check only (a scratch copy of the test); it is not committed.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #38 | issue, 2026-12-04 | the defect report and the failed run |
| #43 | issue, 2026-12-05 | the second unstable state (formula-editor US4), left to its own fix |
| FR-25 | docs/requirements/requirements.md | the behaviour the test verifies |
| specs/017-limit-check | User Story 3 | the acceptance scenario of the test |
| ADR-0037 (ai-factory-core) | e2e state helper | why `e2e/state.ts` is not changed |
| https://github.com/AdamixD/ai-factory-formula-maker/actions/runs/47392960366 | attempt 1 (failed), attempt 2 (passed) | the evidence |
