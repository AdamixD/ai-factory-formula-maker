# Review record: 029-parallel-variants

## Round 1 – 2026-12-04 – `9f88303`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | data | docs/domain-model.md:134 | II; FR-15; BR-25 | A pending deviation request of a variant closed as not selected stops waiting (spec FR-005), but the deviation lifecycle and BR-25 have no such end, and the record keeps `decision: null`, so `deviationState` still says pending. | open |
| R1-2 | P1 | spec | web/src/features/formulas/VersionsTable.tsx:177 | FR-005, AC US2/3 | After v3 B is approved, the not-selected v3 A still shows "Odstępstwo do decyzji" in "Wersje": its expired request is still counted as pending. | open |
| R1-3 | P1 | spec | web/src/features/formulas/Approval.tsx:45 | FR-007, Clarification 1 | "Zatwierdzanie" names an approved or superseded variant "v3 (wariant B)"; "wariant B" belongs only in "Wersje" and "Historia". | open |
| R1-4 | P1 | spec | docs/structure.md:134 | II | The pages of the product lack `/formulas/$number/compare` and still describe "Wersje" and `?version=` as before. | open |
| R1-5 | P1 | spec | web/src/mocks/handlers/variants.test.ts | AC US1/7, FR-004 | No test shows that work on one variant leaves the other unchanged, nor that a deviation accepted for one variant does not count for another. | open |
| R1-6 | P1 | standards | web/src/features/formulas/ComparisonPage.tsx:46 | AC US3/2; Clarification "Sample KN-07 v3 B" | No screen test shows "tylko w …", the group of right-only lines or "inna faza"; the spec promises a test that adds a line to a new variant. | open |
| R1-7 | P1 | standards | web/src/features/formulas/VersionsTable.tsx:108 | AC US1/5 | "Nowy wariant" disabled at Z with its reason, and the mock's refusal at Z, are not tested. | open |
| R1-8 | P1 | ui | web/e2e/formula-variants.spec.ts:12 | AC US3/2, AC US3/3, AC US3/5, AC US3/6, AC US1/3, AC US1/5 | Several visible states end in no `checkState`: markers on one side only, an unknown version, swapped sides, marketing without access, choosing the source of a variant, Z; no capture shows the "Porównanie" page as a whole. | open |
| R1-9 | P1 | ui | web/src/features/formulas/VersionsTable.tsx:123 | UX-TABLE-01 | "Wersje" adds row selection built from `Table` and `Checkbox` instead of the data-table block's selection, with no request to core linked. | open |
| R1-10 | P1 | ui | web/src/features/formulas/Approval.tsx:68 | AC US2/4 | The not-selected notice differs from the scenario text (separate title, locale date); the screen follows UX-TEXT-01, so the spec text is to change. | open |
| R1-11 | P2 | data | web/src/domain/formula.ts:104 | BR-10 | The refinement accepts open variants of any number above the approved ones, not only the next number. | open |
| R1-12 | P2 | data | docs/domain-model.md:69 | FR-32 | No relationship between a variant and the version it was started from; the source is kept only as a display name. | open |
| R1-13 | P2 | standards | web/src/features/formulas/VersionsTable.tsx:66 | – | The new variant's name and key are built by hand; the key pattern is repeated in several files and a test. | open |
| R1-14 | P2 | spec | web/src/mocks/handlers/variants.test.ts | AC US2/5, SC-001 | No test approves or returns the other variant after one is approved, nor approves two submitted variants independently. | open |
| R1-15 | P2 | ui | web/src/features/formulas/VersionsTable.tsx:146 | ui-patterns heuristic 4 | The shown version's row uses the selected tint, which reads as ticked next to the tick boxes. | open |
| R1-16 | P2 | ui | web/src/features/formulas/VersionsTable.tsx:152 | UX-ACT-05 | With two rows ticked the other boxes are disabled without saying why or how to change the choice. | open |
| R1-17 | P2 | ui | web/src/features/formulas/VersionsTable.tsx:96 | ui-patterns heuristic 4 | "Porównaj" loses its border when it becomes an enabled link. | open |
| R1-18 | P2 | ui | web/src/features/formulas/cells.tsx:29 | E4 | "v3: 2 warianty" wraps its badges onto up to three lines, so list rows vary in height. | open |
| R1-19 | P3 | data | docs/domain-model.md:94 | – | BR-10 carries presentation detail and a fact of the sample data. | open |
| R1-20 | P3 | data | web/src/domain/approval.ts:51 | – | "expired" and "lapsed" are mixed for one idea; the term is not in the glossary. | open |
| R1-21 | P3 | standards | web/src/domain/approval.ts:49 | – | `created.from` keeps a name, `not-selected.selected` a key. | open |
| R1-22 | P3 | standards | web/src/features/formulas/VersionsTable.tsx:45 | – | File `VersionsTable.tsx` exports `Versions`; the plan and tasks name other files. | open |
| R1-23 | P3 | spec | specs/029-parallel-variants/tasks.md:82 | – | T018 is open and no quickstart walkthrough is recorded. | open |
| R1-24 | P3 | spec | specs/029-parallel-variants/spec.md:103 | – | US4's Independent Test lists the authors in another order than the screen. | open |
| R1-25 | P3 | spec | docs/tech.md:45 | II | The end-to-end row does not name the product's fixed test time. | open |
| R1-26 | P3 | ui | web/src/features/formulas/VersionsTable.tsx:28 | – | "Zaznacz dwie wersje, aby je porównać." appears twice in "Wersje". | open |

Verdict: blocked
