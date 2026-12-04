# Implementation Plan: Parallel variants and the comparison of two variants

**Branch**: `feat/29-parallel-variants` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/029-parallel-variants/spec.md`

## Summary

The eighth prototype story (US-06, #29): a formula version gains a letter and the state "not
selected"; "Nowy wariant" on the formula page starts a draft of the next version number with the
next free letter, copied from the version in force (or a chosen open variant); approving one
variant supersedes the version in force and closes the other variants of its number as not
selected, lapsing their pending deviation requests. "Wersje" ticks two rows and opens a new
screen "Porównanie" that matches the two compositions by raw material and phase. The list's "W
toku" summarises several variants. A version is addressed by its key ("3B", or "2" for versions
approved before variants), in the page address and the mock's paths (research.md R1–R10).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (page, states, data-table and navigation blocks; Table,
Button, Checkbox, Dialog, Select, Field, StatusBadge, Alert; core-managed), Zod 4, MSW 3 – no new
dependency

**Storage**: the mock's in-memory store until a reload (as in US-03…US-05)

**Testing**: Vitest 5 with Testing Library (unit, mock and feature), Playwright 1.65 with axe and
`checkState` (end-to-end, light and dark); region baselines rendered locally in the pinned
container (`npm run e2e:update`, amd64 with Rosetta), changed page baselines taken from one CI run
(`npm run e2e:accept`)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: every action answers before the next one; up to 26 variants and about 30
lines per version

**Constraints**: catalogue, tokens and e2e gates (`e2e/state.ts`) are core-managed and unchanged;
features do not import each other; no contract before P3; sample dates never move

**Scale/Scope**: 1 new screen (Porównanie), 1 dialog (Nowy wariant), tick boxes and two actions in
"Wersje", a not-selected notice and a closing warning in approval, the list's "W toku"; 1 new mock
endpoint, version keys in every version path

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/29-parallel-variants`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ glossary has variant, not selected, variant comparison; the domain model's BR-10 settles how an approved variant shows its letter (from "settled in US-06" to the rule of Clarification 1) and the lifecycle already has not selected; the roadmap marks US-06 in progress and T-01 done |
| III. Stable identifiers | ✓ cites FR-32, FR-33, FR-34, FR-05, FR-12…FR-15, FR-20, FR-31, NFR-01…NFR-03, BR-07, BR-09, BR-10, BR-11, BR-24, BR-25 |
| IV. Sources are evidence | ✓ KN-07 v3 B is invented sample data, marked so in the data file; no change to `docs/sources/`; no sample date moves |
| V. Stages and gates | ✓ US-06 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, `e2e/state.ts` or scripts; the fixed e2e date is set in the product's `e2e/session.ts` (#27 R3-7; core request ai-factory-core#146) |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/029-parallel-variants/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
web/src/
├── domain/formula.ts (+ .test.ts)       # letter, not_selected, keys and names, refinements, summary of variants, default version (R1–R3, R6, R7)
├── domain/variant.ts (+ .test.ts)       # next variant, sources, what an approval closes (R4, R5)
├── domain/comparison.ts (+ .test.ts)    # matching two compositions and their markers (R8)
├── domain/approval.ts                   # events created, not-selected, deviation-expired (R3)
├── domain/raw-material.ts               # usage lists version names (R9)
├── api/formulas.ts                      # version keys in paths; startVariant
├── mocks/data/formulas.ts, compositions.ts # letters A, KN-07 v3 B (R10)
├── mocks/store.ts                       # keys by version key
├── mocks/handlers/formulas.ts (+ .test.ts) # POST /variants; keys
├── mocks/handlers/approval.ts (+ .test.ts) # approval closes the other variants
├── features/formulas/VersionsTable.tsx       # the table with letters, tick boxes, "Porównaj", "Nowy wariant"
├── features/formulas/VariantDialog.tsx  # source choice and confirmation
├── features/formulas/ComparisonPage.tsx # "Porównanie"
├── features/formulas/Approval.tsx, ApproveDialog.tsx, useApproval.tsx # not-selected notice, closing warning
├── features/formulas/History.tsx, labels.ts, cells.tsx, columns.tsx, versions.ts, search.ts, Composition.tsx, FormulaPage.tsx
├── app/routes.tsx                       # /formulas/$number/compare
└── features/**/*.test.tsx
web/e2e/
├── session.ts                           # fixed date 2026-12-15 (#27 R3-7)
└── formula-variants.spec.ts             # stories 1–4
```

**Structure Decision**: the react stack layout of `docs/structure.md`; variants and comparison
live in the formulas feature; their rules live in `domain/` so the mock and the screens judge
alike.

## Complexity Tracking

| Departure | Why | Simpler alternative rejected because |
|---|---|---|
| `Table` with tick boxes instead of `DataTable` selection for "Wersje" (UX-TABLE-01) | a short list of one formula's versions, never searched or paged; at most two rows ticked | the data table's bulk selection is for actions on many rows and has no limit of two |
| The "W toku" column overrides the filter function of the catalogue's status column | a formula with several variants matches several states (Clarification 6) | one value per row would hide a draft behind a submitted variant |

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/`; no feature imports another.
- **Schemas**: `domain/formula.ts` (FR-32, BR-10, BR-25), `domain/variant.ts`, `domain/comparison.ts` (FR-33).
- **API and mocks**: `POST /api/formulas/:number/variants` answers the formula; every version path
  takes the version key (R1). No `contracts/` (P1).
- **Components and tokens**: `PageSection`, `Table`, `Checkbox`, `Button`, `Dialog`, `Select`,
  `Field`, `Alert`, `StatusBadge`, `EmptyState`/`NotFound`; theme classes only.
- **Tests**: unit – keys and names, next letter and number, sources, closing, summary of variants,
  default version, comparison markers; mock – variant start and its refusals, approval closing,
  keys; feature – versions table, dialog, comparison screen, not-selected notice, list cell and
  filter; end-to-end – `formula-variants.spec.ts` with `checkState` on the new states.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
