# Tasks: The prototype's domain and mocks on the contract, with the invariant registry

**Input**: Design documents from `specs/102-prototype-contract/`
**Prerequisites**: plan.md, spec.md, research.md, quickstart.md

**Tests**: the existing unit, mock, screen and end-to-end tests move to the new shapes; the vectors
are the rule tests (spec FR-007). The checks are quickstart.md.

**Organization**: setup, then User Story 2 (registry and runner, needed by the domain), User Story 1
(the domain, mocks and client), User Story 3 (the screens), then polish.

## Phase 1: Setup

- [x] T001 Create the T-08 issue #102 under epic #79 and set the roadmap row in progress (`docs/roadmap.md`)
- [x] T002 Add `ajv` 8.20.0 as a dev dependency of `web/` (research R1)
- [x] T003 Copy core v0.3.5's `src/test/vectors.ts`, `src/test/vectors.test.ts`, `src/domain/invariants.test.ts` and `src/domain/invariants.ts` (research R1)

## Phase 2: User Story 2 – the same vectors as the backend (P1)

- [x] T004 [US2] Write `web/src/domain/decimal.ts`: the contract's decimal schemas, the vectors' codes, integer conversions (research R3)
- [x] T005 [US2] Give every request rule its vector code in its domain schema (`nonBlankText`, `FormulaLineInputSchema`, `LimitFormSchema`, `DeviationDecisionInputSchema`, `verificationDateSchema`; research R2)
- [x] T006 [US2] Write the 15 entries of `web/src/domain/invariants.ts` and run `npm test` (spec FR-006)

## Phase 3: User Story 1 – the prototype speaks the contract (P1)

- [x] T007 [US1] Rewrite `web/src/domain/` in the contract's shapes: user, product type, ingredient, raw material, formula, approval, composition, limit check, INCI list, batch, sheet, draft, variant, comparison (spec FR-001)
- [x] T008 [US1] Write the sample ids `web/src/mocks/data/ids.ts` and the seed data in contract shapes, the System user of the initial load (research R4)
- [x] T009 [US1] Rewrite `web/src/mocks/store.ts` and the handlers on the `/v1` operations with problem documents and codes; `getFormulaSheet` and `getInciList` (spec FR-002, FR-003; research R6)
- [x] T010 [US1] Rewrite the API client `web/src/api/` on the contract's operations; refusals as status, code and fields (spec FR-004)
- [x] T011 [US1] Move the domain and mock tests to the new shapes and drop the rule cases the vectors hold (spec FR-007)

## Phase 4: User Story 3 – the screens as accepted (P2)

- [x] T012 [US3] Move the shell, sign-in, routes and rights to the application roles and ids (research R4, R5)
- [x] T013 [US3] Move the screens of raw materials, ingredients and limits to the new shapes
- [x] T014 [US3] Move the formula screens (list, page, composition, batch, approval, versions, comparison, sheet, INCI list) to the new shapes; the words of the refusal codes in `web/src/lib/refusals.ts` (spec FR-005; research R7, R8)
- [x] T015 [US3] Move the screen tests and the end-to-end tests to the ids (`e2e/ids.ts`) and the texts of spec FR-010

## Phase 5: Polish

- [x] T016 Fix the deferred findings #15 R2-2, #21 R2-3, #32 R3-3, #35 R3-2 and R3-4 (spec FR-009)
- [x] T017 Update `docs/structure.md` and `docs/tech.md` for the contract shapes, the registry, the sample ids and the refusal words
- [x] T018 Run quickstart.md steps 1–3
- [x] T019 Mark T-08 done in `docs/roadmap.md` (spec FR-012)
- [x] T020 Fix review round 1: the deprecated IDs, the 422 tests (`src/lib/refusals.test.ts`, "Nowa receptura", `inci-name-blank`), `groupsOf` of several groups, one thousandths formatter, the sample ids in the domain tests, the pilot batch written once
- [x] T021 Render the region baselines of `formula-drafts.spec.ts` "reserved number refused" and "copy refused for a number in use" in core's container (quickstart step 4)
- [x] T022 After the push: take the page baselines "formula loading", "formula error", "details error" and "existing number" from one CI `react.yml` run (quickstart step 4) and commit them alone
