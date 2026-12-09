# Tasks: Contract 0.3.0 in core's contract rules

**Input**: Design documents from `specs/080-contract-core-rules/`
**Prerequisites**: plan.md, spec.md, research.md, data-model.md, quickstart.md

**Tests**: No test tasks: the change is a contract and documentation. The checks are the OpenAPI
validator, CI `Contract` and [check_structure.py](check_structure.py), quickstart.md step 3, whose
results quickstart.md records.

**Organization**: one phase per user story of spec.md; every task edits `contracts/openapi.yaml`
unless it names another file, so the tasks run in order.

## Phase 1: Setup

- [x] T001 Write the structure script of quickstart.md step 3 (`specs/080-contract-core-rules/check_structure.py`) and run it against the 0.2.0 canon `contracts/openapi.yaml` to see it fail on every rule it checks

## Phase 2: Foundational (core's error shape)

- [x] T002 Replace `components.schemas.Problem` with core's `Problem` and add core's `ProblemError`, verbatim from `.claude/skills/af-derive-model/references/contract-rules.md` (Errors) (data-model.md "Changed components": `Problem`, `ProblemError`) in `contracts/openapi.yaml`
- [x] T003 Reword the descriptions of `components.responses` (`ValidationFailed` as the 422 of an invalid body or parameter with `errors[]` per field; `Unauthorized`; `Forbidden` as a missing application role or a who-acted rule, BR-09) in `contracts/openapi.yaml`

## Phase 3: User Story 1 – the backend team builds against one role and one error shape (P1)

**Goal**: every path under `/v1`, one `oauth2` scheme, one role per operation, core's errors, 422 instead of 400.
**Independent test**: quickstart.md steps 1–3 pass.

- [x] T004 [US1] Prefix every path with `/v1`, remove `servers` and the root `security` (research R1, R3) in `contracts/openapi.yaml`
- [x] T005 [US1] Replace `companySignOn` with the `oauth2` scheme: client credentials, `tokenUrl: https://identity-provider.invalid/token`, the nine scopes with the descriptions of data-model.md "Application roles", and a scheme description (placeholder until P5; users through T-12) (research R2) in `contracts/openapi.yaml`
- [x] T006 [US1] Add `security: [{oauth2: [<Role>]}]` to each of the 41 operations with the role of data-model.md "Operations" in `contracts/openapi.yaml`
- [x] T007 [US1] Change every `"400"` to `"422"` and add `"422"` (`ValidationFailed`) to every operation with a body or a parameter that lacks it; add `"403"` to `getCurrentUser`, `listFormulas` and `getFormula` (research R5, R6; data-model.md "Operations") in `contracts/openapi.yaml`

## Phase 4: User Story 2 – IT maps the business roles to the application roles (P1)

**Goal**: the scopes and descriptions say which role opens what, and the descriptions name application roles.
**Independent test**: the scopes equal ADR-0002's nine roles; each operation's role matches ADR-0002's table and the prototype right in data-model.md.

- [x] T008 [US2] Reword the descriptions that name a business role as a condition (getFormula, getFormulaSheet, approveFormulaVersion, decideDeviation and createRawMaterial/createIngredient summaries, `getCurrentUser`, `CurrentUser`, `FormulaSummary.inProgress`/`author`, `FormulaVersion` letter/editors/deviations/events) to name the application role, keeping BR-09 and BR-19 (research R8) in `contracts/openapi.yaml`
- [x] T009 [US2] Apply the product owner's answer on `GET /v1/me` to `components.schemas.Role` and `CurrentUser` (research R7; data-model.md "Changed components": `Role`) in `contracts/openapi.yaml`

## Phase 5: User Story 3 – the prototype team finds every change in one place (P2)

**Goal**: `info` describes 0.3.0 with the table of changes from 0.2.0.
**Independent test**: every row of data-model.md "Changed components" and every status change of T007 is in the table.

- [x] T010 [US3] Set `info.version` to 0.3.0, update `info.summary` and the opening of `info.description` (sign-in and roles by ADR-0002, errors by core's `Problem`), and add "## Changes from 0.2.0" with its table above "## Changes from 0.1.0" in `contracts/openapi.yaml`

## Phase 6: Polish & documentation

- [x] T011 [P] Update the Contract row of `docs/tech.md` to 0.3.0 (the `oauth2` scheme with the application roles of ADR-0002, core's `Problem`, `/v1`), removing the OpenID Connect wording
- [x] T012 [P] Add the term "application role" to `docs/GLOSSARY.md` (a right to one kind of operation, `<Object>.<Role>`, assigned by IT to the directory groups; ADR-0002)
- [x] T013 Run quickstart.md steps 1–4 and fix what fails; confirm `grep -rn companySignOn contracts docs` finds only ADR-0001 and ADR-0002
- [x] T014 Check that the changes table names every change from 0.2.0 (`--since` mode of `specs/080-contract-core-rules/check_structure.py`, review R2-2), and add `Role` to its Where column in `contracts/openapi.yaml`

## Dependencies & Execution Order

- T001 → T002 → T003 → US1 (T004–T007) → US2 (T008–T009; T009 waits for the product owner's answer) → US3 (T010, which lists every change made before it) → T011, T012 in parallel → T013.
- US1 is the MVP: with it alone the canon passes the stack's gate 1 shape; US2 and US3 make it reviewable and usable for T-08.

## Parallel Example

```text
T011 docs/tech.md  ||  T012 docs/GLOSSARY.md
```

## Implementation Strategy

One commit for the contract (T002–T010) and one for the documentation (T011–T012), both on
`feat/80-contract-core-rules`; then `af-code-review` and `af-pr`.
