---
description: "Tasks of 011 raw material catalogue"
---

# Tasks: Raw material catalogue and ingredient dictionary with limits

**Input**: `specs/011-raw-material-catalogue/` (spec.md, plan.md, research.md, data-model.md, quickstart.md)

**Tests**: required by the stack (`af-prototype`: unit tests for the rules, one end-to-end test per user story ending each state with `checkState`).

**Organization**: by user story of spec.md; all paths are under `web/`.

## Format: `[ID] [P?] [Story] Description`

## Phase 1: Setup

- [X] T001 Install dependencies from the lockfile (`npm ci` in `web/`) and confirm `npm run lint`, `npm run typecheck` and `npm test` pass on the branch before changes

---

## Phase 2: Foundational

- [X] T002 [P] Change schema in `src/domain/change.ts` (data-model.md Change.by, Change.at)
- [X] T003 [P] Ingredient schemas in `src/domain/ingredient.ts` (data-model.md Ingredient.id, Ingredient.inci, Ingredient.limits, Ingredient.changed, Limit.kind, Limit.productType, Limit.form, Limit.source, Limit.verifiedAt, Limit.changed, IngredientSummary.leaveOn, IngredientSummary.rinseOff, IngredientSummary.verifiedAt, IngredientSummary.toVerify, IngredientSummary.rawMaterialCount, IngredientDetails.rawMaterials, IngredientInput.inci, LimitInput.form, LimitInput.source, LimitInput.verifiedAt) with `effectiveLimit`, `oldestVerification`, `toVerify` (research.md R2) and unit tests in `src/domain/ingredient.test.ts` (lowest number and its kind, tie is legal, number with a condition, texts only, not restricted only, missing; to verify by missing type or empty date; one limit per kind and product type)
- [X] T004 [P] Raw material schemas in `src/domain/raw-material.ts` (data-model.md RawMaterial.code, RawMaterial.tradeName, RawMaterial.function, RawMaterial.supplier, RawMaterial.price, RawMaterial.priceDate, RawMaterial.active, RawMaterial.composition, RawMaterial.changed, RawMaterialSummary.inci, RawMaterialSummary.inUse, RawMaterialDetails.usedIn, RawMaterialInput.tradeName, RawMaterialInput.function, RawMaterialInput.supplier, RawMaterialInput.price, RawMaterialInput.ingredientId) with unit tests in `src/domain/raw-material.test.ts` (price > 0 with at most 2 decimals, one ingredient at 100 %, code format)
- [X] T005 Seed data: `src/mocks/data/ingredients.ts` (research.md R5 table), `src/mocks/data/raw-materials.ts` (S-001…S-016 of SRC-03@v1 with S-003 → Glycerin, plus S-017), `src/mocks/data/usage.ts` (raw material codes per formula version, research.md R1), each parsed with the domain schemas
- [X] T006 Catalogue mock `src/mocks/handlers/catalogue.ts`: every endpoint of plan.md › API and mocks with rights (401/403), validation (400 `{ field, message }`), rules (409) of data-model.md › Rules, `changed` set to the signed-in person, next code (research.md R6), `resetCatalogue()`; scenarios `rawMaterials`, `rawMaterial`, `ingredients`, `ingredient`; register in `src/mocks/handlers.ts`; reset in `src/test/setup.ts`; scenario names in `e2e/scenario.ts`; unit tests in `src/mocks/handlers/catalogue.test.ts`
- [X] T007 [P] API clients `src/api/raw-materials.ts` and `src/api/ingredients.ts` parsing every response with the domain schemas; a 404 returns null; a 400 or 409 surfaces its `{ field, message }`
- [X] T008 [P] "Ostatnia zmiana" text in `src/lib/changed.ts` ("Wczytanie początkowe" for `by: null`)

---

## Phase 3: User Story 1 – Browse the raw material catalogue (Priority: P1) 🎯 MVP

**Goal**: every R&D role and regulatory finds raw materials and sees their details and usage.

**Independent Test**: as Tomasz Wróbel, "Surowce" lists the active raw materials; "glycerin" finds S-002, S-003 and S-012; S-003 shows Glycerin 100 % and BL-05.

- [X] T009 [P] [US1] Labels, columns and URL search of the list in `src/features/raw-materials/labels.ts`, `columns.tsx`, `search.ts` (filters `state`, `supplier`; sort `code`)
- [X] T010 [US1] `RawMaterialsPage` in `src/features/raw-materials/RawMaterialsPage.tsx`: DataTable, default filter "Aktywne", search by code, name and INCI, supplier filter from the data, "Dodaj surowiec" only with `rawMaterials.edit`
- [X] T011 [US1] `RawMaterialPage` in `src/features/raw-materials/RawMaterialPage.tsx`: data, composition, "Ostatnia zmiana", "Używany w recepturach" with links to the formulas, loading, error and not-found inside the frame
- [X] T012 [US1] Routes `/raw-materials` and `/raw-materials/$code` in `src/app/routes.tsx` with `RequireRight` (`rawMaterials.view`), replacing the placeholder
- [X] T013 [US1] Feature tests in `src/features/raw-materials/RawMaterialsPage.test.tsx` (list, search, filters, no actions for viewers, no access for marketing) and end-to-end `e2e/raw-materials.spec.ts` (list, search, supplier and state filters, details, no results, loading, error; `checkState` on each)

---

## Phase 4: User Story 2 – Maintain raw materials as a senior technologist (Priority: P1)

**Goal**: a senior technologist adds, edits, inactivates, activates and deletes raw materials under FR-04.

