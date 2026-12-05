# Implementation Plan: The product owner's fixes of prototype v1 before P3

**Branch**: `feat/46-prototype-fixes-before-p3` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/046-prototype-fixes-before-p3/spec.md`

## Summary

Four small changes to prototype v1, decided at the P2 acceptance (T-03 #46):

1. **FR-36** – the comparison's domain function returns the signed difference of the totals
   (right minus left, thousandths) and counts a different total as a difference; the row
   "Suma % w/w" shows the badge "inna suma +0,020" like "inny udział" (research R1).
2. **#15 R7-1** – the error summary's item (a link-variant button, `whitespace-nowrap` from the
   catalogue's button) wraps its message, so the line dialog's form no longer widens 14 px past the
   card (R2).
3. **#27 R3-3** – a variant's work values are its state plus "deviation" while a request waits,
   so the formula matches "Szkic"/"Przesłana" as well as "Odstępstwo do decyzji" (R3).
4. **#43** – formula-editor US4 waits until no section of the page is loading before it opens the
   phase menu; the page then reaches the same position every run and the page capture "TN-03 without phase B" is the
   same every run (R4).

## Technical Context

**Language/Version**: TypeScript 5 (web/)

**Primary Dependencies**: React 19, the UI catalogue's components (`web/src/components/`), Zod 4, Playwright 1.65 with the core state helper `web/e2e/state.ts` (protected)

**Storage**: N/A (mocks, stage P2)

**Testing**: Vitest (domain), Playwright e2e projects `light` and `dark` in the pinned container

**Target Platform**: browser (desktop, viewport 1280 × 1080 in e2e)

**Project Type**: web application (prototype on mocks)

**Performance Goals**: N/A

**Constraints**: no edit of core-owned files (`e2e/state.ts`, `components/ui/*`, `scripts/`); no retries or longer timeouts as a fix; no API contract (stage P2)

**Scale/Scope**: 4 source files, 2 unit test files, 3 e2e files, their changed baselines, one row of `docs/tech.md`

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | branch `feat/46-prototype-fixes-before-p3` from `develop`, spec with `## Sources`, plan, tasks | pass |
| II. Specs history, `docs/` living state | merged specs untouched (029, 038 only cited); `docs/tech.md` "End-to-end" gains the loading wait rule (#43) | pass |
| III. Stable identifiers | cites FR-36, CR-005, #43, #15, #17, #27, T-03; no new ID | pass |
| IV. Sources | no source material involved | pass |
| V. Stages and gates | T-03 is the ready Now item of E2; the roadmap moves to P3 after the merge (`af-roadmap`) | pass |
| VI. One API canon | no API, stage P2 | pass |
| VII. Core-managed layers | `components/ui/button.tsx` and `e2e/state.ts` untouched: the wrap is set by the product's `FieldMessage.tsx` | pass |
| VIII. English, attributed | commits `feat: #46 …` with `Co-Authored-By` | pass |

Re-check after design: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/046-prototype-fixes-before-p3/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md
```

No `data-model.md` (no entity, field or rule changes: the comparison's totals and a formula's work
values are computed, the domain model is unchanged per CR-005) and no `contracts/` (stage P2).

### Source Code (repository root)

```text
web/src/domain/comparison.ts                  totals.difference; identical needs equal totals (FR-36)
web/src/domain/comparison.test.ts             the different total, both signs
web/src/features/formulas/ComparisonPage.tsx  the badge "inna suma ±x,xxx" in "Suma % w/w"
web/src/features/formulas/FieldMessage.tsx    the summary item wraps (#15 R7-1)
web/src/domain/formula.ts                     workStatesOf: state + deviation (#27 R3-3)
web/src/domain/formula.test.ts                KN-07 with a pending request on v3 A
web/e2e/formula-variants.spec.ts              asserts "inna suma +0,020" / "−0,020"
web/e2e/formula-approval.spec.ts              US3: KN-07 matches "Szkic" with the pending request
web/e2e/formula-editor.spec.ts                US4 waits for the sections (#43); comment of "second q.s. refused"
web/e2e/__screenshots__/…                     changed baselines (research R5)
docs/tech.md                                  row "End-to-end": the loading wait
```

**Structure Decision**: the existing feature `web/src/features/formulas/` and domain modules; no new
file in `web/src/`.

## Complexity Tracking

None.

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/` (`ComparisonPage.tsx`, `FieldMessage.tsx`).
- **Schemas**: no schema change; `Comparison.totals` gains `difference` (a computed value of the
  domain function, FR-36); `FormulaSummary.inProgress.states` keeps its shape and gains values.
- **API and mocks**: unchanged (the summary is computed by `summaryOf`, shared by the mocks).
- **Components and tokens**: the catalogue's `StatusBadge` (tone `info`, as "inny udział") and
  `Button` with theme classes only (`whitespace-normal`, `text-left`, `justify-start`, `shrink`).
- **Tests**: unit tests next to the domain code; e2e assertions in the existing stories' tests,
  each state still ends with `checkState` (axe scan).
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` in
  `web/` (CI `Web`).
