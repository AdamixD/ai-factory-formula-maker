---
description: "Tasks of 006 walking skeleton"
---

# Tasks: Walking skeleton – sign-in, role-based navigation and the formula list on mocks

**Input**: `specs/006-walking-skeleton/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per user story ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Install dependencies from the lockfile (`npm ci` in `web/`) and record screenshots of `/catalogue` at rest in light and dark mode on `develop` as the local reference for R4 (scratch directory, not committed)
- [X] T002 Remove the reference application: `src/features/tasks|activity|settings`, `src/domain/task|activity|settings.ts`, `src/api/tasks|activity|settings.ts`, `src/mocks/handlers/tasks|activity|settings.ts`, `src/mocks/data/seed.ts`, `e2e/tasks|activity|settings|new-task.spec.ts` and their baselines in `e2e/__screenshots__/`; update `src/mocks/handlers.ts` and `src/test/setup.ts`

---

## Phase 2: Foundational

- [X] T003 [P] User schema, roles and rights table `can(role, right)` in `src/domain/user.ts` (data-model.md User.id, User.initials, User.role and the rights table) with unit tests in `src/domain/user.test.ts`
- [X] T004 [P] Formula schemas in `src/domain/formula.ts` (data-model.md Formula.number, Formula.name, Formula.productType, Formula.versions, FormulaVersion.version, FormulaVersion.state, FormulaVersion.author, FormulaVersion.createdAt, FormulaVersion.changedAt, FormulaVersion.deviationAccepted, FormulaVersion.notCompliant, FormulaVersion.approver, FormulaVersion.approvedAt, FormulaSummary.current, FormulaSummary.inProgress, FormulaSummary.author, FormulaSummary.changedAt) and `summaryOf(formula)` with unit tests in `src/domain/formula.test.ts` (version in force, version in progress, author and last change per data-model.md)
- [X] T005 [P] Sample people in `src/mocks/data/users.ts` and sample formulas in `src/mocks/data/formulas.ts` (data-model.md › Sample formulas), each parsed with the domain schemas
- [X] T006 Session mock in `src/mocks/handlers/session.ts` (`GET /api/users`, `POST /api/session`, `GET /api/me`, `DELETE /api/session`, session in `sessionStorage` key `mock-session`) and scenarios `users`, `session`, `formulas`, `formula` in `src/mocks/scenario.ts`; register in `src/mocks/handlers.ts`; reset in `src/test/setup.ts`
- [X] T007 API client `src/api/session.ts` (`listUsers`, `signIn`, `me`, `signOut`) parsing with `domain/user.ts`
- [X] T008 `SessionProvider` in `src/lib/session.tsx` and `useSession` in `src/lib/session-context.ts` (loads `/api/me`, `signIn`, `signOut`; the quick switch signs in another person through `signIn`)
- [X] T009 Polish locale and `SessionProvider` in `src/app/App.tsx`; `renderApp(path, { as })` signing a sample person in for feature tests in `src/test/render.tsx`
- [X] T010 `ReferenceShell` in `src/app/ReferenceShell.tsx` (template shell in English for `/catalogue`, research.md R4) and the route tree skeleton in `src/app/routes.tsx`: root, `/sign-in`, `/catalogue` in the reference shell, pathless `app` layout

**Checkpoint**: the app starts on mocks; `/catalogue` renders as before.

---

## Phase 3: User Story 1 – Sign in and see the formulas of my role (P1) 🎯 MVP

**Goal**: start screen, person picker, the list per role. **Independent test**: spec US1.

- [X] T011 [P] [US1] Formulas mock in `src/mocks/handlers/formulas.ts`: `GET /api/formulas` (summaries for the signed-in role; marketing filtered per data-model.md FormulaSummary.inProgress and FormulaSummary.author; 401 without a session) with unit tests in `src/mocks/handlers/formulas.test.ts`
- [X] T012 [P] [US1] API client `src/api/formulas.ts` (`listFormulas`, `getFormula`)
- [X] T013 [US1] Sign-in page in `src/features/sign-in/SignInPage.tsx` ("Zaloguj się", then the person picker; after sign-in to `redirect` or `/formulas`) with a feature test `SignInPage.test.tsx`
- [X] T014 [US1] Product shell in `src/app/ProductShell.tsx`: `AppShell` with the person and role in the account menu of the side panel (review round 2, product owner), "Wyloguj", redirect to `/sign-in` without a session
- [X] T015 [US1] Formula list in `src/features/formulas/FormulasPage.tsx`, `labels.ts`, `columns.tsx`, `search.ts`: columns per role (number, name, product type, Wersja obowiązująca with the compliance flag, W toku, Autor, Ostatnia zmiana; marketing: approval date, no W toku and Autor), sorted by number, empty state; routes in `src/app/routes.tsx`
- [X] T016 [US1] Feature tests in `src/features/formulas/FormulasPage.test.tsx` (technologist sees eight rows with KN-07 v2/v3 and TN-03 "–"; BL-05 flag; marketing sees seven rows without W toku and Autor)
- [X] T017 [US1] End-to-end `e2e/sign-in.spec.ts` (start screen, picker, list as a technologist and as marketing) with `checkState` on every state; helper `e2e/session.ts`

---

## Phase 4: User Story 2 – Navigate by role, switch person, sign out (P1)

**Goal**: menu from rights, placeholders, guards, quick switch. **Independent test**: spec US2.

- [X] T018 [P] [US2] "Ekran w przygotowaniu" and "Brak dostępu" in `src/features/placeholder/InPreparationPage.tsx` and `NoAccess.tsx`
- [X] T019 [US2] Menu from `can()` in `src/app/ProductShell.tsx`; routes `/raw-materials`, `/ingredients` with `RequireRight` in `src/app/routes.tsx`; quick switch keeps the page when allowed, otherwise `/formulas`
- [X] T020 [US2] Feature tests in `src/app/shell.test.tsx` (menu per role, marketing at `/raw-materials` sees "Brak dostępu", switch and sign-out)
- [X] T021 [US2] End-to-end `e2e/navigation.spec.ts` (menu per role, placeholder, no access, quick switch, sign-out) with `checkState`

---

## Phase 5: User Story 3 – Find a formula by search and filters (P2)

**Goal**: search and the three filters in the URL. **Independent test**: spec US3.

- [X] T022 [US3] Search text (number and name) and filters "W toku", "Wersja obowiązująca", "Typ produktu" (marketing without "W toku") in `src/features/formulas/FormulasPage.tsx`, `columns.tsx`, `search.ts`
- [X] T023 [US3] Feature test for filters restored from the address in `src/features/formulas/FormulasPage.test.tsx`
- [X] T024 [US3] End-to-end `e2e/formulas.spec.ts` (search by number and by name, W toku = Przesłana, Niezgodna, the product type chosen in its control, no results with clear, reload keeps the view, an outdated address, reserved characters in the search) with `checkState`

---

## Phase 6: User Story 4 – Details of a formula and its version history (P3)

**Goal**: "Szczegóły receptury". **Independent test**: spec US4.

- [X] T025 [US4] Mock `GET /api/formulas/:number` in `src/mocks/handlers/formulas.ts` (marketing: approved and superseded only, data-model.md FormulaVersion.state; 404 unknown or invisible) with unit tests
- [X] T026 [US4] Page `src/features/formulas/FormulaPage.tsx` (header, versions newest first with state, author, dates, approver, deviation mark; composition "Ekran w przygotowaniu"; loading, error, not found) and route `/formulas/$number`; row link from the list
- [X] T027 [US4] Feature tests `src/features/formulas/FormulaPage.test.tsx` (KN-07 history, KR-15 deviation, marketing history, unknown number)
- [X] T028 [US4] End-to-end `e2e/formula.spec.ts` with `checkState`

---

## Phase 7: Polish and cross-cutting

- [X] T029 Move `e2e/shell.spec.ts`, `e2e/states.spec.ts`, `e2e/motion.spec.ts` (row motion through a filter change on `/formulas`), `e2e/check-state.spec.ts` and `e2e/scenario.ts` to the product's pages; delete `e2e/table.ts` if unused
- [X] T030 Compare `/catalogue` screenshots with the T001 reference (R4); `docs/structure.md` (react stack: `src/lib/`, the product's pages instead of the reference application) and `docs/tech.md` if anything changed
- [X] T031 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` in `web/`; walk through quickstart.md and check that no English text is visible apart from INCI names, product types and codes (SC-006)

## Dependencies

Setup → Foundational → US1 → US2 (needs the shell of T014) → US3 (extends the list of T015) → US4 (needs the list's row link) → Polish. Inside Foundational, T003–T005 run in parallel; T006–T010 follow in order.

## Parallel examples

- Foundational: T003, T004, T005 together.
- US1: T011 and T012 together, then T013–T017.
- US2: T018 alongside T019.

## Implementation strategy

MVP = Phases 1–3 (sign in, the list per role). Each later story adds to the same screens; the pull request carries all four stories (US-01 is one roadmap item).
