# Review record: 029-parallel-variants

## Round 1 – 2026-12-04 – `9f88303`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | data | docs/domain-model.md:134 | II; FR-15; BR-25 | A pending deviation request of a variant closed as not selected stops waiting (spec FR-005), but the deviation lifecycle and BR-25 have no such end, and the record keeps `decision: null`, so `deviationState` still says pending. | fixed in `b2d6896` |
| R1-2 | P1 | spec | web/src/features/formulas/VersionsTable.tsx:177 | FR-005, AC US2/3 | After v3 B is approved, the not-selected v3 A still shows "Odstępstwo do decyzji" in "Wersje": its expired request is still counted as pending. | fixed in `b2d6896` |
| R1-3 | P1 | spec | web/src/features/formulas/Approval.tsx:45 | FR-007, Clarification 1 | "Zatwierdzanie" names an approved or superseded variant "v3 (wariant B)"; "wariant B" belongs only in "Wersje" and "Historia". | fixed in `b2d6896` |
| R1-4 | P1 | spec | docs/structure.md:134 | II | The pages of the product lack `/formulas/$number/compare` and still describe "Wersje" and `?version=` as before. | fixed in `b2d6896` |
| R1-5 | P1 | spec | web/src/mocks/handlers/variants.test.ts | AC US1/7, FR-004 | No test shows that work on one variant leaves the other unchanged, nor that a deviation accepted for one variant does not count for another. | fixed in `b2d6896` |
| R1-6 | P1 | standards | web/src/features/formulas/ComparisonPage.tsx:46 | AC US3/2; Clarification "Sample KN-07 v3 B" | No screen test shows "tylko w …", the group of right-only lines or "inna faza"; the spec promises a test that adds a line to a new variant. | fixed in `b2d6896` |
| R1-7 | P1 | standards | web/src/features/formulas/VersionsTable.tsx:108 | AC US1/5 | "Nowy wariant" disabled at Z with its reason, and the mock's refusal at Z, are not tested. | fixed in `b2d6896` |
| R1-8 | P1 | ui | web/e2e/formula-variants.spec.ts:12 | AC US3/2, AC US3/3, AC US3/5, AC US3/6, AC US1/3, AC US1/5 | Several visible states end in no `checkState`: markers on one side only, an unknown version, swapped sides, marketing without access, choosing the source of a variant, Z; no capture shows the "Porównanie" page as a whole. | fixed in `cd0dd10` |
| R1-9 | P1 | ui | web/src/features/formulas/VersionsTable.tsx:123 | UX-TABLE-01 | "Wersje" adds row selection built from `Table` and `Checkbox` instead of the data-table block's selection, with no request to core linked. | overridden: Tabela Wersje pokazuje 2–6 wersji jednej receptury, więc wyszukiwarka, stronicowanie i akcje zbiorcze nic nie dają; brak opcji »najwyżej dwa zaznaczone« w DataTable idzie do core jako obserwacja. |
| R1-10 | P1 | ui | web/src/features/formulas/Approval.tsx:68 | AC US2/4 | The not-selected notice differs from the scenario text (separate title, locale date); the screen follows UX-TEXT-01, so the spec text is to change. | fixed in `b2d6896` |
| R1-11 | P2 | data | web/src/domain/formula.ts:104 | BR-10 | The refinement accepts open variants of any number above the approved ones, not only the next number. | fixed in `b2d6896` |
| R1-12 | P2 | data | docs/domain-model.md:69 | FR-32 | No relationship between a variant and the version it was started from; the source is kept only as a display name. | fixed in `b2d6896` |
| R1-13 | P2 | standards | web/src/features/formulas/VersionsTable.tsx:66 | – | The new variant's name and key are built by hand; the key pattern is repeated in several files and a test. | fixed in `b2d6896` |
| R1-14 | P2 | spec | web/src/mocks/handlers/variants.test.ts | AC US2/5, SC-001 | No test approves or returns the other variant after one is approved, nor approves two submitted variants independently. | fixed in `b2d6896` |
| R1-15 | P2 | ui | web/src/features/formulas/VersionsTable.tsx:146 | ui-patterns heuristic 4 | The shown version's row uses the selected tint, which reads as ticked next to the tick boxes. | fixed in `b2d6896` |
| R1-16 | P2 | ui | web/src/features/formulas/VersionsTable.tsx:152 | UX-ACT-05 | With two rows ticked the other boxes are disabled without saying why or how to change the choice. | fixed in `b2d6896` |
| R1-17 | P2 | ui | web/src/features/formulas/VersionsTable.tsx:96 | ui-patterns heuristic 4 | "Porównaj" loses its border when it becomes an enabled link. | fixed in `b2d6896` |
| R1-18 | P2 | ui | web/src/features/formulas/cells.tsx:29 | E4 | "v3: 2 warianty" wraps its badges onto up to three lines, so list rows vary in height. | fixed in `a3653ef` |
| R1-19 | P3 | data | docs/domain-model.md:94 | – | BR-10 carries presentation detail and a fact of the sample data. | fixed in `b2d6896` |
| R1-20 | P3 | data | web/src/domain/approval.ts:51 | – | "expired" and "lapsed" are mixed for one idea; the term is not in the glossary. | carried: R2-6 |
| R1-21 | P3 | standards | web/src/domain/approval.ts:49 | – | `created.from` keeps a name, `not-selected.selected` a key. | fixed in `b2d6896` |
| R1-22 | P3 | standards | web/src/features/formulas/VersionsTable.tsx:45 | – | File `VersionsTable.tsx` exports `Versions`; the plan and tasks name other files. | fixed in `b2d6896` |
| R1-23 | P3 | spec | specs/029-parallel-variants/tasks.md:82 | – | T018 is open and no quickstart walkthrough is recorded. | fixed in `085f3d4` |
| R1-24 | P3 | spec | specs/029-parallel-variants/spec.md:103 | – | US4's Independent Test lists the authors in another order than the screen. | fixed in `b2d6896` |
| R1-25 | P3 | spec | docs/tech.md:45 | II | The end-to-end row does not name the product's fixed test time. | fixed in `b2d6896` |
| R1-26 | P3 | ui | web/src/features/formulas/VersionsTable.tsx:28 | – | "Zaznacz dwie wersje, aby je porównać." appears twice in "Wersje". | fixed in `b2d6896` |

