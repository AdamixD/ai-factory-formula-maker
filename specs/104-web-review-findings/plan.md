# Implementation Plan: The prototype's deferred review findings before P5

**Branch**: `refactor/104-web-review-findings` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/104-web-review-findings/spec.md`

## Summary

Three small tidy-ups in `web/` close #104 R4-1…R4-3 without changing a screen, a text or an end-to-end baseline (spec FR-001–FR-004). R5-1 and R5-2 move to T-04 in `docs/roadmap.md`, outside this change (spec Clarifications). Decisions are in [research.md](research.md); the checks are in [quickstart.md](quickstart.md).

## Technical Context

**Language/Version**: TypeScript (React, Vite)
**Primary Dependencies**: React, zod, Playwright, Vitest (docs/tech.md)
**Storage**: N/A (the prototype runs on mocks)
**Testing**: Vitest unit tests; Playwright end-to-end tests with the existing baselines
**Target Platform**: browser
**Project Type**: web client (`web/`)
**Performance Goals**: none affected
**Constraints**: no screenshot baseline may change; the disk is tight, so the end-to-end run uses `--workers=2` and no container
**Scale/Scope**: nine files in `web/` (ten with the limit form's test, review R1-1)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | branch `refactor/104-web-review-findings` from `develop`; spec, plan, tasks; Sources filled | pass |
| II. Specs Are History | no behaviour changes, so no `docs/` file changes here; the T-04 move is a roadmap change of its own | pass |
| III. Stable Identifiers | no new or changed ID; the comment lists keep their IDs, only their order changes | pass |
| IV. Sources Are Evidence | no source material used | pass |
| V. Stages and Gates | closes findings of the gate `deferred-findings` (P4 → P5) | pass |
| VI. One API Canon | no contract change | pass |
| VII. Core-Managed and Local Layers | no managed file changed (`web/src/components/ui/` untouched) | pass |
| VIII. Decisions Recorded | the R5 move is the PO proxy's decision (spec Clarifications); English | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/104-web-review-findings/
├── plan.md
├── research.md          # R1–R3
├── quickstart.md
├── checklists/requirements.md
├── review.md            # af-code-review
└── tasks.md
```

No `data-model.md` and no `contracts/`: neither changes.

### Source Code (repository root)

```text
web/e2e/formula-editor.spec.ts                      # R4-1: closeToasts(page)
web/src/domain/formula.ts                           # R4-2: FR order
web/src/domain/formula.test.ts                      # R4-2
web/src/mocks/handlers/formulas.ts                  # R4-2
web/src/features/formulas/Composition.tsx           # R4-2 (comment only)
web/src/features/formulas/LimitCheck.test.tsx       # R4-2
web/src/lib/approval-terms.ts                       # R4-3: both helpers out; imports decimalOfThousandths
web/src/lib/limit-terms.ts                          # R4-3: decimalOfShare and decimalOfThousandths in
web/src/features/ingredients/LimitForm.tsx          # R4-3: new import
web/src/features/ingredients/LimitForm.test.tsx     # the pre-filled share "0,800" (review R1-1)
```

**Structure Decision**: the existing `lib/` modules of the prototype's words (docs/structure.md); no new module.

## Complexity Tracking

None.

## Stack react (`web/`)

- **Screens**: unchanged; `Composition.tsx` changes only a comment, and `LimitForm.tsx` only an import.
- **Domain and lib**: `decimalOfShare` and `decimalOfThousandths` move to `lib/limit-terms.ts` (research R3).
- **Tests**: the end-to-end test of the formula editor uses its helper (research R1); the unit and end-to-end tests stay green with unchanged baselines.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test -- --maxWorkers=2`, `npx playwright test --workers=2` in `web/`.

## Stack fastapi (`api/`)

Not affected – the change is inside `web/`.
