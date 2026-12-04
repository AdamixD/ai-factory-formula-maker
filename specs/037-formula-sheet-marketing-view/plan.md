# Implementation Plan: Formula sheet preview and marketing view

**Branch**: `feat/37-formula-sheet-marketing-view` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/037-formula-sheet-marketing-view/spec.md`

## Summary

The last Must/Should story of prototype v1 (US-08, #37): "Karta receptury" in "Partia" opens a
print preview of the formula sheet of an approved (in force or superseded) version for a batch
size, with "Drukuj" through the browser; marketing gets "Skład INCI", the INCI names of the chosen
approved version in descending order without shares, with "Kopiuj". The sheet is a page in a
document frame without the application's shell (research R1), computed in the browser from the
formula and the composition (R2); the INCI list comes from a new mock endpoint so marketing never
receives shares (R4).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (page, states and navigation blocks; Button, Field,
Input, Select, ToggleGroup, Table, StatusBadge, Alert, toast; core-managed), Zod 4, MSW 3,
TanStack Router – no new dependency

**Storage**: none new; the mock's in-memory store is read only

**Testing**: Vitest 5 with Testing Library (unit, mock and feature), Playwright 1.65 with axe and
`checkState` (end-to-end, light and dark); region baselines rendered locally in the pinned
container (amd64 with Rosetta, two identical runs), changed page baselines from one CI run of
`react.yml` (`npm run e2e:accept`)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080; print to A4

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: the sheet follows a batch size change at once

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; features do not
import each other; no contract before P3 (the report-service payload is E3); sample data and dates
do not change; the e2e clock stays 2026-12-15 (`e2e/session.ts`)

**Scale/Scope**: 1 new page (sheet) in a new document frame, 1 new section (marketing), 1 action
and 1 note in "Partia", 1 mock endpoint, 2 domain modules

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/37-formula-sheet-marketing-view`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ domain model: BR-20 made precise (in force or superseded); the roadmap marks US-09 done, US-08 in progress and adds two P3 questions to E3 |
| III. Stable identifiers | ✓ cites FR-17, FR-19, FR-20, FR-31, FR-32, NFR-01, BR-17, BR-19, BR-20 |
| IV. Sources are evidence | ✓ no change to `docs/sources/` or to sample data and dates |
| V. Stages and gates | ✓ US-08 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, `e2e/state.ts` or scripts (the print rule lives on the product's own elements, research R1) |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish (names never declined, research R7) |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/037-formula-sheet-marketing-view/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
web/src/
├── domain/inci.ts (+ .test.ts)            # inciTotals, inciListOf (R4)
├── domain/limit-check.ts                  # checkLimits uses inciTotals
├── domain/sheet.ts (+ .test.ts)           # mayHaveSheet, supersededBy, sheetOf (R2, R3)
├── api/formulas.ts                        # getInciList
├── mocks/handlers/formulas.ts (+ .test.ts) # GET …/versions/:version/inci (R4)
├── app/routes.tsx (+ routes.test.tsx)     # /formulas/$number/sheet in a document frame (R1)
├── features/formulas/BatchSize.tsx        # SizeField, massText moved from Batch.tsx (R6)
├── features/formulas/Batch.tsx            # "Karta receptury" or the note (R6)
├── features/formulas/SheetPage.tsx (+ .test.tsx) # the sheet page (R1, R2, R7)
├── features/formulas/InciList.tsx (+ .test.tsx)  # "Skład INCI" for marketing (R5)
├── features/formulas/FormulaPage.tsx      # the marketing section; the sheet state for "Partia"
└── features/formulas/search.ts            # sheetSearch (version, batch)
web/e2e/
└── formula-sheet.spec.ts                  # stories 1–3 with checkState region captures (R8)
```

**Structure Decision**: the react stack layout of `docs/structure.md`; the sheet and the INCI
list live in the formulas feature; their rules in `domain/` so the mock and the screens agree.

## Complexity Tracking

| Departure | Why | Simpler alternative rejected because |
|---|---|---|
| The sheet page has no application shell (document frame) | the print must hold only the sheet (FR-008) and the catalogue's shell has no print rule | hiding the shell needs CSS reaching into a core-managed block (research R1) |

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/`; no feature imports another.
- **Schemas**: `domain/sheet.ts` and `domain/inci.ts` (computed views; FR-19, FR-31, BR-19, BR-20).
- **API and mocks**: `GET /api/formulas/:number/versions/:version/inci` in
  `mocks/handlers/formulas.ts`. No `contracts/` (P1).
- **Components and tokens**: `PageContainer`, `EmptyState`, `ErrorState`, `LoadingState`,
  `Button`, `buttonVariants` with `Link`, `Field`, `Input`, `Select`, `ToggleGroup`, `Table`,
  `StatusBadge`, toasts; theme classes only; Tailwind's `print:` variant on the product's own
  elements.
- **Tests**: unit – sheet rules, superseded-by, masses equal to `batchOf`, INCI totals and order;
  mock – the INCI endpoint per role and state; feature – "Partia" action and note, the sheet page
  (content, batch change, refusals, marketing), "Skład INCI" (order, copy, superseded); end-to-end
  – `formula-sheet.spec.ts` with `checkState` on the new states and the print media.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
