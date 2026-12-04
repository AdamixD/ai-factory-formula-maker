# Implementation Plan: Version approval

**Branch**: `feat/20-version-approval` | **Date**: 2026-12-04 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/020-version-approval/spec.md`

## Summary

The sixth prototype story (US-05, #20): a section "Zatwierdzanie" above "Skład" lets the author
submit and withdraw a draft, a reviewer who has not edited it approve it (acknowledging each
warning) or return it with a comment, and the head of R&D decide deviations from internal limits
that the author requests in the limit table. The rules (who may act, what blocks approval, when a
deviation lapses) are pure domain functions shared by the mock and the screens; each version
carries its editors, deviations and history; approval records applied limits and supersedes the
previous approved version (research.md R1–R7).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (page, states and confirm-dialog blocks; Table, Button,
Alert, Dialog, Checkbox, Textarea, Field, StatusBadge; core-managed), Zod 4, MSW 3 – no new
dependency

**Storage**: the mock's in-memory store until a reload (as in US-03, US-04)

**Testing**: Vitest 5 with Testing Library (unit and feature), Playwright 1.65 with axe and
`checkState` (end-to-end, light and dark); region baselines rendered locally in the pinned
container (`npm run e2e:update`, amd64 with Rosetta), changed page baselines taken from CI
(`npm run e2e:accept`)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: every action answers before the next one; up to about 30 lines and 15
ingredients per version

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; features do not
import each other; no contract before P3

**Scale/Scope**: 1 new section and 3 dialogs on the formula page, 1 history table, the limit
table's deviation cells, 1 badge and 1 filter on the formula list; 6 new mock endpoints

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/20-version-approval`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ glossary and domain model define approval, deviation, warning acknowledgement, applied limit; the domain model gains the lapse of a deviation, a new request after a rejection or lapse, and four eyes for deviation decisions (BR-07, BR-09); `docs/structure.md` unchanged; the roadmap marks US-05 in progress |
| III. Stable identifiers | ✓ cites FR-12…FR-15, FR-29, FR-32, FR-05, FR-20, NFR-01…NFR-03, BR-01, BR-04, BR-06…BR-11, BR-16 |
| IV. Sources are evidence | ✓ reconstructed sample history marked as such in the data files; no change to `docs/sources/` |
| V. Stages and gates | ✓ US-05 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, e2e gates or scripts |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/020-version-approval/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Source Code

```text
web/src/
├── domain/approval.ts (+ .test.ts)        # events, deviations, acknowledgements; who may act, blocks, lapse (R1–R3)
├── domain/formula.ts                      # version: editors, deviations, history; summary: deviationPending (R4)
├── domain/user.ts                         # rights formulas.review, deviations.decide (R5)
├── api/formulas.ts                        # submit, withdraw, approve, return, request/accept/reject deviation
├── lib/approval-terms.ts                  # the refusal texts shared by the mock and the screens
├── mocks/data/formulas.ts                 # reconstructed history of ŻM-04 v2, ML-09 v2, approvals, KR-15 deviation (R7)
├── mocks/store.ts                         # applied limits now; changing the versions of a formula
├── mocks/handlers/formulas.ts             # `withEditor`: editors on every composition and product type change
├── mocks/handlers/approval.ts (+ .test.ts)# the approval endpoints and their refusals (R6)
├── features/formulas/Approval.tsx         # the section "Zatwierdzanie"
├── features/formulas/ApproveDialog.tsx    # warning acknowledgements
├── features/formulas/CommentDialog.tsx    # return, deviation request and rejection
├── features/formulas/History.tsx          # the chosen version's history
├── features/formulas/LimitTable.tsx       # the deviation cell of a row
├── features/formulas/FormulaPage.tsx      # the sections in order: Zatwierdzanie, Skład, Partia, Wersje, Historia
├── features/formulas/useApproval.tsx      # the actions, their dialogs and refusals
├── features/formulas/columns.tsx, cells.tsx # badge and filter value "Odstępstwo do decyzji" of "W toku" (R8)
└── features/formulas/*.test.tsx
web/e2e/
└── formula-approval.spec.ts               # stories 1–3
```

**Structure Decision**: the react stack layout of `docs/structure.md`; approval lives in the
formulas feature because it acts on the version the page shows; its rules live in `domain/` so the
mock and the screens judge alike.

## Complexity Tracking

| Departure | Why | Simpler alternative rejected because |
|---|---|---|
| `Table` instead of `DataTable` for the history (UX-TABLE-01) | a short chronological record of one version, never searched or paged | the data table's search and paging add nothing to a list of a few events |

## Stack react (`web/`)

- **Feature directory**: `web/src/features/formulas/`; no feature imports another.
- **Schemas**: `domain/approval.ts` (FR-12…FR-15, FR-29; BR-01, BR-06…BR-09), `domain/formula.ts`.
- **API and mocks**: six POST endpoints under `/api/formulas/:number/versions/:version/`, each
  answering the formula (R6). No `contracts/` (P1).
- **Components and tokens**: `PageSection`, `Table`, `Button`, `Alert`, `Dialog`, `Checkbox`,
  `Textarea`, `Field`, `StatusBadge`, `ConfirmDialog`; theme classes only.
- **Tests**: unit – `approval.ts` (tolerance bounds, who may act, legal and internal blocks,
  lapse up and not down, acknowledgements); mock – every endpoint and refusal; feature – the
  section per role and state, the dialogs, the deviation cells, the badge and filter; end-to-end
  – `formula-approval.spec.ts` with `checkState` on the section, the dialogs and the history.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
