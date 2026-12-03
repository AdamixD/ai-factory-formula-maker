# Roadmap – formula-maker

## Stage
- Current: P1
- Stages: P0a, P0b, P1, P2, P3, P4, P5
- Gate: P2 – the product owner accepts prototype v1 (af-prototype)
- Done when: every Now item is done

## Now
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E1 | Prototype v1 on mocks | – | – | in-progress | #5 | – |
| US-01 | Walking skeleton: layout, navigation, role switch and formula list on mocks | FR-05, FR-20 | – | done | #6 | – |
| US-02 | Raw material catalogue and ingredient dictionary with limits | FR-02, FR-03, FR-04, FR-28 | US-01 | in-progress | #11 | – |
| US-03 | Create a formula and edit its phases and lines with the live total and water q.s. | FR-06, FR-07, FR-08, FR-09 | US-02 | planned | – | – |
| US-04 | Live limit check per ingredient with warnings, product type changes and the compliance flag | FR-10, FR-25, FR-27, FR-29 | US-03 | planned | – | – |
| US-05 | Submit, withdraw, approve or return a version, with limit blocks and deviations | FR-12, FR-13, FR-14, FR-15 | US-04 | planned | – | – |
| US-06 | New versions, copy a formula, take over and discard a draft | FR-16, FR-22, FR-23, FR-24 | US-05 | planned | – | – |
| US-07 | Batch scaling and batch cost | FR-17, FR-18 | US-03 | planned | – | – |
| US-08 | Formula sheet preview and marketing view | FR-19, FR-21 | US-05 | planned | – | – |

## Next
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E2 | P2 acceptance of prototype v1 | FR-02, FR-03, FR-04, FR-05, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-16, FR-17, FR-18, FR-19, FR-20, FR-21, FR-22, FR-23, FR-24, FR-25, FR-27, FR-28, FR-29 | E1 | planned | – | – |
| E3 | P3 data model and contract 0.x | – | E2 | needs-clarification | – | where users and their roles come from (the company's user directory?); the formula-sheet payload agreed with report-service; decide-at: P3 |

## Later
| ID | Item | FR | After | State | Issue | Notes |
|---|---|---|---|---|---|---|
| E4 | Backend against contract 0.x | – | E3 | deferred | – | outside this proof of concept, which stops after P3; returns when the product owner starts P4 |
| E5 | Fragrance allergen declaration from raw material compositions | FR-26 | E3 | deferred | – | second step (SRC-04@v1 §Ustalenia); returns when regulatory supplies the IFRA allergen data |
| E6 | Import of legal limits from CosIng | – | E3 | deferred | – | the first release keeps limits as a manual dictionary (product grilling 2026-12-03); returns when regulatory asks for the import |
