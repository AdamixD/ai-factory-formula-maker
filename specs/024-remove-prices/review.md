# Review record: 024-remove-prices

## Round 1 – 2026-12-04 – `f986e04`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | docs/roadmap.md:17 | I | The roadmap refresh (US-05 `done`, US-06 `ready` with #29) is in the range but in neither the spec, the plan nor the tasks; the Assumptions say only T-01's state changes. | fixed in `9bbda3e` |
| R1-2 | P1 | ui | web/src/features/raw-materials/RawMaterialsPage.tsx:66 | FR-002, AC US2/1, SC-001 | The "Surowce" page description still says the catalogue holds a price ("z ceną i składem INCI"). | fixed in `9bbda3e` |
| R1-3 | P3 | spec | web/e2e/raw-material.spec.ts:46 | AC US2/3 | No test checks that the edit form has no price field and no description about a price date. | fixed in `9bbda3e` |
| R1-4 | P3 | standards | web/src/mocks/store.ts:131 | – | Removing `priceOf` also removed the check that a line's raw material is in the catalogue; a missing one now falls back silently. | fixed in `9bbda3e` |
| R1-5 | P3 | standards | web/src/features/raw-materials/columns.tsx:36 | – | The comment on the trade name cell no longer gives a reason for the layout. | fixed in `9bbda3e` |
| R1-6 | P3 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:197 | – | The description of "Dane surowca" only repeats the labels beside it. | fixed in `9bbda3e` |
| R1-7 | P3 | ui | web/src/features/formulas/Batch.tsx:153 | – | With a q.s. line without a share, "Suma mas" and "Różnica" carry no mark that they are incomplete; only the alert says it. | carried: R2-1 |

Verdict: blocked

## Round 2 – 2026-12-04 – `003eb3c`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P3 | ui | web/src/features/formulas/Batch.tsx:153 | – | With a q.s. line without a share, "Suma mas" and "Różnica" carry no mark that they are incomplete; only the alert says it. | deferred: #30 |

Verdict: pass with remarks
