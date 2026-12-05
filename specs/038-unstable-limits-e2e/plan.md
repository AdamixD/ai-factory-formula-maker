# Implementation Plan: Stable acceptance test of the compliance flag after a limit change

**Branch**: `fix/38-unstable-limits-e2e` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/038-unstable-limits-e2e/spec.md`

## Summary

The end-to-end test `web/e2e/formula-limits.spec.ts` "US3: the flag disappears when regulatory
raises the limit back" races the save of the limit: its wait after "Zapisz limit" is satisfied by
the limit form's own heading, so it moves on before the save ends (research R1). The fix changes
only that wait: the test waits for the notice of the saved limit and for the ingredient page's
exact heading, then for the notice to leave (R2). The proof is a local scratch copy of the test
with the save delayed, red before and green after, and 30 runs in a row per colour mode in the
pinned CI Playwright container (R3, quickstart).

## Technical Context

**Language/Version**: TypeScript 5 (web/)

**Primary Dependencies**: Playwright 1.65 (`@playwright/test`), the core state helper `web/e2e/state.ts` (protected), Base UI toast 1.9 (through the catalogue's `web/src/components/ui/toast.tsx`)

**Storage**: N/A

**Testing**: Playwright, projects `light` and `dark`; the pinned container `mcr.microsoft.com/playwright:v1.65.1-noble@sha256:1507cbfc…` (`web/scripts/baselines.mjs`)

**Target Platform**: CI job `Web` of `react.yml` (Linux container)

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: N/A

**Constraints**: no retries, no longer timeouts, no change to the application, to protected files (`e2e/state.ts`, `playwright.config.ts`) or to screenshots

**Scale/Scope**: one test case, one file

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | branch `fix/38-unstable-limits-e2e` from `develop`, spec with `## Sources`, plan, tasks | pass |
| II. Specs history, `docs/` living state | `docs/tech.md` "End-to-end" gains the rule the defect taught (wait for an action's result, not for what is already on the screen) | pass |
| III. Stable identifiers | cites #38, FR-25; no new ID | pass |
| IV. Sources | no source material involved | pass |
| V. Stages and gates | no roadmap change (a bug has no roadmap row, core ADR-0040); the stage stays P1 | pass |
| VI. One API canon | no API, stage P1 | pass |
| VII. Core-managed layers | `e2e/state.ts` and `playwright.config.ts` untouched | pass |
| VIII. English, attributed | commit `fix: #38 …` with `Co-Authored-By` | pass |

Re-check after design: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/038-unstable-limits-e2e/
├── spec.md
├── plan.md
├── research.md
├── quickstart.md
├── checklists/requirements.md
└── tasks.md
```

No `data-model.md` (no data) and no `contracts/` (stage P1, no API change).

### Source Code (repository root)

```text
web/e2e/formula-limits.spec.ts   the wait after "Zapisz limit" in "US3: the flag disappears …"
docs/tech.md                     row "End-to-end": the waiting rule
```

**Structure Decision**: one test file and one documentation row; nothing under `web/src/`.

## Complexity Tracking

No violations.

## Stack react (`web/`)

Not affected in `web/src/` – the change is limited to one end-to-end test in `web/e2e/`; checks
`npm run lint`, `npm run typecheck` and `npm run e2e` in `web/` (CI `Web`).
