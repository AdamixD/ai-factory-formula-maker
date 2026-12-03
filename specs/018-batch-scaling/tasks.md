---
description: "Tasks of 018 batch scaling"
---

# Tasks: Batch scaling and batch cost

**Input**: `specs/018-batch-scaling/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Confirm `npm run lint`, `npm run typecheck` and `npm test` pass in `web/` on the branch before changes

---

## Phase 2: Foundational

- [X] T002 [P] `src/domain/batch.ts` (data-model.md Batch size text, unit, size; Batch size, unit, lines, total, difference, cost, costPerKg, complete, oldestPriceDate): `parseBatchSize`, `batchOf`, the address form (research.md R1, R2, R4), with unit tests in `src/domain/batch.test.ts` (KN-07 v3 at 5 kg and 250 kg, 10 kg and 10,001 kg, half up of masses and costs, q.s. and overflow, total and difference, cost per kg, oldest date, the field's bounds and decimals)
- [X] T003 [P] Prices on composition lines in `src/domain/composition.ts` (data-model.md Composition line rawMaterial.price, rawMaterial.priceDate) and `src/mocks/store.ts` `compositionOf`; fixtures in existing tests updated
- [X] T004 [P] `?batch=` in `src/features/formulas/search.ts` (research.md R4)

**Checkpoint**: the composition carries prices and the batch is computed by the domain.

---

## Phase 3: User Story 1 – Masses for a batch (Priority: P1) 🎯 MVP

**Goal**: everyone who sees the composition scales it to a batch size.

**Independent Test**: spec.md US-1 (KN-07 v3 at 5 kg: S-001 3611,5 g, total 4999,0 g, −1,0 g; 250 kg: 180,575 kg).

- [X] T005 [US1] `src/features/formulas/Batch.tsx`: the size field with its unit and the quick choices, the table by phase with masses, the total of masses and the difference, the amber note and the overflow error (spec FR-001…FR-005, FR-007, research.md R5); the page loads the chosen version's composition once and gives it to "Skład" and to "Partia", its own section in `src/features/formulas/FormulaPage.tsx` (the version choice moves to `src/features/formulas/versions.ts`)
- [X] T006 [US1] Feature tests in `src/features/formulas/Batch.test.tsx` (KN-07 v3 at 5 kg, 250 kg from the address and the quick choice, field errors keep the last size, q.s. overflow, a change of a line recomputes, marketing does not see it)

---

## Phase 4: User Story 2 – Batch cost (Priority: P2)

**Goal**: the batch shows prices, line costs, the batch cost, the cost of 1 kg and the oldest price date.

**Independent Test**: spec.md US-2 (KN-07 v3 at 5 kg: 76,39 zł, 15,28 zł/kg, 02.09.2026).

- [X] T007 [US2] Price and cost columns, the batch cost, the cost of 1 kg and the price date in `src/features/formulas/Batch.tsx` (spec FR-004, FR-006)
- [X] T008 [US2] Feature tests in `src/features/formulas/Batch.test.tsx` (costs of S-005 and S-008, the batch cost, a price changed in the catalogue, incomplete cost with a q.s. overflow)

---

## Phase 5: Polish & Cross-Cutting

- [ ] T009 End-to-end `e2e/formula-batch.spec.ts` with `checkState` on the 5 kg and 250 kg tables, a field error and the overflow error; existing formula specs adjusted where the page grew; baselines rendered locally in the container twice with the same images (`npm run e2e:update`)
- [ ] T010 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run e2e` in `web/` and the quickstart walkthrough; mark the tasks done

---

## Dependencies & Execution Order

- Setup → Foundational (T002–T004 in parallel) → US1 → US2 → Polish.

## Implementation Strategy

MVP is US-1 (masses of the pilot batch); the cost (US-2) completes the story.
