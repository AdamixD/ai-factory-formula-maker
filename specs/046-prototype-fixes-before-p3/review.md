# Review record: 046-prototype-fixes-before-p3

## Round 1 – 2026-12-05 – `4e8cf7d`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | docs/requirements/requirements.md:54 | II | The branch implements FR-36 (the different-total marker), but its row is still `accepted`; the register's flow sets `implemented` in the pull request that implements it (as e9dce9f did for FR-32 and FR-33). | fixed in `1922676` |
| R1-2 | P1 | spec | web/src/domain/formula.test.ts:25 | AC US3/2 | No test covers a formula whose only open variant is submitted and has a pending deviation request matching "Przesłana" and "Odstępstwo do decyzji"; the new tests cover only the draft case (KN-07 v3 A). | fixed in `1922676` |
| R1-3 | P1 | ui | web/e2e/formula-approval.spec.ts:171 | AC US3/1; docs/tech.md "End-to-end" | The list filtered by "W toku: Szkic" with KN-07 listed is the visible outcome of AC US3/1, but the test asserts the row without `checkState`: no axe scan and no baseline for that state. | fixed in `1922676` |
| R1-4 | P1 | spec | specs/046-prototype-fixes-before-p3/spec.md:91 | III | The edge case on marketing cites FR-21, which is `deprecated (→ FR-31)`. | fixed in `1922676` |
| R1-5 | P2 | spec | docs/roadmap.md:14 | V | T-03 is still `ready` although this branch carries out the item; earlier feature pull requests moved their item's state in the same change. | fixed in `1922676` |
| R1-6 | P3 | spec | web/src/domain/comparison.test.ts:36 | AC US1/4 | `identical === false` is asserted only where lines differ too; nothing isolates AC US1/4 (totals differ, no line does), so the new `difference === null &&` condition is not shown to be needed. | fixed in `1922676` |
| R1-7 | P3 | spec | specs/046-prototype-fixes-before-p3/spec.md:43 | – | The spec says the content runs "about 16 px" past the card; research.md R2 measured 14.4 px and plan.md says 14 px. | fixed in `1922676` |
| R1-8 | P3 | standards | web/src/domain/comparison.ts:4 | – | The edited header comments are not reflowed: comparison.ts line 4 is 135 characters while the block keeps near 95; ComparisonPage.tsx:22 breaks after 40 characters. | fixed in `1922676` |

Verdict: blocked

## Round 2 – 2026-12-05 – `1922676`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P3 | ui | web/e2e/__screenshots__/formula-approval.spec.ts/list-filtered-by-drafts-with-a-deviation-to-decide-light.png | ui-patterns (visibility of system status) | Filtered by "W toku: Szkic", KN-07's cell shows "v3: 2 warianty", "Przesłana" and "Odstępstwo do decyzji" only (the furthest state, US-06 Clarification 6), so nothing in the row says why it matches "Szkic"; the capture also leaves out the filter control. | deferred: #27 |
| R2-2 | P3 | standards | web/src/domain/formula.test.ts:44 | – | The new ŻM-04 test builds its pending request on one line of about 170 characters while the KN-07 test above builds the same fixture one field per line; a small helper would keep them consistent. | open |

Verdict: pass with remarks
