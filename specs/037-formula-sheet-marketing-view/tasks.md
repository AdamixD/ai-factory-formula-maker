---
description: "Tasks of 037 formula sheet preview and marketing view"
---

# Tasks: Formula sheet preview and marketing view

**Input**: `specs/037-formula-sheet-marketing-view/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/` unless named otherwise.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Confirm `npm run lint`, `npm run typecheck` and `npm test` pass in `web/` on the branch before changes

---

## Phase 2: Foundational

- [X] T002 [P] `src/domain/inci.ts` (data-model.md INCI list; research.md R4): `inciTotals`, `inciListOf`; `src/domain/limit-check.ts` `checkLimits` uses `inciTotals`; unit tests in `src/domain/inci.test.ts` (same INCI summed, q.s. water computed, ties by name, KN-07 v2 order)
- [X] T003 [P] `src/domain/sheet.ts` (data-model.md Formula sheet; research.md R2, R3): `mayHaveSheet`, `supersededBy`, `sheetOf` with masses from `batchOf`; unit tests in `src/domain/sheet.test.ts` (KN-07 v2 at 250 kg equals `batchOf`, KN-07 v1 superseded by v2 on 2026-07-10, KR-15 accepted deviation, no sheet for draft, submitted, not selected or discarded)
- [X] T004 Move `SizeField` from `src/features/formulas/Batch.tsx` to `src/features/formulas/BatchSize.tsx` and `massText` to `labels.ts` (a component file exports only components; research.md R6) without a visible change; `src/features/formulas/Batch.test.tsx` stays green

**Checkpoint**: the rules exist and "Partia" is unchanged.

---

## Phase 3: User Story 1 – Preview and print the formula sheet (Priority: P1) 🎯 MVP

**Goal**: the sheet of an approved version for a batch size, printed with the browser.

**Independent Test**: spec.md US-1 (Anna Kowal, KN-07 v2 at 250 kg).

- [X] T005 [US1] `sheetSearch` in `src/features/formulas/search.ts` (version, batch) and the route `/formulas/$number/sheet` (title "Karta receptury", `RequireRight` `formulas.viewWork`) in `src/app/routes.tsx` in the product's shell (research.md R1; review round 1); tested in `src/features/formulas/SheetPage.test.tsx`
- [X] T006 [US1] `src/features/formulas/SheetPage.tsx` (spec FR-002…FR-005, FR-007, FR-008; research.md R1, R7): settings (back to the formula, `SizeField`, "Drukuj" calling `window.print`) and the note "Podgląd. W wersji docelowej plik PDF przygotuje serwis raportów."; the sheet in a `Card` and its print copy in a portal, with `#root` hidden in print (header, phases with INCI, % w/w and masses, totals, accepted deviations, "Zatwierdzenie: …", "Podpis"); loading and failure states with a retry; feature tests in `src/features/formulas/SheetPage.test.tsx`
- [X] T007 [US1] "Karta receptury" in `src/features/formulas/Batch.tsx` with the chosen version and batch from `FormulaPage.tsx` (research.md R6); feature tests in `src/features/formulas/Batch.test.tsx`

---

## Phase 4: User Story 2 – No sheet for anything but an approved version (Priority: P1)

**Goal**: superseded versions say so, versions at work have none, marketing has none.

**Independent Test**: spec.md US-2 (KN-07 v1, KN-07 v3 A, Julia Bąk on the sheet's address).

- [X] T008 [US2] `SheetPage.tsx`: the superseded header "Wersja nieobowiązująca – zastąpiona przez v2 10 lip 2026" (printed); a version that is not approved, missing or absent from a formula without an approved version → an empty state "Kartę receptury można przygotować tylko dla zatwierdzonej wersji" with a link back; the letter of an approved version in the address (`?version=v2B`) is that version, and no version means the one in force; an unknown formula → not found (spec FR-006, FR-009, Edge Cases); feature tests in `SheetPage.test.tsx`
- [X] T009 [US2] `Batch.tsx`: the note "Kartę receptury można przygotować tylko dla zatwierdzonej wersji" instead of the action for any other chosen version (spec FR-001); feature tests in `Batch.test.tsx`; marketing's "Brak dostępu" on the sheet address in `SheetPage.test.tsx`

---

## Phase 5: User Story 3 – Marketing sees the INCI list (Priority: P2)

**Goal**: "Skład INCI" with "Kopiuj" for marketing.

**Independent Test**: spec.md US-3 (Julia Bąk on KN-07).

- [X] T010 [US3] Mock `GET /api/formulas/:number/versions/:version/inci` in `src/mocks/handlers/formulas.ts` (data-model.md Mock endpoint) and `getInciList` in `src/api/formulas.ts`; tests in `src/mocks/handlers/formulas.test.ts` (marketing and technologist get the list of v2; 404 for v3 A and an unknown version; 401 without a session; no share in the answer)
- [X] T011 [US3] `src/features/formulas/InciList.tsx` and the first section "Skład INCI" of `FormulaPage.tsx` for users without `formulas.viewWork` (spec FR-010…FR-012; research.md R5): the line, "Wersja nieobowiązująca" for a superseded version, "Kopiuj" with its success toast and, on failure, an inline `Alert` reset per version, loading and failure; feature tests in `src/features/formulas/InciList.test.tsx` (no section for the other roles included)

---

## Phase 6: Polish and cross-cutting

- [X] T012 `e2e/formula-sheet.spec.ts` (research.md R8): US-1…US-3 with `checkState` region captures of the new states (sheet of KN-07 v2 at 250 kg, the page's settings with "Drukuj" and the note and with an invalid batch size, KR-15 deviation, KN-07 v1 superseded, the sheet refused for v3 A, the sheet of an unknown formula, "Partia" with the sheet action, marketing's "Skład INCI" of v2, after a failed copy and of v1, the sheet not for marketing) and the print media check (`#root` hidden, the print copy shown); region baselines rendered twice in the container (the first load of `e2e/formula-batch.spec.ts` waits 15 s, as other specs do, so it passes in the emulated container)
- [X] T013 Run the whole end-to-end suite in the container, list the existing captures that change and send the list to the product owner before the CI wave; then one CI wave of `react.yml` for the page baselines (`npm run e2e:accept`) and review every diff
- [X] T014 Run quickstart.md; `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` in `web/`; `docs/` checks from AGENTS.md

---

## Dependencies & execution order

- Phase 2 before every story; T003 and T004 before T006–T009; T002 before T010–T011.
- US-1 (T005–T007) before US-2 (T008–T009), which extends the same page and section.
- US-3 (T010–T011) depends only on T002.
- T012–T014 after the stories.

## Parallel examples

- T002 and T003 (different files); T010 beside T005–T009.

## Implementation strategy

MVP is US-1 (the sheet of an approved version); then US-2 (refusals and the superseded header) and
US-3 (marketing); one end-to-end file and one baseline wave at the end.
