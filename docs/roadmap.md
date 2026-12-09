# Roadmap – formula-maker

## Stage
- Current: P4
- Stages: P0a, P0b, P1, P2, P3, P4, P5
- Gate: P5 – every operation of `contracts/openapi.yaml` is built and no `x-planned` marker is left (`uv run python -m scripts.gates all` in `api/`, CI `API database`; core T-29); T-04 and T-05 done (product owner, P2 acceptance 2026-12-05), T-05 with T-12 (#79 P9)
- Done when: every Now item is done

## Now
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E4 | Backend against contract 0.x | FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-20, FR-22, FR-23, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-35, FR-36, FR-37, FR-38, FR-39 | E3, E8 | in-progress | #79 | P3 → P4 gate passed 2026-12-09 (T-06 PR #52, T-07 PR #68, no open deferred findings); started by the product owner 2026-12-09; epic grilling P1–P9 in #79 |
| T-10 | Align the contract with core's contract rules as 0.3.0: `/v1` paths, the `oauth2` scheme with the application roles of ADR-0002, core's `Problem` and `ProblemError` | FR-20 | T-07 | done | #80 | item of E4 (product owner 2026-12-09, #60 G3; #79 P2, P3): the application roles, one per operation, and the mapping of the directory groups in ADR-0002 (feature grilling Q1–Q4, #80); PR #86, specs/080-contract-core-rules |
| T-11 | Add the `fastapi` stack with `contracts/idp.yaml` and `x-planned` on every operation, and fit the user account to the stack's baseline migration | – | T-10 | in-progress | #81 | core runbook product-sync §6 at v0.3.4 (sync #78); #79 P2; the roles and groups of ADR-0002; the baseline migration itself moves to US-10 with the models of every table (core af-fastapi; specs/081-fastapi-stack research R7) |
| T-09 | Invariant vectors (`tests/vectors/`, core FR-29) with `x-invariants` in the contract and the prototype's registry | – | T-10 | ready | #82 | item of E4 (product owner 2026-12-09, #60 G1; #79 P2): candidate rules BR-01, BR-02, BR-03, BR-05/BR-21, BR-12, BR-13, BR-17, BR-24; alongside T-11 |
| US-10 | Signed-in user and the ingredient dictionary with limits, their verification and history, and the compliance flag after a limit change, on the backend | FR-20, FR-28, FR-37, FR-39 | T-11, T-09 | planned | – | contract: `/me`, `/ingredients` and its limit paths (#79 P1, P2); the first story on the database: writes the baseline migration (`scripts.baseline_migration`) and a model of every table of `schema.sql` (core af-fastapi), names the System user `System` and fills a user's name and last sign-in from the sign-in in the request that creates the account (T-11) |
| US-11 | Raw material catalogue with inactive raw materials and the initial load of the catalogue and limits, on the backend | FR-03, FR-04, FR-30 | US-10 | planned | – | contract: `/raw-materials` and its paths; FR-03 loaded as written (#79 P8) |
| US-12 | Formulas, versions and variants with the draft composition, the live total, water q.s. and the limit check, on the backend | FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-27, FR-29, FR-32, FR-36 | US-11 | planned | – | contract: `/formulas`, `/formula-versions` (read, composition), `/phases`, `/formula-lines`; `listFormulas` and `getFormula` also show the approval and discard state, the marketing view and the compliance flag of FR-13, FR-31, FR-35 and FR-37, delivered with US-13, US-14 and US-10 |
| US-13 | Submit, withdraw, approve and return a version with deviations; take over, discard and copy, on the backend | FR-12, FR-13, FR-14, FR-15, FR-22, FR-23, FR-35 | US-12 | planned | – | contract: the approval paths of `/formula-versions` and `/deviations`; `approveFormulaVersion` refuses a version over a limit (FR-29, built in US-12's limit check) |
| US-14 | Formula sheet through report-service, batch scaling and the marketing INCI list, on the backend | FR-17, FR-31, FR-38 | US-13 | planned | – | contract: `formula-sheet`, `inci-list`; waits for report-service's story after its US-02 that adds the optional `rawMaterialCode`, `approverName`, `deviations[]` and `supersededBy` to its recipe card input (#79 P4); export in whole grams, a 0.0 g line blocks it (P5; rules for US-14's spec and, if they narrow FR-17 or FR-38, a change request at its feature grilling); the PDF is returned at once and nothing is stored (P6) |
| T-08 | Align the prototype's domain schemas and mocks (`web/src/domain`) with contract 0.3.0 | – | T-10 | planned | – | item of E4 (product owner 2026-12-09, #60 Q3; #79 P7): stays on mocks; uses the mapping of the earlier names in `contracts/openapi.yaml`; also fixes the deferred review findings #15 R2-2, #21 R2-3, #32 R3-3, #35 R3-2 and R3-4 in the files it rewrites (product owner 2026-12-09, #71) |
| T-12 | Switch the prototype to the backend: the generated web client and user sign-in | – | T-08, US-14 | deferred | – | returns with core v0.4.0 (core US-23 generated web client, US-28 user sign-in; #79 P7); T-05 (Bug #41) goes with it (#79 P9) |

## Next
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|

## Later
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E5 | Fragrance allergen declaration from raw material compositions | FR-26 | E3 | deferred | – | second step (SRC-04@v1 §Ustalenia); returns when regulatory supplies the IFRA allergen data |
| E6 | Import of legal limits from CosIng | – | E3 | deferred | – | the first release keeps limits as a manual dictionary (product grilling 2026-12-03); returns when regulatory asks for the import |
| E7 | Start a variant from a not-selected variant | FR-34 | E3 | deferred | – | Could (CR-003); returns when the product owner asks for it after the first release |
| T-04 | Fix the remaining deferred review findings of prototype v1 (UI, tests, code) | – | – | deferred | – | returns when the screen concerned next changes, at the latest before P5 (product owner, P2 acceptance 2026-12-05); the deferred review findings moved here (product owner 2026-12-09, #71; resolutions in each issue): #9 R4-1, R4-3, R4-4 (R4-1 and R4-4 wait for ai-factory-core), #13 R5-1, R5-2, #15 R6-2–R6-4, R7-2, R2-1, R2-3, R2-6, R3-1–R3-4, #21 R2-2, R2-5, R2-6, #27 R3-1, R3-4–R3-6, R3-8–R3-10, R2-1, #30 R2-1 with the text "niepełna – brak udziału wody q.s." beside "Suma mas" and "Różnica", #32 R3-1, R3-4–R3-6, #35 R3-3, R3-5–R3-7, #39 R3-1, R3-2, R3-4; the formula sheet preview gets the column "Surowiec" (raw material code and trade name) with every INCI name of the raw material in one cell (CR-007, FR-38) |
| T-05 | Fix the "Maximum update depth exceeded" warning of ProductFrame in the unit test bootstrap | – | – | deferred | #41 | returns when sign-in or routing changes, at the latest before P5 (product owner, P2 acceptance 2026-12-05) |

## Done
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E1 | Prototype v1 on mocks | – | – | done | #5 | – |
| US-01 | Walking skeleton: layout, navigation, role switch and formula list on mocks | FR-05, FR-20 | – | done | #6 | – |
| US-02 | Raw material catalogue and ingredient dictionary with limits | FR-03, FR-04, FR-28 | US-01 | done | #11 | FR-02 replaced by FR-30 (CR-002): T-01 removes the prices |
| US-03 | Create a formula and edit its phases and lines with the live total and water q.s. | FR-06, FR-07, FR-08, FR-09 | US-02 | done | #14 | – |
| US-04 | Live limit check per ingredient with warnings, product type changes and the compliance flag | FR-10, FR-27, FR-29, FR-37 | US-03 | done | #17 | FR-25 → FR-37 (CR-006): the wording speaks of the version in force; the behaviour is unchanged |
| US-05 | Submit, withdraw, approve or return a version, with limit blocks and deviations | FR-12, FR-13, FR-14, FR-15 | US-04 | done | #20 | one draft at a time; the approval flow lets US-06 turn the draft into a variant without rework (CR-003) |
| US-06 | Parallel variants of a formula, one approved as the next version, and the side-by-side comparison of two variants | FR-32, FR-36 | US-05 | done | #29 | replaces new versions (FR-16 → FR-32, CR-003); FR-33 → FR-36 (CR-005): T-03 adds the different-total marker |
| US-07 | Batch scaling and batch cost | FR-17 | US-03 | done | #18 | FR-18 withdrawn (CR-002): T-01 removes the batch cost |
| US-08 | Formula sheet preview and marketing view | FR-31, FR-38 | US-05 | done | #37 | FR-19 → FR-38 (CR-007): the sheet data get the raw material code and trade name per line; the preview gets the column with T-04 |
| US-09 | Copy a formula, take over and discard a draft | FR-22, FR-23, FR-35 | US-06 | done | #34 | FR-24 replaced by FR-35 (CR-004) |
| T-01 | Remove the batch cost and the raw material prices from the prototype and its sample data | FR-30 | – | done | #24 | CR-002; done before the P2 acceptance |
| E2 | P2 acceptance of prototype v1 | FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-20, FR-22, FR-23, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-35, FR-36, FR-37, FR-38 | E1 | done | #44 | – |
| T-02 | Accept prototype v1 with the product owner (af-prototype) | FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-20, FR-22, FR-23, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-35, FR-36, FR-37, FR-38 | E1 | done | #45 | acceptance record docs/ux/acceptance/prototype-v1.md, merged with this item |
| T-03 | Fix the prototype before P3: the unstable editor test, the line dialog overflow, the pending-deviation filter and the different-total marker | FR-36 | – | done | #46 | product owner at the P2 acceptance 2026-12-05: #43, #15 R7-1, #27 R3-3, CR-005 |
| E3 | P3 data model and contract 0.x | – | E2 | done | #49 | the P4 gate passed with T-06 (PR #52); the proof of concept stopped after P3 (product owner, 2026-12-05): E4 waited in Later until the product owner started it on 2026-12-09 (#79) |
| T-06 | Derive the logical data model, the DDL and contract 0.x (af-derive-model) | FR-39 | E2 | done | #50 | scope decided in its grilling 2026-12-05 (specs/050-data-model-contract Clarifications): users and roles from the company user directory (ADR-0001, proposed); the formula sheet data with the raw materials (CR-007, FR-38); no "below 1 %" rule for the marketing INCI list; the history of limits (CR-008, FR-39) in the model and the contract, no history screen; #7, #25, #32 R3-2 and #35 R3-1 fixed, #39 R3-5 through CR-006 (FR-37) |
| E8 | P3 data model in core's data model convention | – | E3 | done | #66 | core v0.3.x (core ADR-0068, core US-29); the product stayed in P3 and E4 deferred until #79; done with T-07 (PR #68) |
| T-07 | Migrate the data model to core's convention, contract 0.2.0 and the model package (af-derive-model) | – | T-06 | done | #60 | removes the legacy marker of #63 (core FR-42); decisions of the product owner 2026-12-09 in #60: product domains with the exact precision (BR-03, BR-17), contract 0.2.0 with the convention's names and a mapping from the 0.1.0 names, `web/` out of scope (T-08), invariant vectors out of scope (T-09), the security scheme and the problem schemas out of scope (T-10), the `Not breaking:` line; specs/060-data-model-convention |
