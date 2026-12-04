# Implementation Plan: Copy a formula, take over and discard a draft

**Branch**: `feat/34-copy-take-over-discard` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/034-copy-take-over-discard/spec.md`

## Summary

The ninth prototype story (US-09, #34): a technologist takes over a colleague's draft variant
("Przejmij wariant"), the author discards their own draft variant ("Odrzuć wariant"), and anyone
who edits formulas copies the version shown into a new formula ("Kopiuj recepturę"). A discarded
variant becomes a version in the state `discarded` without composition, shown in "Wersje" with who
and when, its letter never reused; discarding the last version of a formula without an approved
version removes the formula and reserves its number for ever. Three mock endpoints, three new
history events, one rules module `domain/draft.ts` shared by the mock and the screens
(research.md R1–R8).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (page, states, confirm-dialog and navigation blocks;
Button, Dialog, AlertDialog, Field, Input, Alert, StatusBadge, Table, toast; core-managed), Zod 4,
MSW 3 – no new dependency

**Storage**: the mock's in-memory store until a reload (as in US-03…US-06), plus the reserved
numbers

**Testing**: Vitest 5 with Testing Library (unit, mock and feature), Playwright 1.65 with axe and
`checkState` (end-to-end, light and dark); region baselines rendered locally in the pinned
container (amd64 with Rosetta, two identical runs), changed page baselines from one CI run of
`react.yml` (`npm run e2e:accept`)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: every action answers before the next one

**Constraints**: catalogue, tokens and e2e gates (`e2e/state.ts`) are core-managed and unchanged;
features do not import each other; no contract before P3; sample data and dates do not change;
the e2e clock stays 2026-12-15 (`e2e/session.ts`)

**Scale/Scope**: 3 dialogs (take over, discard, copy), 3 actions, 1 new version state, 3 history
events, 3 mock endpoints and a reserved-number check on create; no new screen

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/34-copy-take-over-discard`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ domain model: BR-12 extended, BR-26 added, lifecycle `draft → discarded` and take-over; glossary: "discarded variant", "take over"; the roadmap marks US-06 done and US-09 in progress |
| III. Stable identifiers | ✓ cites FR-22, FR-23, FR-24 → FR-35 (CR-004), FR-06, FR-20, FR-31, FR-32, FR-34, NFR-01…NFR-03, BR-09…BR-12, BR-14, BR-25, BR-26 |
| IV. Sources are evidence | ✓ no change to `docs/sources/` or to sample data and dates |
| V. Stages and gates | ✓ US-09 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, `e2e/state.ts` or scripts |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish (names never declined, research R4) |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/034-copy-take-over-discard/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
web/src/
├── domain/formula.ts (+ .test.ts)        # state discarded and its refinements; version choice skips it (R1, R6)
├── domain/approval.ts                    # events taken-over, discarded, copied (R3)
├── domain/draft.ts (+ .test.ts)          # mayTakeOver, mayDiscard, mayCopy, discardsFormula, reservedRefusal (R2, R4, R5)
├── api/formulas.ts                       # takeOverVersion, discardVersion, copyVersion
├── mocks/store.ts                        # reservedNumbers (R2)
├── mocks/handlers/drafts.ts (+ .test.ts) # the three endpoints (R5)
├── mocks/handlers/formulas.ts (+ .test.ts) # reserved number on create; discarded skipped where open variants are read
├── features/formulas/useApproval.tsx, Approval.tsx # "Przejmij wariant", "Odrzuć wariant" and their dialogs (R7)
├── features/formulas/CopyDialog.tsx      # "Kopiuj recepturę" (R7)
├── features/formulas/VersionsTable.tsx   # the discarded row, "Kopiuj recepturę" (R6, R7)
├── features/formulas/History.tsx, labels.ts # the new events, "(odrzucony)" (R3, R4)
├── features/formulas/versions.ts, ComparisonPage.tsx, Composition.tsx, FormulaPage.tsx # skip discarded (R6); after a formula discard, the list
├── features/formulas/NewFormulaPage.tsx  # reserved number message at the field
└── features/**/*.test.tsx
web/e2e/
└── formula-drafts.spec.ts                # stories 1–3 with checkState region captures (R8)
```

**Structure Decision**: the react stack layout of `docs/structure.md`; the actions live in the
formulas feature; their rules live in `domain/draft.ts` so the mock and the screens judge alike.

## Complexity Tracking

No departure from the UX standard or the catalogue is planned.

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/`; no feature imports another.
- **Schemas**: `domain/formula.ts` (state `discarded`), `domain/approval.ts` (events),
  `domain/draft.ts` (rules; FR-22…FR-24, BR-12, BR-26).
- **API and mocks**: three `POST` version actions (take-over, discard, copy) in
  `mocks/handlers/drafts.ts`; `POST /api/formulas` checks reserved numbers. No `contracts/` (P1).
- **Components and tokens**: `Dialog`, `ConfirmDialog`/`AlertDialog`, `Field`, `Input`, `Button`,
  `Alert`, `StatusBadge`, `Table`, toasts; theme classes only.
- **Tests**: unit – rules of take-over, discard, copy, formula discard, refusal text, version
  choice skipping discarded; mock – the three endpoints with their refusals, the reserved number
  on create and copy, the letter after a discard; feature – actions offered per role and state,
  dialogs, discarded row, history entries, navigation after a formula discard; end-to-end –
  `formula-drafts.spec.ts` with `checkState` on the new states.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
