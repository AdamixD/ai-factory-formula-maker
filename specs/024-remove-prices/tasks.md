---
description: "Tasks of 024 remove prices"
---

# Tasks: Remove the batch cost and the raw material prices

**Input**: `specs/024-remove-prices/` (spec.md, plan.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T000 Refresh `docs/roadmap.md` with `af-roadmap` (spec Assumptions): US-05 `done`, US-06 `ready` with its new issue #29 (User Story under #5), T-01 `in-progress`
- [X] T001 Confirm `npm run lint`, `npm run typecheck` and `npm test` pass in `web/` on the branch before changes

---

## Phase 2: Foundational

- [X] T002 [P] Remove `PriceSchema`, `price` and `priceDate` from `src/domain/raw-material.ts` (raw material, summary, input) and the line's raw material in `src/domain/composition.ts`; fixtures in `src/domain/composition.test.ts`, `src/domain/limit-check.test.ts`; `src/domain/raw-material.test.ts` asserts a sent price is not kept
- [X] T003 [P] Remove the prices from `src/mocks/data/raw-materials.ts`, `src/mocks/handlers/catalogue.ts` and `src/mocks/store.ts`; `src/mocks/handlers/catalogue.test.ts` asserts no price in the list or a created raw material

**Checkpoint**: no schema, mock or sample data holds a price.

---

## Phase 3: User Story 1 – "Partia" without a cost (Priority: P1)

- [X] T004 [US1] Remove `cost`, `costPerKg` and `oldestPriceDate` from `src/domain/batch.ts`, with `src/domain/batch.test.ts` asserting a batch and its lines carry no cost
- [X] T005 [US1] Remove the price and cost columns, "Koszt partii", "Koszt 1 kg" and "Źródło cen" from `src/features/formulas/Batch.tsx`; the q.s. error "Woda q.s. nie ma masy, więc masy nie dają pełnej partii."; the section description in `src/features/formulas/FormulaPage.tsx`; `src/features/formulas/Batch.test.tsx` checks the three columns and no "zł"
- [X] T006 [US1] `e2e/formula-batch.spec.ts`: no cost, the new q.s. text

---

## Phase 4: User Story 2 – A raw material catalogue without prices (Priority: P1)

- [X] T007 [P] [US2] Remove the price columns from `src/features/raw-materials/columns.tsx` and "Cena", "Data ceny" from `src/features/raw-materials/RawMaterialPage.tsx` with the section description; `src/features/raw-materials/RawMaterialsPage.test.tsx` checks the columns
- [X] T008 [P] [US2] Remove the price field from `src/features/raw-materials/RawMaterialForm.tsx` (section "Skład", no edit description); `src/features/raw-materials/RawMaterialForm.test.tsx` saves a new supplier
- [X] T009 [US2] `e2e/raw-material.spec.ts`: no price field; the state "supplier changed" replaces "price changed" (old baselines removed)

---

## Phase 5: Polish & Cross-Cutting

- [X] T010 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in `web/`
- [X] T011 Run CI `Web` once and accept every changed and new page baseline from that run together; confirm with one more run
- [ ] T012 Roadmap: T-01 `done` after the merge (next branch, `af-roadmap`)

## Dependencies & Execution Order

Phase 2 before Phases 3 and 4; Phases 3 and 4 are independent; Phase 5 last.

## Implementation Strategy

One pass of removals, then the baselines from one CI run.
