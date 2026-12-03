# Implementation Plan: Live limit check per ingredient with warnings, product type changes and the compliance flag

**Branch**: `feat/17-limit-check` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/017-limit-check/spec.md`

## Summary

The fourth prototype story (US-04, #17): under the total of "Skład" a table "Limity składników"
sums each ingredient over the version's lines and compares it with the dictionary's limit for the
version's product type – within, internal or legal limit exceeded, a warning for a missing limit
or a text condition – recomputed with every change, and lines over a limit are marked. The
product type moves to the version and the author of a draft changes it. Approved versions record
applied limits; the compliance flag is computed on every read and explained on the formula page;
lowering a limit names the approved formulas it will flag. Everything runs on MSW mocks; the
check is a pure domain function shared by the page and the mock (research.md R1–R7).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (page, states and data-table blocks, `ConfirmDialog`;
Table, Alert, Button, StatusBadge, toast; core-managed), Zod 4, MSW 3 – no new dependency

**Storage**: none; the in-memory mock store gains the applied limits (reset on reload)

**Testing**: Vitest 5 with Testing Library (unit and feature), Playwright 1.65 with axe and
`checkState` (end-to-end, light and dark)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: up to about 30 lines and 20 ingredients; the table updates before the
next action (SC-002)

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; features do not
import each other; no contract before P3

**Scale/Scope**: 1 new section part (the limit table), 1 message, 1 confirmation, 1 changed
confirmation in the dictionary; 8 formulas × 12 versions checked

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/17-limit-check`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ `docs/structure.md` gains `lib/limit-terms.ts` and `lib/limit-text.tsx`; the glossary already defines the product type per version, the applied limit and the compliance flag; no domain-model change (the flag stays computed) |
| III. Stable identifiers | ✓ cites FR-05, FR-10, FR-14, FR-15, FR-25, FR-27, FR-28, FR-29, NFR-01, NFR-03, BR-04…BR-08, BR-11, BR-16 |
| IV. Sources are evidence | ✓ limits from the dictionary seeded from SRC-02@v1 and SRC-03@v1; BL-05's earlier Xanthan Gum limit marked as invented in the sample data; no change to `docs/sources/` |
| V. Stages and gates | ✓ US-04 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, e2e gates or scripts |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/017-limit-check/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

No `contracts/` (stage P1, af-prototype).

### Source Code

```text
web/src/
├── domain/limit-check.ts (+ .test.ts)     # checkLimits, exceededByInci, complianceIssues (R1, R4)
├── domain/formula.ts (+ .test.ts)         # productType on the version, summary's type (R3)
├── domain/composition.ts                  # ingredients and appliedLimits on the composition (R2)
├── api/formulas.ts                        # changeProductType
├── api/ingredients.ts                     # limitImpact
├── lib/limit-terms.ts, lib/limit-text.tsx # limit terms and how they read, moved from ingredients (R6)
├── mocks/store.ts                         # appliedLimits; compositionOf with limits; flagged reads
├── mocks/data/formulas.ts                 # versions with their type, no stored flag
├── mocks/data/applied-limits.ts           # BL-05 v1's earlier Xanthan Gum limit (invented)
├── mocks/handlers/formulas.ts (+ .test.ts) # flag on read, PATCH product type
├── mocks/handlers/catalogue.ts            # impact of a lower limit (tested in handlers/formulas.test.ts)
├── features/formulas/LimitTable.tsx       # "Limity składników"
├── features/formulas/ComplianceAlert.tsx  # the flag message
├── features/formulas/ProductType.tsx      # the type and "Zmień typ produktu"
├── features/formulas/Composition.tsx, CompositionTable.tsx (line marks), FormulaPage.tsx
│   (type under each version, header), labels.ts (+ LimitCheck.test.tsx and feature tests)
└── features/ingredients/LimitForm.tsx, IngredientPage.tsx, labels.ts, columns.tsx (terms from lib; LimitText.tsx removed)
web/e2e/
├── formula-limits.spec.ts                 # stories 1–3
├── ingredient.spec.ts                     # story 4 (the confirmation)
└── formula.spec.ts, formula-editor.spec.ts (new baselines)
```

**Structure Decision**: the react stack layout of `docs/structure.md`; the check lives in the
formulas feature, the limit terms in `lib/` because the dictionary and the formula page share
them.

## Complexity Tracking

| Departure | Why | Simpler alternative rejected because |
|---|---|---|
| `Table` instead of `DataTable` for "Limity składników" (UX-TABLE-01) | a short computed list under the composition, never searched, filtered or paged | same as the composition in US-03 (research R7 there); the gap is already requested from core |

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/` and `web/src/features/ingredients/`; no
  feature imports another; shared terms in `lib/limit-terms.ts` and `lib/limit-text.tsx`.
- **Schemas**: `domain/limit-check.ts` (FR-10, FR-25, FR-29; BR-04…BR-08, BR-16),
  `domain/formula.ts` (FR-27, BR-11), `domain/composition.ts` (R2).
- **API and mocks**: `api/formulas.ts` (`changeProductType`), `api/ingredients.ts`
  (`limitImpact`); `mocks/handlers/formulas.ts`, `mocks/handlers/catalogue.ts`,
  `mocks/store.ts` with the rules of data-model.md. No `specs/017-limit-check/contracts/`, no
  `contracts/openapi.yaml` (P1).
- **Components and tokens**: `Table`, `StatusBadge`, `Alert`, `ConfirmDialog`, `Button`,
  `toast`, states block; lucide icons; theme classes only.
- **Tests**: unit – `checkLimits` (sum over phases and raw materials, q.s. and overflow, equal is
  within, internal vs legal, both exceeded, number with a text condition, missing, not
  restricted, order), `complianceIssues` (lower limit, same limit with a deviation, applied not a
  number, limit raised back), summary type, mock rules (product type rights and states, flag on
  read, impact); feature – limit table per state and version state, line marks, product type
  change, flag message, lowering confirmation; end-to-end – `formula-limits.spec.ts` with
  `checkState` on the table of KN-07 v3, the product type confirmation, the rinse-off table,
  BL-05's message, and the dictionary's confirmation naming formulas.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
