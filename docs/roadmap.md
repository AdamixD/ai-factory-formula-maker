# Roadmap – formula-maker

## Stage
- Current: P3
- Stages: P0a, P0b, P1, P2, P3, P4, P5
- Gate: P4 – the logical model docs/data-model.md with docs/generated/schema.sql passing CI Data model and a valid contracts/openapi.yaml 0.x (af-derive-model)
- Done when: every Now item is done

## Now
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E3 | P3 data model and contract 0.x | – | E2 | ready | #49 | – |
| T-06 | Derive the logical data model, the DDL and contract 0.x (af-derive-model) | – | E2 | ready | #50 | scope of the derivation, decided in its grilling (decide-at: P3; product owner, P2 acceptance 2026-12-05): the source of users and their roles (the company's user directory or the product); the formula-sheet payload agreed with report-service, with a raw material column (code and trade name) on the sheet (US-08 grilling); the "below 1 % in any order" rule for the marketing INCI list (US-08 grilling); the issues folded into P3: #7, #25, #32 R3-2, #35 R3-1, #39 R3-5 (the FR-25 wording through a change request) |

## Next
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|

## Later
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E4 | Backend against contract 0.x | – | E3 | deferred | – | outside this proof of concept, which stops after P3; returns when the product owner starts P4 |
| E5 | Fragrance allergen declaration from raw material compositions | FR-26 | E3 | deferred | – | second step (SRC-04@v1 §Ustalenia); returns when regulatory supplies the IFRA allergen data |
| E6 | Import of legal limits from CosIng | – | E3 | deferred | – | the first release keeps limits as a manual dictionary (product grilling 2026-12-03); returns when regulatory asks for the import |
| E7 | Start a variant from a not-selected variant | FR-34 | E3 | deferred | – | Could (CR-003); returns when the product owner asks for it after the first release |
| T-04 | Fix the remaining deferred review findings of prototype v1 (UI, tests, code) | – | – | deferred | – | returns when the screen concerned next changes, at the latest before P5 (product owner, P2 acceptance 2026-12-05): #9 R4-3 (R4-1 and R4-4 wait for ai-factory-core), #13, #15 except R7-1, #21 R2-2, R2-3, R2-5, R2-6 (R2-1 and R2-4 no longer apply after T-01), #27 except R3-3 (T-03) and R3-7 (done in US-06, PR #33), #30 with the text "niepełna – brak udziału wody q.s." beside "Suma mas" and "Różnica", #32 R3-1, R3-3–R3-6, #35 R3-2–R3-7, #39 R3-1–R3-4 |
| T-05 | Fix the "Maximum update depth exceeded" warning of ProductFrame in the unit test bootstrap | – | – | deferred | #41 | returns when sign-in or routing changes, at the latest before P5 (product owner, P2 acceptance 2026-12-05) |

## Done
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E1 | Prototype v1 on mocks | – | – | done | #5 | – |
| US-01 | Walking skeleton: layout, navigation, role switch and formula list on mocks | FR-05, FR-20 | – | done | #6 | – |
| US-02 | Raw material catalogue and ingredient dictionary with limits | FR-03, FR-04, FR-28 | US-01 | done | #11 | FR-02 replaced by FR-30 (CR-002): T-01 removes the prices |
| US-03 | Create a formula and edit its phases and lines with the live total and water q.s. | FR-06, FR-07, FR-08, FR-09 | US-02 | done | #14 | – |
| US-04 | Live limit check per ingredient with warnings, product type changes and the compliance flag | FR-10, FR-25, FR-27, FR-29 | US-03 | done | #17 | – |
| US-05 | Submit, withdraw, approve or return a version, with limit blocks and deviations | FR-12, FR-13, FR-14, FR-15 | US-04 | done | #20 | one draft at a time; the approval flow lets US-06 turn the draft into a variant without rework (CR-003) |
| US-06 | Parallel variants of a formula, one approved as the next version, and the side-by-side comparison of two variants | FR-32, FR-36 | US-05 | done | #29 | replaces new versions (FR-16 → FR-32, CR-003); FR-33 → FR-36 (CR-005): T-03 adds the different-total marker |
| US-07 | Batch scaling and batch cost | FR-17 | US-03 | done | #18 | FR-18 withdrawn (CR-002): T-01 removes the batch cost |
| US-08 | Formula sheet preview and marketing view | FR-19, FR-31 | US-05 | done | #37 | – |
| US-09 | Copy a formula, take over and discard a draft | FR-22, FR-23, FR-35 | US-06 | done | #34 | FR-24 replaced by FR-35 (CR-004) |
| T-01 | Remove the batch cost and the raw material prices from the prototype and its sample data | FR-30 | – | done | #24 | CR-002; done before the P2 acceptance |
| E2 | P2 acceptance of prototype v1 | FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-19, FR-20, FR-22, FR-23, FR-25, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-35, FR-36 | E1 | done | #44 | – |
| T-02 | Accept prototype v1 with the product owner (af-prototype) | FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-19, FR-20, FR-22, FR-23, FR-25, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-35, FR-36 | E1 | done | #45 | acceptance record docs/ux/acceptance/prototype-v1.md, merged with this item |
| T-03 | Fix the prototype before P3: the unstable editor test, the line dialog overflow, the pending-deviation filter and the different-total marker | FR-36 | – | done | #46 | product owner at the P2 acceptance 2026-12-05: #43, #15 R7-1, #27 R3-3, CR-005 |
