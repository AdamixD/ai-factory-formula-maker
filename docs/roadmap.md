# Roadmap – formula-maker

## Stage
- Current: P2
- Stages: P0a, P0b, P1, P2, P3, P4, P5
- Gate: P3 – the product owner's acceptance of prototype v1 is recorded in docs/ux/acceptance/prototype-v1.md (af-prototype)
- Done when: every Now item is done

## Now
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E2 | P2 acceptance of prototype v1 | FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-19, FR-20, FR-22, FR-23, FR-25, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-33, FR-35 | E1 | in-progress | #44 | – |
| T-02 | Accept prototype v1 with the product owner (af-prototype) | FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-19, FR-20, FR-22, FR-23, FR-25, FR-27, FR-28, FR-29, FR-30, FR-31, FR-32, FR-33, FR-35 | E1 | in-progress | #45 | – |

## Next
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E3 | P3 data model and contract 0.x | – | E2 | needs-clarification | – | where users and their roles come from (the company's user directory?); the formula-sheet payload agreed with report-service, including a raw material column (code and trade name) on the sheet (US-08 grilling); the "below 1 % in any order" rule for the marketing INCI list (US-08 grilling); decide-at: P3 |

## Later
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E4 | Backend against contract 0.x | – | E3 | deferred | – | outside this proof of concept, which stops after P3; returns when the product owner starts P4 |
| E5 | Fragrance allergen declaration from raw material compositions | FR-26 | E3 | deferred | – | second step (SRC-04@v1 §Ustalenia); returns when regulatory supplies the IFRA allergen data |
| E6 | Import of legal limits from CosIng | – | E3 | deferred | – | the first release keeps limits as a manual dictionary (product grilling 2026-12-03); returns when regulatory asks for the import |
| E7 | Start a variant from a not-selected variant | FR-34 | E3 | deferred | – | Could (CR-003); returns when the product owner asks for it after the first release |

## Done
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E1 | Prototype v1 on mocks | – | – | done | #5 | – |
| US-01 | Walking skeleton: layout, navigation, role switch and formula list on mocks | FR-05, FR-20 | – | done | #6 | – |
| US-02 | Raw material catalogue and ingredient dictionary with limits | FR-03, FR-04, FR-28 | US-01 | done | #11 | FR-02 replaced by FR-30 (CR-002): T-01 removes the prices |
| US-03 | Create a formula and edit its phases and lines with the live total and water q.s. | FR-06, FR-07, FR-08, FR-09 | US-02 | done | #14 | – |
| US-04 | Live limit check per ingredient with warnings, product type changes and the compliance flag | FR-10, FR-25, FR-27, FR-29 | US-03 | done | #17 | – |
| US-05 | Submit, withdraw, approve or return a version, with limit blocks and deviations | FR-12, FR-13, FR-14, FR-15 | US-04 | done | #20 | one draft at a time; the approval flow lets US-06 turn the draft into a variant without rework (CR-003) |
| US-06 | Parallel variants of a formula, one approved as the next version, and the side-by-side comparison of two variants | FR-32, FR-33 | US-05 | done | #29 | replaces new versions (FR-16 → FR-32, CR-003) |
| US-07 | Batch scaling and batch cost | FR-17 | US-03 | done | #18 | FR-18 withdrawn (CR-002): T-01 removes the batch cost |
| US-08 | Formula sheet preview and marketing view | FR-19, FR-31 | US-05 | done | #37 | – |
| US-09 | Copy a formula, take over and discard a draft | FR-22, FR-23, FR-35 | US-06 | done | #34 | FR-24 replaced by FR-35 (CR-004) |
| T-01 | Remove the batch cost and the raw material prices from the prototype and its sample data | FR-30 | – | done | #24 | CR-002; done before the P2 acceptance |
