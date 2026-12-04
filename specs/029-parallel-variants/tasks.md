---
description: "Tasks of 029 parallel variants"
---

# Tasks: Parallel variants and the comparison of two variants

**Input**: `specs/029-parallel-variants/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per page ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/` unless named otherwise.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Confirm `npm run lint`, `npm run typecheck` and `npm test` pass in `web/` on the branch before changes

---

## Phase 2: Foundational

- [X] T002 `src/domain/formula.ts` (data-model.md Formula version; research.md R1–R3): `letter`, state `not_selected`, `versionKey`, `versionName`, `variantNote`, `findVersion(formula, key)`; formula refinements (open variants of one number above every approved one, unique keys, letters on open and not-selected versions); unit tests in `src/domain/formula.test.ts`
- [X] T003 [P] `src/domain/approval.ts`: events `created`, `not-selected`, `deviation-expired` (research.md R3); their labels and details in `src/features/formulas/labels.ts` and `src/features/formulas/History.tsx` (with "wariant B" in the caption)
- [X] T004 Version keys through the client `src/api/formulas.ts`, `src/mocks/store.ts` (keys `KN-07/3A`), `src/mocks/handlers/formulas.ts`, `src/mocks/handlers/approval.ts`, `src/features/formulas/search.ts` (`version` a key, empty by default), `versions.ts`, `useComposition.ts`, `Composition.tsx`, `Batch.tsx`, `useApproval.tsx` (research.md R1); a new formula starts at "1A"; existing tests adjusted
- [X] T005 Sample data (research.md R10): letters A for KN-07 v3, ML-09 v2, ŻM-04 v2, TN-03 v1 in `src/mocks/data/formulas.ts` and `compositions.ts`; KN-07 v3 B by Kamil Duda (created 01.12.2026 from v2, submitted 02.12.2026; water 72,250 %, Phenoxyethanol 0,600 %, Sensiva SC 50 0,400 %), marked INVENTED; no sample date moves
- [X] T006 [P] `e2e/session.ts`: `signedInAs` fixes the page clock at 2026-12-15T09:00:00Z with the reason (#27 R3-7; `e2e/state.ts` is core-managed; ai-factory-core#146)

**Checkpoint**: versions are addressed by key and the sample data has variants.

---

## Phase 3: User Story 1 – Start and work on parallel variants (Priority: P1) 🎯 MVP

**Goal**: a technologist starts a variant; several variants live side by side.

**Independent Test**: spec.md US-1 (KN-07 v3 C from v2; TN-03 v1 B from v1 A).

- [X] T007 [US1] `src/domain/variant.ts`: `nextVariant`, `variantSources`, `mayStartVariant` (research.md R4) with unit tests in `src/domain/variant.test.ts` (next number with and without a version in force, next letter after the highest, refusal at Z, sources)
- [X] T008 [US1] Mock `POST /api/formulas/:number/variants` in `src/mocks/handlers/formulas.ts` (copy of phases with new line ids, lines, product type; history `created`; refusals: rights, unknown or not-allowed source, Z) and the client `startVariant`; tests in `src/mocks/handlers/formulas.test.ts`
- [X] T009 [US1] `src/features/formulas/VersionsTable.tsx` (moved out of `FormulaPage.tsx`): names with "wariant B", "Nowy wariant" for technologists and senior technologists with `VariantDialog.tsx` (source fixed or chosen; disabled with the reason at Z); the page shows the new variant; `defaultVersion` of research.md R7 in `versions.ts`; feature tests in `src/features/formulas/Variants.test.tsx`

---

## Phase 4: User Story 2 – Approve one variant, close the others (Priority: P1)

**Goal**: approval closes the other variants as not selected.

**Independent Test**: spec.md US-2 (Anna Kowal approves KN-07 v3 B; v3 A not selected).

- [X] T010 [US2] `closedByApproval` in `src/domain/variant.ts` with tests; the approval endpoint closes the other variants, appends `not-selected` and `deviation-expired` (research.md R5); tests in `src/mocks/handlers/approval.test.ts`
- [X] T011 [US2] `ApproveDialog.tsx`: "Zatwierdzenie zamknie jako niewybrane: …"; `Approval.tsx`: the not-selected notice with the approved variant, approver and date, no actions; feature tests in `src/features/formulas/Approval.test.tsx`

---

## Phase 5: User Story 3 – Compare two versions or variants (Priority: P1)

**Goal**: "Porównanie" of two ticked versions.

**Independent Test**: spec.md US-3 (KN-07 v3 A and v3 B).

- [X] T012 [US3] `src/domain/comparison.ts`: `compareCompositions` (research.md R8) with unit tests in `src/domain/comparison.test.ts` (same phase, other phase, only left, only right, share difference with sign, q.s., identical)
- [X] T013 [US3] Tick boxes (at most two) and "Porównaj" in `VersionsTable.tsx`; `ComparisonPage.tsx` at `/formulas/$number/compare` in `src/app/routes.tsx` (right `formulas.viewWork`; search `left`, `right`), "Zamień strony", "Brak różnic", an unknown version; feature tests in `src/features/formulas/Variants.test.tsx`

---

## Phase 6: User Story 4 – Formula list and page with several variants (Priority: P2)

**Goal**: the list's "W toku" summarises the variants.

**Independent Test**: spec.md US-4 (KN-07 "v3: 2 warianty"; filter "Szkic" lists KN-07).

- [X] T014 [US4] `summaryOf` (research.md R6) in `src/domain/formula.ts` with tests; `columns.tsx` (`work` the furthest value, filter on any variant), `cells.tsx` ("v3: 2 warianty"), authors joined; feature tests in `src/features/formulas/FormulasPage.test.tsx`
- [X] T015 [P] [US4] Raw material usage lists version names (research.md R9) in `src/domain/raw-material.ts`, `src/mocks/store.ts`, `src/features/raw-materials/RawMaterialPage.tsx`

---

## Phase 7: Polish & Cross-Cutting

- [X] T016 End-to-end `e2e/formula-variants.spec.ts` with `checkState` regions on the versions table, the variant dialog, the closing warning, the not-selected notice and the comparison; existing specs adjusted to the keys, letters and dates; region baselines rendered locally in the container twice with the same images (`npm run e2e:update`), changed page baselines from one CI run (`npm run e2e:accept`)
- [X] T017 `docs/domain-model.md` BR-10: how an approved variant shows its letter (Clarification 1); mark FR-32, FR-33 `implemented` in `docs/requirements/requirements.md` (`af-requirements`)
- [X] T018 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build` and `npm run e2e` in `web/` and the quickstart walkthrough; mark the tasks done (the quickstart steps 1–4 run as `e2e/formula-variants.spec.ts`; the dev server walkthrough was not repeated by hand)

---

## Dependencies & Execution Order

- Setup → Foundational (T002 → T003, T004 → T005; T006 in parallel) → US1 → US2 → US3 → US4 → Polish.
- T010 needs T007; T013 needs T009 (the versions table); T014 needs T002.

## Implementation Strategy

MVP is US-1 with US-2 (variants exist and one becomes the version); the comparison (US-3) and the list (US-4) complete the story; screenshots change in one wave at T016.
