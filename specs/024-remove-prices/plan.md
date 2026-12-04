# Implementation Plan: Remove the batch cost and the raw material prices

**Branch**: `feat/24-remove-prices` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/024-remove-prices/spec.md`

## Summary

T-01 (#24) takes CR-002 into the prototype: the price and price date leave the raw material
(schemas, mock handlers, sample data, list, page, form) and the composition line, and the cost
leaves the batch domain function and "Partia". No new behaviour; masses stay as US-07.

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (core-managed), Zod 4, MSW 3 – no new dependency

**Storage**: none (mocks)

**Testing**: Vitest 5 with Testing Library; Playwright 1.65 with `checkState` – changed page
baselines from one CI run, accepted together

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; specs 011 and
018 are history and stay unchanged

**Scale/Scope**: 3 screens (raw material list, page, form) and 1 section ("Partia")

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/24-remove-prices`, spec with Sources, plan, tasks |
| II. Specs are history, docs living state | ✓ register, glossary, domain model already record CR-002 (PR #26); the roadmap marks T-01 in progress |
| III. Stable identifiers | ✓ cites CR-002, FR-30, FR-18, FR-17 |
| IV. Sources are evidence | ✓ the sample data drop the prices of SRC-03@v1; no change to `docs/sources/` |
| V. Stages and gates | ✓ T-01 is a Now item of P1, needed before the P2 acceptance |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, e2e gates or scripts; the catalogue showcase keeps its sample popover |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/024-remove-prices/
├── spec.md, plan.md
└── tasks.md
```

### Source Code

```text
web/src/
├── domain/raw-material.ts (+ .test.ts)     # no PriceSchema, price or priceDate
├── domain/composition.ts                   # a line's raw material without price and priceDate
├── domain/batch.ts (+ .test.ts)            # masses only: no cost, costPerKg, oldestPriceDate
├── mocks/data/raw-materials.ts             # sample data without prices
├── mocks/handlers/catalogue.ts (+ .test.ts) # no price kept on create or update
├── mocks/store.ts                          # compositionOf without prices
├── features/raw-materials/                 # columns, RawMaterialPage, RawMaterialForm (+ tests)
└── features/formulas/Batch.tsx, FormulaPage.tsx (+ Batch.test.tsx)
web/e2e/
├── formula-batch.spec.ts                   # no cost; new q.s. text
└── raw-material.spec.ts                    # "supplier changed" replaces "price changed"
```

**Structure Decision**: the react stack layout of `docs/structure.md`; only removals.

## Complexity Tracking

None.

## Stack react (`web/`)

- **Feature directories**: `web/src/features/raw-materials/`, `web/src/features/formulas/`.
- **Schemas**: `domain/raw-material.ts` (FR-30), `domain/composition.ts`, `domain/batch.ts` (FR-17).
- **API and mocks**: no endpoint changes; Zod strips a price sent in a request. No `contracts/` (P1).
- **Tests**: unit – the input schema keeps no price, `batchOf` has no cost; feature – list
  columns, form without a price field, page without price, "Partia" columns and no "zł"; mock –
  no price in responses; end-to-end – the batch and raw material specs with their states.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
