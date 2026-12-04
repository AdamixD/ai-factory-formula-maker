---
description: "Tasks of 020 version approval"
---

# Tasks: Version approval

**Input**: `specs/020-version-approval/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Confirm `npm run lint`, `npm run typecheck` and `npm test` pass in `web/` on the branch before changes

---

## Phase 2: Foundational

- [X] T002 [P] `src/domain/approval.ts` (data-model.md Deviation, Approval event, Acknowledgement; research.md R1–R3): `submissionRefusal`, `mayAuthor`, `mayReview`, `mayDecideDeviation`, `deviationState`, `approvalBlocks`, `warningsToAcknowledge`, with unit tests in `src/domain/approval.test.ts` (99,990 % and 100,010 % accepted, 99,989 % and 100,011 % refused; reviewer rights and four eyes; legal block never lifted; internal block lifted by an accepted deviation, not by a pending, rejected or lapsed one; lapse when the total rises, not when it falls; warnings of missing and text limits)
- [X] T003 [P] Rights `formulas.review` and `deviations.decide` in `src/domain/user.ts` (research.md R5) with its tests
- [X] T004 Version fields `editors`, `deviations`, `history`, `acknowledgements` and the summary's `deviationPending` in `src/domain/formula.ts` (research.md R4); `visibleVersions` strips them for marketing except the approval event; existing fixtures and tests updated
- [X] T005 Seed data in `src/mocks/data/formulas.ts` (research.md R7): editors, approval events, the KR-15 v1 deviation, ŻM-04 v2 submitted 28.11.2026, ML-09 v2 submitted 25.11.2026 and returned 26.11.2026 with a comment, each marked as reconstructed for the prototype; `withEditor` in `src/mocks/handlers/formulas.ts` records editors on every composition and product type change

**Checkpoint**: versions carry their record and the rules are decided by the domain.

---

## Phase 3: User Story 1 – Submit and withdraw (Priority: P1) 🎯 MVP

**Goal**: the author sends a draft within tolerance and may withdraw it.

**Independent Test**: spec.md US-1 (KN-07 v3 refused at 99,980 %, accepted after q.s., withdrawn).

- [X] T006 [US1] Mock endpoints `submit` and `withdraw` with the state guard (409) in `src/mocks/handlers/approval.ts` and the client in `src/api/formulas.ts` (research.md R6); handler tests in `src/mocks/handlers/approval.test.ts`
- [X] T007 [US1] `src/features/formulas/Approval.tsx`: the section "Zatwierdzanie" above "Skład" in `src/features/formulas/FormulaPage.tsx` with the state, what blocks approval, the author's actions and the refusal message (spec FR-001, FR-002, FR-014); feature tests in `src/features/formulas/Approval.test.tsx`

---

## Phase 4: User Story 2 – Approve or return (Priority: P1)

**Goal**: a reviewer who has not edited the version approves it with acknowledgements or returns it with a comment.

**Independent Test**: spec.md US-2 (ŻM-04 v2 approved by Anna Kowal, v1 superseded; ML-09 v2 return shown).

- [X] T008 [US2] Mock endpoints `approve` (blocks, acknowledgements, applied limits, previous version superseded) and `return` (comment) with tests (spec FR-003…FR-007; data-model.md Rules)
- [X] T009 [US2] `src/features/formulas/ApproveDialog.tsx` (one tick box per warning) and `src/features/formulas/CommentDialog.tsx` (return); reviewer actions, the four-eyes note and the return comment above "Skład" in `Approval.tsx`; feature tests
- [X] T010 [US2] `src/features/formulas/History.tsx`: the chosen version's history (date, person, event, comment or acknowledged ingredients) as a section after "Wersje" (spec FR-012); feature tests

---

## Phase 5: User Story 3 – Deviation from an internal limit (Priority: P2)

**Goal**: the author requests a deviation, the head of R&D decides it, and it lapses when the total rises.

**Independent Test**: spec.md US-3 (KN-07 Phenoxyethanol 0,900 % requested by Tomasz Wróbel, accepted by dr Piotr Nowicki via the list filter).

- [X] T011 [US3] Mock endpoints `deviations` (request) and `deviations/:inci/decision` with tests (spec FR-008…FR-010)
- [X] T012 [US3] The deviation cell of a row in `src/features/formulas/LimitTable.tsx` (request, pending, accepted, rejected with comment, lapsed; actions per role) and pending requests with "Przyjmij" / "Odrzuć" in `Approval.tsx`; feature tests
- [X] T013 [US3] Badge and filter value "Odstępstwo do decyzji" of "W toku" in `src/features/formulas/columns.tsx`, `cells.tsx` and `labels.ts` (spec FR-013, research.md R8); feature tests

---

## Phase 6: Polish & Cross-Cutting

- [X] T014 End-to-end `e2e/formula-approval.spec.ts` with `checkState` regions on the section, the dialogs, the deviation cell and the history; existing specs adjusted where the page grew; region baselines rendered locally in the container twice with the same images (`npm run e2e:update`), changed page baselines from CI (`npm run e2e:accept`)
- [X] T015 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run e2e` in `web/` and the quickstart walkthrough; mark FR-12, FR-13, FR-14, FR-15 `implemented`; mark the tasks done

---

## Dependencies & Execution Order

- Setup → Foundational (T002, T003 in parallel; then T004 → T005) → US1 → US2 → US3 → Polish.
- T012 needs T007 (the section); T013 needs T004 (the summary flag).

## Implementation Strategy

MVP is US-1 with US-2 (a version can go from draft to approved); deviations (US-3) complete the story.
