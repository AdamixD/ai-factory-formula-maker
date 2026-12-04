---

description: "Tasks of fix #38: stable acceptance test of the compliance flag after a limit change"
---

# Tasks: Stable acceptance test of the compliance flag after a limit change

**Input**: Design documents from `specs/038-unstable-limits-e2e/`

**Prerequisites**: plan.md, spec.md, research.md, quickstart.md

**Tests**: The subject of the fix is a test; the regression proof (red before, green after) is
task T001 and T003 (defect path, af-triage).

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

None – the test, its helpers and the container exist.

## Phase 2: Foundational

None.

## Phase 3: User Story 1 – The compliance flag test passes on every run (Priority: P1) 🎯 MVP

**Goal**: the case "US3: the flag disappears when regulatory raises the limit back" waits for the
save of the limit before it moves on (spec FR-001–FR-003).

**Independent Test**: quickstart steps 1–3.

- [x] T001 [US1] Red: copy the case into the scratch spec `web/e2e/zz-scratch-38.spec.ts` (not committed) with a `beforeEach` init script delaying `fetch` for `PUT …/limits/…`; run it in project `dark` with `--repeat-each=3` at 80, 180 and 1,500 ms (80 ms after 60 ms proved the edge of the race window, failing only now and then) and record that the current wait fails (80 ms: the notice stays, `toHaveCount` "1"; 180 and 1,500 ms: BL-05 still flagged in the list) in `specs/038-unstable-limits-e2e/research.md` R3
- [x] T002 [US1] Fix the wait after "Zapisz limit" in `web/e2e/formula-limits.spec.ts` (research R2): wait for the visible notice `[data-slot="toast"]` with "Zapisano limit: wewnętrzny Leave-on", then the level-1 heading "Xanthan Gum" with `exact: true`, then `closeToasts`; a comment names #38; the later wait for the notice before "BL-05 compliant again", now repeated, goes (review R1-2); nothing else in the case changes
- [x] T003 [US1] Green: apply the same wait to the scratch spec `web/e2e/zz-scratch-38.spec.ts`, rerun 60, 80, 180 and 1,500 ms at least 3 times each and record the passes in `specs/038-unstable-limits-e2e/research.md` R3; delete the scratch spec
- [x] T004 [US1] Run the fixed case 30 times per project (`-g "raises the limit back" --repeat-each=30`, both projects) in the pinned Playwright container of `web/scripts/baselines.mjs` and record the result (passed, flaky, failed) in `specs/038-unstable-limits-e2e/research.md` R3

**Checkpoint**: the case passes with any save latency and 60 times in a row in the container.

## Phase 4: Polish & Cross-Cutting Concerns

- [x] T005 [P] Add the waiting rule to the row "End-to-end" in `docs/tech.md`: after an action, wait for its own result (a notice with its text, a new page's exact heading), never for something already on the screen; a notice still shown at `checkState` stays (its timers pause), so a test waits for it to leave first
- [x] T006 Run `npm run lint`, `npm run typecheck` and `npx playwright test e2e/formula-limits.spec.ts` in `web/`; all green
- [x] T007 [P] Open the follow-up issue for "Maximum update depth exceeded" printed by `web/src/app/bootstrap.test.tsx` in CI (research R1), type Bug, with the run and the stack; link it from `specs/038-unstable-limits-e2e/research.md` R1

## Phase 5: Second unstable state (product owner, 2026-12-05)

- [x] T008 [US1] Find the cause of the failed capture "TN-03 without phase B" of `web/e2e/formula-editor.spec.ts` US4 (run 47441509266) and decide with the product owner's rule whether it is fixed here; record it in `specs/038-unstable-limits-e2e/research.md` R4 and on #43 (outcome: larger cause, left to #43)

## Dependencies & Execution Order

T001 → T002 → T003 → T004 → T006; T005 and T007 any time after T001.

## Parallel Example

T005 and T007 touch different files and can run beside T004 (a long container run).

## Implementation Strategy

One story, one file: red first (T001), the fix (T002), green and repeated proof (T003, T004),
then the documentation and checks.