**Independent Test**: as Anna Kowal, add a raw material (S-018, today's price date), change its price, delete it; S-011 refuses deletion and its ingredient is locked.

- [X] T014 [US2] `RawMaterialForm` in `src/features/raw-materials/RawMaterialForm.tsx` (FormPage; data-model.md RawMaterialInput; ingredient FormSelect from `listIngredients`, disabled with the reason when the raw material is in use; API field errors on the fields)
- [X] T015 [US2] Actions on `RawMaterialPage`: "Edytuj", "Oznacz jako nieaktywny" / "Aktywuj" with ConfirmDialog naming the number of formulas, "Usuń" with ConfirmDialog or the reason it is refused; toasts
- [X] T016 [US2] Routes `/raw-materials/new` and `/raw-materials/$code/edit` in `src/app/routes.tsx` with `RequireRight` (`rawMaterials.edit`)
- [X] T017 [US2] Feature tests in `src/features/raw-materials/RawMaterialForm.test.tsx` (required fields, price format, next code, price date, ingredient locked) and end-to-end `e2e/raw-material.spec.ts` (form with errors, created, edited, inactivate dialog, inactive under "Nieaktywny", delete refused, deleted; `checkState` on each)

---

## Phase 5: User Story 3 – Browse the ingredient dictionary and its limits (Priority: P1)

**Goal**: every R&D role and regulatory sees the effective limits and what waits for verification.

**Independent Test**: as Tomasz Wróbel, Phenoxyethanol 0,800 % wewn. / 1,000 % prawny, Parfum "wg IFRA", Aqua "bez ograniczeń", Ethylhexylglycerin "brak danych"; filter "Do weryfikacji".

- [X] T018 [P] [US3] Labels, `LimitText` (effective limit with its kind, condition mark, texts, not restricted, missing; Polish numbers with 3 decimals), columns and URL search (filter `verify`; sort `inci`) in `src/features/ingredients/labels.ts`, `LimitText.tsx`, `columns.tsx`, `search.ts`
- [X] T019 [US3] `IngredientsPage` in `src/features/ingredients/IngredientsPage.tsx`: DataTable with INCI, Leave-on, Rinse-off, Data weryfikacji, Surowce; "Dodaj składnik" only with `ingredients.edit`
- [X] T020 [US3] `IngredientPage` in `src/features/ingredients/IngredientPage.tsx`: the four limits (kind, value or text, source, verification date, "Ostatnia zmiana"), the effective limit per product type, the raw materials; states inside the frame
- [X] T021 [US3] Routes `/ingredients` and `/ingredients/$id` in `src/app/routes.tsx` with `RequireRight` (`ingredients.view`), replacing the placeholder
- [X] T022 [US3] Feature tests in `src/features/ingredients/IngredientsPage.test.tsx` (effective limits of research.md R5, filter, no actions for viewers) and end-to-end `e2e/ingredients.spec.ts` (list, "Do weryfikacji", details, no results, loading, error; `checkState` on each)

---

## Phase 6: User Story 4 – Keep ingredients and limits as regulatory (Priority: P2)

**Goal**: regulatory edits limits, confirms them, and adds, renames and deletes ingredients under BR-23.

**Independent Test**: as Ewa Lis, set Ethylhexylglycerin's internal leave-on limit to 0,300 %, confirm Aqua, add and delete an ingredient, see Glycerin's rename refused.

- [X] T023 [US4] `LimitForm` in `src/features/ingredients/LimitForm.tsx` (FormPage; data-model.md LimitInput, Limit.form, Limit.source, Limit.verifiedAt; kind of form as FormRadioGroup; date "RRRR-MM-DD" today by default, not in the future; a lower number asks with ConfirmDialog before saving; "brak danych" removes the limit)
- [X] T024 [US4] `IngredientForm` in `src/features/ingredients/IngredientForm.tsx` (add and rename; data-model.md IngredientInput, Ingredient.inci; name taken on the field)
- [X] T025 [US4] Actions on `IngredientPage`: "Edytuj limit" per row, "Potwierdź aktualność" per limit, "Zmień nazwę" and "Usuń" with ConfirmDialog or the reason they are refused; toasts
- [X] T026 [US4] Routes `/ingredients/new`, `/ingredients/$id/edit`, `/ingredients/$id/limits/$kind/$productType` in `src/app/routes.tsx` with `RequireRight` (`ingredients.edit`)
- [X] T027 [US4] Feature tests in `src/features/ingredients/LimitForm.test.tsx` (validation, lower number confirmation, confirm as current, rename refused) and end-to-end `e2e/ingredient.spec.ts` (limit form with errors, saved, lower-limit dialog, confirmed, ingredient added, deleted, refused; `checkState` on each)

---

## Phase 7: Polish & Cross-Cutting Concerns

- [X] T028 Update `e2e/navigation.spec.ts` and `src/app/shell.test.tsx` for the two screens that are no longer placeholders; remove `InPreparationPage`, which no screen uses any more (the composition area of a formula shows its own empty state)
- [X] T029 Run `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e` in `web/` and walk quickstart.md in the browser
- [X] T030 Record the catalogue gaps (date field, text field with suggestions, a default value of a filter) as observations for ai-factory-core in the notes folder (outside the repository)

---

## Dependencies & Execution Order

- Setup → Foundational (T002–T008) → user stories.
- US1 and US3 are independent of each other; US2 needs US1's pages (T010, T011); US4 needs US3's pages (T019, T020).
- Polish after all stories.

## Parallel Opportunities

- T002, T003, T004 (separate domain files); T007 and T008 after T006.
- T009 with T018 (different features); US1 and US3 can be built side by side.

## Implementation Strategy

MVP is US1 (browse raw materials); then US3, US2, US4 in that order; each story ends with its end-to-end spec green.
