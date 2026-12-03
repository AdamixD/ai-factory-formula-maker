# Implementation Plan: Walking skeleton – sign-in, role-based navigation and the formula list on mocks

**Branch**: `feat/6-walking-skeleton` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/006-walking-skeleton/spec.md`

## Summary

The first prototype story (US-01, #6): replace the template's reference pages with the
product's skeleton in `web/` – a sign-in screen that picks one of seven sample people, the
app shell in Polish with a menu built from the person's rights (FR-20), the formula list with
the version in force and the version in progress, search and filters (FR-05, FR-21, FR-25),
"Szczegóły receptury" with the version history, and "Ekran w przygotowaniu" for the raw
materials and the ingredient dictionary. Everything runs on MSW mocks with schemas in
`src/domain/` (research.md R1–R8).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (blocks and components, core-managed), TanStack Router through the navigation block, Zod 4, MSW 3 – no new dependency

**Storage**: none; mocks in memory, the mock session in `sessionStorage`

**Testing**: Vitest 5 with Testing Library (unit and feature), Playwright 1.65 with axe and `checkState` (end-to-end, light and dark)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: list of 8 formulas in client mode (≤ 1,000 rows, UX-TABLE-05)

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; the catalogue showcase baselines must stay valid (R4); no contract before P3

**Scale/Scope**: 5 roles, 7 people, 8 formulas; 5 screens (sign-in, list, details, two placeholders)

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/6-walking-skeleton`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ `docs/structure.md` gains `src/lib/` and the product's pages replace the reference application; roadmap updated by `af-roadmap` after merge |
| III. Stable identifiers | ✓ cites FR-05, FR-20, FR-21, FR-25, NFR-01, US-01 |
| IV. Sources are evidence | ✓ sample data cites SRC-02/03/04/06@v1; no change to `docs/sources/` |
| V. Stages and gates | ✓ US-01 is the `ready` Now item of P1 |
| VI. One API canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, e2e gates, scripts; the showcase keeps its shell (R4) |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish (UI translation) |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/006-walking-skeleton/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

No `contracts/` (stage P1, af-prototype).

### Source Code

```text
web/src/
├── domain/user.ts, domain/formula.ts            # schemas, roles, rights
├── api/session.ts, api/formulas.ts              # client calls parsed with the schemas
├── lib/session.tsx, lib/session-context.ts      # SessionProvider; useSession and the context
├── lib/roles.ts                                 # Polish role names
├── mocks/data/users.ts, mocks/data/formulas.ts  # sample people and formulas
├── mocks/handlers/session.ts, mocks/handlers/formulas.ts, mocks/handlers.ts, mocks/scenario.ts
├── features/sign-in/SignInPage.tsx
├── features/formulas/FormulasPage.tsx, FormulaPage.tsx, labels.ts, search.ts, columns.tsx, cells.tsx
├── features/placeholder/InPreparationPage.tsx, NoAccess.tsx
├── app/App.tsx (locale, SessionProvider), app/routes.tsx, app/ProductShell.tsx,
│   app/screens.ts (screens and their rights), app/showcase.ts (locale by address),
│   app/ReferenceShell.tsx, app/CatalogueShowcase.tsx (unchanged), app/shell.test.tsx
└── test/setup.ts, test/render.tsx (signed-in helper)
web/e2e/
├── session.ts (sign-in helper), scenario.ts
├── sign-in.spec.ts, formulas.spec.ts, formula.spec.ts, navigation.spec.ts
├── shell.spec.ts, states.spec.ts, motion.spec.ts, check-state.spec.ts (moved to the product's pages)
└── catalogue.spec.ts (unchanged)
```

Removed: `features/tasks|activity|settings`, `domain/task|activity|settings.ts`,
`api/tasks|activity|settings.ts`, `mocks/handlers/tasks|activity|settings.ts`,
`mocks/data/seed.ts`, `e2e/tasks|activity|settings|new-task.spec.ts`, `e2e/table.ts` if unused,
and their baselines.

**Structure Decision**: the react stack layout of `docs/structure.md`; one feature directory
per screen group (sign-in, formulas, placeholder); the session is shared code in `src/lib/`.

## Complexity Tracking

| Violation | Why Needed | Simpler Alternative Rejected Because |
|-----------|------------|-------------------------------------|
| A second shell (`ReferenceShell`) for `/catalogue` | core's showcase baselines capture the template shell (R4) | changing the baselines is forbidden; a `test.fixme` would hide a gate |

## Stack react (`web/`)

- **Feature directory**: `web/src/features/sign-in/` (start screen and person picker),
  `web/src/features/formulas/` (list and details), `web/src/features/placeholder/`
  ("Ekran w przygotowaniu", "Brak dostępu"). No feature imports another; `app/routes.tsx`
  composes them.
- **Schemas**: `domain/user.ts` (User, Role, rights table – FR-20, spec Clarifications);
  `domain/formula.ts` (Formula, FormulaVersion, FormulaSummary – FR-05, FR-21, FR-25,
  docs/domain-model.md lifecycle).
- **API and mocks**: `api/session.ts` (`listUsers`, `signIn`, `me`, `signOut`),
  `api/formulas.ts` (`listFormulas`, `getFormula`); handlers `mocks/handlers/session.ts` and
  `mocks/handlers/formulas.ts` with the session in `sessionStorage` and role filtering;
  scenarios for `formulas`, `formula`, `users`, `session`. No `specs/006-walking-skeleton/contracts/`, no
  `contracts/openapi.yaml` (P1).
- **Components and tokens**: `AppShell`, `PageContainer`, `PageHeader`, `PageSection`,
  `DataTable` with `textColumn`, `dateColumn`, `statusColumn`, `StatusBadge`, states block,
  `Card`, `Button`, `Avatar`, `DropdownMenu`, `Badge`, `Table` for the version history,
  lucide icons; theme classes only.
- **Tests**: unit – rights table, summary derivation, mock role filtering; feature – sign-in,
  list per role, details, guards (`renderApp` signed in); end-to-end – one spec per user
  story (sign-in and navigation, list with search and filters, details) with `checkState` on
  every state, plus the moved shell, states, motion and check-state specs.
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`,
  `npm run e2e` in `web/` (CI `Web`); catalogue screenshots compared locally before and after
  (R4).
