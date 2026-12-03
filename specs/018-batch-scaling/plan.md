# Implementation Plan: Batch scaling and batch cost

**Branch**: `feat/18-batch-scaling` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/018-batch-scaling/spec.md`

## Summary

The fifth prototype story (US-07, #18): a section "Partia" under "Skład" scales the chosen
version to a batch size (5 kg by default, g or kg, kept in the address), shows each line's mass
rounded per the procedure, the total of masses and its difference, and each line's cost from the
current catalogue prices with the batch cost, the cost of 1 kg and the oldest price date. All
arithmetic is in integers (decigrams, grosze) in a pure domain function; prices travel with the
composition lines (research.md R1–R5).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (page and states blocks; Table, Input, Select, Button,
Alert, StatusBadge, Field; core-managed), Zod 4, MSW 3 – no new dependency

**Storage**: none; nothing is saved (the batch size lives in the address)

**Testing**: Vitest 5 with Testing Library (unit and feature), Playwright 1.65 with axe and
`checkState` (end-to-end, light and dark); baselines rendered locally in the pinned container
(`npm run e2e:update`, amd64 with Rosetta) and confirmed by CI

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: up to about 30 lines; the section updates before the next action

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; features do not
import each other; no contract before P3

**Scale/Scope**: 1 new section on the formula page; 8 formulas × 12 versions scaled

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/18-batch-scaling`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ the glossary already defines batch; `docs/structure.md` unchanged (no new shared directory); the roadmap marks US-07 in progress |
| III. Stable identifiers | ✓ cites FR-17, FR-18, FR-19, FR-20, FR-21, NFR-01, BR-03, BR-17 |
| IV. Sources are evidence | ✓ examples from SRC-06@v1 and the catalogue's sample prices; no change to `docs/sources/` |
| V. Stages and gates | ✓ US-07 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, e2e gates or scripts |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/018-batch-scaling/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
web/src/
├── domain/batch.ts (+ .test.ts)          # parseBatchSize, batchOf (R1, R2)
├── domain/composition.ts                 # rawMaterial.price and priceDate on a line (R3)
├── mocks/store.ts                        # compositionOf answers the prices
├── features/formulas/search.ts           # ?batch= (R4)
├── features/formulas/Batch.tsx           # the "Partia" section (R5)
├── features/formulas/Composition.tsx     # receives the composition state from the page
├── features/formulas/FormulaPage.tsx     # loads the chosen version's composition; "Partia" after "Skład"
├── features/formulas/versions.ts         # the version the page shows (moved from Composition.tsx)
└── features/formulas/labels.ts (+ Batch.test.tsx)
web/e2e/
└── formula-batch.spec.ts                 # stories 1–2
```

**Structure Decision**: the react stack layout of `docs/structure.md`; the batch lives in the
formulas feature because it scales the composition the page holds.

## Complexity Tracking

| Departure | Why | Simpler alternative rejected because |
|---|---|---|
| `Table` instead of `DataTable` for the batch (UX-TABLE-01) | a computed document grouped by phase with a summary, never searched or paged | the data table has no row groups or footer; same as the composition (US-03) |

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/`; no feature imports another.
- **Schemas**: `domain/batch.ts` (FR-17, FR-18; BR-17), `domain/composition.ts` (R3).
- **API and mocks**: no new endpoint; `mocks/store.ts` adds the prices to composition lines.
  No `contracts/` (P1).
- **Components and tokens**: `PageSection`, `Table`, `Field`, `Input`, `Select`, `Button`,
  `Alert`, `StatusBadge`; theme classes only.
- **Tests**: unit – `parseBatchSize` (g and kg, comma and dot, decimals, bounds), `batchOf`
  (KN-07 v3 at 5 kg and 250 kg, 10 kg and 10,001 kg, half up of masses and costs, q.s. and
  overflow, total and difference, cost per kg, oldest date); feature – the section per role, the
  field and quick choices, the address, the notes; end-to-end – `formula-batch.spec.ts` with
  `checkState` on the 5 kg and 250 kg tables, the field error, the overflow error, the cost.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
