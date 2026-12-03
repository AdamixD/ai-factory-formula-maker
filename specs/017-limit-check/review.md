# Review record: 017-limit-check

## Round 1 – 2026-12-03 – `0a769f9`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | ui | web/e2e/formula-limits.spec.ts | AC US1/3, AC US1/8, AC US2/5, AC US3/4, AC US3/7, AC US4/2, AC US4/3 | Visible outcomes without an end-to-end state ending in `checkState`: Phenoxyethanol at 0,8 "W limicie" without the line mark, ŻM-04 v2 submitted with its hints, the list still leave-on after v3 becomes rinse-off, the flag gone after Xanthan Gum's limit is raised, KN-07 v1 superseded without a flag, the confirmation naming an already flagged BL-05 v1 or no formula. | fixed in `fa8c30f` |
| R1-2 | P2 | standards | web/src/features/formulas/Composition.tsx:91 | – | The INCI key normalisation is repeated in Composition.tsx, LimitTable.tsx:31 and the private `keyOf` of domain/limit-check.ts; the flag in the table works only while the copies agree. | fixed in `fa8c30f` |
| R1-3 | P2 | spec | web/src/domain/limit-check.test.ts:331 | AC US1/7 | The second half of the scenario (a total below a number that also has a text condition shows "W limicie" with the warning) is untested. | fixed in `fa8c30f` |
| R1-4 | P2 | spec | web/src/features/ingredients/LimitForm.test.tsx:44 | AC US4/4 | No test checks that the formulas named in the confirmation carry the flag on the list after the lower limit is saved. | fixed in `fa8c30f` |
| R1-5 | P2 | ui | web/src/features/formulas/CompositionTable.tsx:90 | ui-patterns heuristic 4 | On BL-05 v1 the S-015 line mark is amber while the alert and the Xanthan Gum row are red with the compliance flag: one ingredient, two severities. | fixed in `fa8c30f` |
| R1-6 | P3 | standards | web/src/domain/formula.ts:86 | – | `openVersion` repeats the `find` of `open` on the next line. | fixed in `fa8c30f` |
| R1-7 | P3 | standards | web/src/features/ingredients/labels.ts:4 | – | The comment points to `@/lib/limits`, which does not exist. | fixed in `fa8c30f` |
| R1-8 | P3 | spec | specs/017-limit-check/tasks.md:42 | I | T011, T014, T017 and T019 (and the plan's tree) name test files the work does not use. | fixed in `fa8c30f` |
| R1-9 | P3 | ui | web/src/features/formulas/LimitTable.tsx:81 | ui-patterns text-overflow | "q.s. do pH 5,0–5,5" breaks inside the range in the narrow "Limit" column. | fixed in `fa8c30f` |
| R1-10 | P3 | ui | web/src/features/formulas/LimitTable.tsx:41 | ui-patterns heuristic 4 | "niezgodny z aktualnym limitem" is the only lowercase badge of the table. | fixed in `fa8c30f` |
| R1-11 | P3 | ui | web/src/features/formulas/ProductType.tsx:18 | ui-patterns heuristic 4 | The formula page writes "leave-on"/"rinse-off" while the dictionary's shared term is "Leave-on"/"Rinse-off". | carried: R2-1 |
| R1-12 | P3 | ui | web/src/features/formulas/ComplianceAlert.tsx:40 | UX-TEXT-02 | The ingredient line of the alert has no full stop, so the note reads as its continuation. | fixed in `fa8c30f` |
| R1-13 | P3 | ui | web/src/features/formulas/FormulaPage.tsx:41 | ui-patterns heuristic 6 | The product type under the version number in "Wersje" has no label. | fixed in `fa8c30f` |

Verdict: blocked

## Round 2 – 2026-12-03 – `53feb10`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P3 | ui | web/src/features/formulas/ProductType.tsx:18 | ui-patterns heuristic 4 | The formula page writes "leave-on"/"rinse-off" (also "dla typu produktu leave-on", "typ leave-on") while the dictionary's shared term is "Leave-on"/"Rinse-off". | deferred: #15 |
| R2-2 | P3 | standards | web/src/domain/limit-check.ts:32 | – | `inciKey` is exported but used only inside the module, which keeps the alias `keyOf` as a second name. | deferred: #15 |
| R2-3 | P3 | standards | web/src/features/formulas/LimitTable.tsx:28 | – | `isFlagged` is imported as `flaggedIn` only because a local variable takes its name. | deferred: #15 |
| R2-4 | P3 | spec | specs/017-limit-check/spec.md:27 | AC US3/2 | The spec and T015 quote "niezgodny z aktualnym limitem" in lowercase; the badge now reads "Niezgodny z aktualnym limitem". | deferred: #15 |
| R2-5 | P3 | spec | specs/017-limit-check/plan.md:95 | I | The plan's tree and T019 do not name formula-new.spec.ts, whose baselines the branch changes. | deferred: #15 |
| R2-6 | P3 | ui | web/src/features/ingredients/LimitForm.tsx:91 | – | The lower-limit confirmation breaks "BL-05 v1" at its hyphen ("BL-" / "05 v1."). | deferred: #15 |

Verdict: pass with remarks

## Round 3 – 2026-12-03 – `397e850`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P2 | ui | web/e2e/formula-editor.spec.ts:113 | – | "second q.s. refused" captures the dialog's form, which the long error message widens about 17 px past the dialog, so the baseline keeps a strip of the page behind and locks in the overflow (the cause of #15 R7-1). | deferred: #15 |
| R3-2 | P3 | ui | web/e2e/formula-editor.spec.ts:42 | – | The editing dialogs capture the inner form, not the dialog, so their baselines leave out its surface and crop the focus ring in "phase description dialog"; the alert dialogs capture the whole popup. | deferred: #15 |
| R3-3 | P3 | standards | web/e2e/formula-editor.spec.ts:112 | – | A per-call comment repeats the file-level note on dialog captures and calls the issue "review #17". | deferred: #15 |
| R3-4 | P3 | standards | web/e2e/formula-editor.spec.ts:6 | – | The note on dialog captures sits above the file's header comment. | deferred: #15 |

Verdict: pass with remarks