Verdict: blocked

## Round 2 – 2026-12-04 – `cd0dd10`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P1 | ui | web/e2e/__screenshots__/formula-limits.spec.ts/bl-05-compliant-again-light.png | core ADR-0037 | The light baseline taken from CI run 47353889080 froze the toast "Zapisano limit" over the table; nothing in the range changes that screen, the dark one was not updated. | fixed in `1af77b6` |
| R2-2 | P1 | ui | web/src/features/formulas/labels.ts:502 | AC US2/3 | The expired request ("Prośba wygasła" in the limit table of a not-selected variant) is a new visible state that no end-to-end test reaches. | fixed in `1af77b6` |
| R2-3 | P2 | data | docs/domain-model.md:70 | FR-32; core ADR-0038 | The new relationship gives every variant exactly one source; a first "v1 A" and the sample drafts have none (0..1). | fixed in `1af77b6` |
| R2-4 | P2 | data | docs/domain-model.md:70 | core ADR-0038 | The row names `variant`, which is no concept of its own (a formula version), and the erDiagram lacks the relationship. | fixed in `1af77b6` |
| R2-5 | P2 | standards | web/src/domain/approval.ts:91 | FR-005 | No test checks that `deviationState` returns "expired" or that the badge shows. | fixed in `1af77b6` |
| R2-6 | P2 | standards | web/src/domain/formula.ts:112 | BR-10 | No test fails if open variants may take a number other than the next one. | fixed in `1af77b6` |
| R2-7 | P3 | data | web/src/domain/approval.ts:49 | – | Comments still call the expiry of a request "the lapse" (also History.tsx:12). | fixed in `1af77b6` |
| R2-8 | P3 | data | docs/GLOSSARY.md:18 | – | "expired deviation request" is out of alphabetical order. | fixed in `1af77b6` |
| R2-9 | P3 | standards | web/src/features/formulas/ComparisonPage.tsx:128 | – | `cn(buttonVariants(…))` with one argument looks like a no-op. | fixed in `1af77b6` |
| R2-10 | P3 | standards | web/src/features/formulas/columns.tsx:640 | – | The author cell splits the display string `row.author` on ", ". | carried: R3-5 |
| R2-11 | P3 | spec | specs/029-parallel-variants/quickstart.md:7 | – | Step 1 lists the authors in the old order. | fixed in `1af77b6` |
| R2-12 | P3 | ui | web/src/features/formulas/columns.tsx:59 | E4 | Row heights still vary: ŻM-04 wraps "Przesłana", the authors wrap with the sidebar collapsed. | carried: R3-6 |

Verdict: blocked

## Round 3 – 2026-12-04 – `1af77b6`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P2 | ui | web/e2e/formula-variants.spec.ts:169 | AC US2/3 | No end-to-end check that the formula list drops "Odstępstwo do decyzji" once the variant with the request is not selected. | deferred: #32 |
| R3-2 | P3 | data | docs/domain-model.md:23 | – | The erDiagram label of the variant-source relationship differs from its table row. | deferred: #32 |
| R3-3 | P3 | standards | web/src/features/formulas/useApproval.tsx:157 | – | The open-variant check repeats `isOpen` of domain/formula.ts. | deferred: #32 |
| R3-4 | P3 | standards | web/src/features/formulas/LimitTable.tsx:155 | – | `open` now also covers `not_selected`; the name misleads. | deferred: #32 |
| R3-5 | P3 | standards | web/src/features/formulas/columns.tsx:64 | – | The author cell splits the display string `row.author` on ", ". | deferred: #32 |
| R3-6 | P3 | ui | web/src/features/formulas/columns.tsx:59 | E4 | List row heights vary: ŻM-04 wraps "Przesłana", the authors wrap with the sidebar collapsed. | deferred: #32 |

Verdict: pass with remarks
