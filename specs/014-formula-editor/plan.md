# Implementation Plan: Formula editor – create a formula, phases, lines, live total and water q.s.

**Branch**: `feat/14-formula-editor` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/014-formula-editor/spec.md`

## Summary

The third prototype story (US-03, #14): technologists create a formula ("Nowa receptura") and
the author of a draft builds its composition in the "Skład" section of the formula page –
phases A–E with descriptions, lines of active raw materials with 3-decimal shares in the order
of adding, one water line as q.s. – with the total recomputed after every change against
100.00 % ±0.01 %. Everyone else reads the composition of any version; inactive raw materials are
marked and warned about (FR-04). Everything runs on MSW mocks; shares are summed in integer
thousandths by a pure domain function (research.md R1–R9). The catalogue's usage now comes from
the formula lines.

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (FormPage, page, states and data-table blocks; Table, Dialog, DropdownMenu, Field, Input, InputGroup, RadioGroup, Select, Checkbox, ScrollArea, Alert, Badge, toast; core-managed), Zod 4, MSW 3 – no new dependency

**Storage**: none; one in-memory mock store (reset on reload), the mock session in `sessionStorage`

**Testing**: Vitest 5 with Testing Library (unit and feature), Playwright 1.65 with axe and `checkState` (end-to-end, light and dark)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: a composition of up to about 30 lines; the total updates before the next action (SC-003)

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; features do not import each other; no contract before P3

**Scale/Scope**: 1 new form page (new formula), 1 new section (composition) with 2 dialogs (line, phase description), 8 formulas × 12 versions of sample compositions

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/14-formula-editor`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ BR-24 added to `docs/domain-model.md` on this branch; `docs/structure.md` gains the store and the composition files; the roadmap marks US-03 in progress |
| III. Stable identifiers | ✓ cites FR-04, FR-06, FR-07, FR-08, FR-09, FR-12, FR-20, NFR-01, NFR-02, BR-01, BR-02, BR-03, BR-12, BR-13, BR-14, BR-24 |
| IV. Sources are evidence | ✓ KN-07 v3 is SRC-06@v1 rows 3–16 unchanged; v1/v2 marked reconstructed; no change to `docs/sources/` |
| V. Stages and gates | ✓ US-03 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, e2e gates, scripts; three gaps reported to core (research R7) |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/014-formula-editor/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

No `contracts/` (stage P1, af-prototype).

### Source Code

```text
web/src/
├── domain/composition.ts (+ .test.ts)     # Phase, Line, Composition, inputs, totalOf, nextLetter, thousandths
├── domain/formula.ts (+ .test.ts)         # FormulaInputSchema (number in capitals)
├── domain/user.ts (+ .test.ts)            # right formulas.edit
├── api/formulas.ts                        # createFormula, getComposition, phase and line changes
├── mocks/store.ts                         # formulas, compositions, raw materials, ingredients; resetStore
├── mocks/data/compositions.ts             # sample compositions (research R8); replaces usage.ts
├── mocks/handlers/formulas.ts (+ .test.ts) # create, composition and its changes
├── mocks/handlers/catalogue.ts            # usage from the lines, state from the store
├── features/formulas/FormulaPage.tsx      # "Skład" before "Wersje", version from the address
├── features/formulas/Composition.tsx      # the section: version select, warning, table, total, actions
├── features/formulas/CompositionTable.tsx, Total.tsx, LineDialog.tsx, PhaseDialog.tsx,
│   FieldMessage.tsx and dialog-form.tsx (errors, summary and discard question of the dialogs),
│   RawMaterialPicker.tsx, useComposition.ts, NewFormulaPage.tsx, FormulasPage.tsx (action),
│   search.ts (formula page search), labels.ts (+ feature tests)
├── app/routes.tsx                         # /formulas/new, ?version= on /formulas/$number
└── test/setup.ts                          # resets the mock store (resetStore) after each test
web/e2e/
├── scenario.ts (composition endpoint), formula-editor.spec.ts, formula-new.spec.ts
└── formula.spec.ts, formulas.spec.ts (the new section and action)
```

**Structure Decision**: the react stack layout of `docs/structure.md`; the editor lives in the
formulas feature (it is part of the formula page); the line dialog reads active raw materials
through `api/raw-materials.ts`, not through the raw-materials feature.

## Complexity Tracking

| Departure | Why | Simpler alternative rejected because |
|---|---|---|
| `Table` instead of `DataTable` for the composition (UX-TABLE-01) | a composition is a grouped document with phase rows and a total, never searched, filtered or paged | the data table has no row groups or footer; requested from core (research R7) |
| Dialog forms built from `Field` components instead of `FormPage` | the product owner chose editing in the "Skład" section of the formula page | a form page per line would leave the formula page for every change; a dialog form is requested from core |

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/`; it does not import another feature;
  `app/routes.tsx` composes the new route with `RequireRight right="formulas.edit"`.
- **Schemas**: `domain/composition.ts` (FR-07, FR-08, FR-09; BR-01, BR-02, BR-03, BR-13,
  BR-24), `domain/formula.ts` (FR-06, BR-12), `domain/user.ts` (FR-20).
- **API and mocks**: `api/formulas.ts` (`createFormula`, `getComposition`, `addPhase`,
  `describePhase`, `removePhase`, `addLine`, `changeLine`, `removeLine`, `moveLine`);
  `mocks/handlers/formulas.ts` with rights, validation and the rules of data-model.md;
  `mocks/store.ts` shared with `handlers/catalogue.ts`; scenario `composition`. No
  `specs/014-formula-editor/contracts/`, no `contracts/openapi.yaml` (P1).
- **Components and tokens**: `PageContainer`, `PageHeader`, `PageSection(s)`, `FormPage`,
  `FormSection`, `FormInput`, `FormRadioGroup`; `Table`, `Dialog`, `DropdownMenu`, `Field`,
  `Input`, `InputGroup`, `RadioGroup`, `Select`, `Checkbox`, `ScrollArea`, `Alert`, `Button`,
  `ButtonLink`, `StatusBadge`, `toast`; states block; lucide icons; theme classes only.
- **Tests**: unit – `totalOf` (boundaries 99.990/100.010, 99.989, overflow, no lines, q.s. at
  0), thousandths, `nextLetter`, input schemas, formula number normalisation, mock rules
  (rights, author, state, duplicate number, BR-24, q.s. rules, inactive, last phase, moves,
  changedAt, usage from lines); feature – composition per role, total states, line dialog
  errors, new formula form; end-to-end – one spec per page (formula editor stories 1, 2, 4, 5;
  new formula story 3) with `checkState` on every state (composition, total states, dialogs
  with errors, warning, read-only, loading and error).
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
