# Implementation Plan: Raw material catalogue and ingredient dictionary with limits

**Branch**: `feat/11-raw-material-catalogue` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/011-raw-material-catalogue/spec.md`

## Summary

The second prototype story (US-02, #11): replace the two "Ekran w przygotowaniu" pages with the
raw material catalogue ("Surowce": list, details, add and edit for a senior technologist,
inactivate, activate and delete with FR-04's rule) and the ingredient dictionary ("Słownik
INCI": list with the effective limit per product type, details with the four limits, add,
rename, delete, edit a limit and confirm it as current for regulatory). Everything runs on MSW
mocks with Zod schemas in `src/domain/`; the effective limit and "to verify" are pure domain
functions (research.md R1–R8).

## Technical Context

**Language/Version**: TypeScript 6.0, React 19, Node.js 26

**Primary Dependencies**: the UI catalogue (DataTable, FormPage, ConfirmDialog, page and states blocks; core-managed), Zod 4, MSW 3 – no new dependency

**Storage**: none; mocks in memory (reset on reload), the mock session in `sessionStorage`

**Testing**: Vitest 5 with Testing Library (unit and feature), Playwright 1.65 with axe and `checkState` (end-to-end, light and dark)

**Target Platform**: desktop browsers (Chromium in tests), viewport 1280 × 1080

**Project Type**: web application (prototype on mocks, stage P1)

**Performance Goals**: 17 raw materials and 17 ingredients in client mode (≤ 1,000 rows, UX-TABLE-05)

**Constraints**: catalogue, tokens and e2e gates are core-managed and unchanged; features do not import each other; no contract before P3

**Scale/Scope**: 2 lists, 2 details pages, 5 forms (raw material add and edit, ingredient add and rename, limit), 3 confirmations

## Constitution Check

| Principle | Status |
|---|---|
| I. Spec-Driven | ✓ branch `feat/11-raw-material-catalogue`, spec with Sources, plan, tasks to follow |
| II. Specs are history, docs living state | ✓ CR-001 changed the register, glossary, domain model and roadmap on this branch; `docs/structure.md` gains the new pages and `lib/changed.ts` |
| III. Stable identifiers | ✓ cites FR-02, FR-03, FR-04, FR-20, FR-28, FR-29, NFR-01, NFR-02, BR-14, BR-15, BR-21, BR-22, BR-23 |
| IV. Sources are evidence | ✓ seed data cites SRC-02@v1 §5.1, SRC-03@v1, SRC-06@v1; no change to `docs/sources/` |
| V. Stages and gates | ✓ US-02 is the in-progress Now item of P1 |
| VI. One API Canon | ✓ stage exception: mocks only, no `contracts/` |
| VII. Core-managed layers | ✓ no change to catalogue, tokens, e2e gates, scripts; two gaps reported to core (R7) |
| VIII. English, attributed | ✓ code and docs in English; UI texts Polish |

Post-design re-check: unchanged, no violation.

## Project Structure

### Documentation (this feature)

```text
specs/011-raw-material-catalogue/
├── spec.md, plan.md, research.md, data-model.md, quickstart.md
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

No `contracts/` (stage P1, af-prototype).

### Source Code

```text
web/src/
├── domain/ingredient.ts (+ .test.ts)      # Ingredient, Limit, effectiveLimit, toVerify, inputs
├── domain/raw-material.ts (+ .test.ts)    # RawMaterial, summaries, details, inputs
├── domain/change.ts                       # Change (who and when)
├── api/ingredients.ts, api/raw-materials.ts
├── mocks/data/ingredients.ts, mocks/data/raw-materials.ts, mocks/data/usage.ts
├── mocks/handlers/catalogue.ts (+ .test.ts), mocks/handlers.ts, mocks/scenario.ts (unchanged)
├── features/raw-materials/RawMaterialsPage.tsx, RawMaterialPage.tsx, RawMaterialForm.tsx,
│   columns.tsx, labels.ts, search.ts (+ feature tests)
├── features/ingredients/IngredientsPage.tsx, IngredientPage.tsx, IngredientForm.tsx,
│   LimitForm.tsx, LimitText.tsx, columns.tsx, labels.ts, search.ts (+ feature tests)
├── lib/changed.ts                         # "Ostatnia zmiana" text, shared by both features
├── app/routes.tsx                         # 9 routes replace the two placeholders
└── test/setup.ts                          # resets the catalogue mocks
web/e2e/
├── scenario.ts (new endpoint names), raw-materials.spec.ts, raw-material.spec.ts,
│   ingredients.spec.ts, ingredient.spec.ts
└── navigation.spec.ts (the two screens are no longer placeholders)
```

Routes: `/raw-materials`, `/raw-materials/new`, `/raw-materials/$code`,
`/raw-materials/$code/edit`, `/ingredients`, `/ingredients/new`, `/ingredients/$id`,
`/ingredients/$id/edit`, `/ingredients/$id/limits/$kind/$productType`.

**Structure Decision**: the react stack layout of `docs/structure.md`; one feature directory per
screen group (raw-materials, ingredients); the raw material form reads the ingredient list
through `api/ingredients.ts`, not through the ingredients feature.

## Complexity Tracking

No violation.

## Stack react (`web/`)

- **Feature directory**: `web/src/features/raw-materials/` and `web/src/features/ingredients/`;
  neither imports the other or `app/`; `app/routes.tsx` composes them with `RequireRight`.
- **Schemas**: `domain/ingredient.ts` (FR-28, BR-05, BR-21, BR-23; FR-29 for what is a
  condition), `domain/raw-material.ts` (FR-02, FR-04, BR-14, BR-15, BR-22), `domain/change.ts`
  (NFR-02); `domain/formula.ts` unchanged (its `ProductTypeSchema` is reused).
- **API and mocks**: `api/raw-materials.ts` (`listRawMaterials`, `getRawMaterial`,
  `createRawMaterial`, `updateRawMaterial`, `setRawMaterialActive`, `deleteRawMaterial`),
  `api/ingredients.ts` (`listIngredients`, `getIngredient`, `createIngredient`,
  `renameIngredient`, `deleteIngredient`, `setLimit`, `removeLimit`, `confirmLimit`); one handler
  file `mocks/handlers/catalogue.ts` with rights, validation and the rules of data-model.md;
  scenarios `rawMaterials`, `rawMaterial`, `ingredients`, `ingredient`. No
  `specs/011-raw-material-catalogue/contracts/`, no `contracts/openapi.yaml` (P1).
- **Components and tokens**: `PageContainer`, `PageHeader`, `PageSection(s)`, `DataTable` with
  `textColumn`, `numberColumn`, `dateColumn`, `statusColumn`, `StatusBadge`; `FormPage`,
  `FormSection`, `FormInput`, `FormSelect`, `FormRadioGroup`, `FormTextarea`; `ConfirmDialog`;
  `Table`, `Button`, `ButtonLink`, `Alert`, `toast`; states block; lucide icons; theme classes
  only.
- **Tests**: unit – `effectiveLimit`, `toVerify`, oldest verification date, input schemas, mock
  rules (rights, next code, used raw material, ingredient in use, unique name); feature – list
  per role, actions per role, forms with errors; end-to-end – one spec per user story (browse
  raw materials, maintain raw materials, browse ingredients, keep ingredients and limits) with
  `checkState` on every state (list, filtered, no results, details, form with errors, dialog,
  loading and error).
- **Checks**: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run e2e`
  in `web/` (CI `Web`).
