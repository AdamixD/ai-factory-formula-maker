# Review record: 034-copy-take-over-discard

## Round 1 – 2026-12-04 – `102bea8`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | web/e2e/__screenshots__/formula.spec.ts/kn-07-details-light.png | FR-012 (spec), Clarification 7 | The spec says no existing page screenshot changes, but 30 existing baselines change because of the new "Odrzuć wariant" and "Kopiuj recepturę" buttons; research R8 and T016 plan it without an amended clarification. | fixed in `f86205b` |
| R1-2 | P0 | ui | web/src/features/formulas/Approval.tsx:142 | UX-ACT-02 | "Odrzuć wariant" starts an irreversible discard but is drawn as a neutral outline button; destructive actions use the destructive style. | fixed in `c8faaa6` |
| R1-3 | P1 | spec | web/src/mocks/handlers/drafts.ts:84 | spec Edge Cases, FR-010 | A discard after someone else took the variant over answers 403 without a reason, so the dialog shows only the generic failure instead of "Wariant ma już innego autora.". | fixed in `c8faaa6` |
| R1-4 | P1 | spec | web/src/features/formulas/useApproval.tsx:123 | spec Edge Cases | After a stale take-over or discard the page does not reload the formula, and the reasons differ from the spec ("Wariant ma już innego autora." / "Wariant nie jest już szkicem."). | fixed in `c8faaa6` |
| R1-5 | P1 | spec | web/src/domain/draft.ts:48 | Clarifications 1, 5, 6 | Three texts with names differ from the wording the product owner agreed ("Przejęty od …", "odrzucił …", "… przez …"); research R4 changed them without the product owner's confirmation. | fixed in `c8faaa6` |
| R1-6 | P1 | spec | – | AC US3/5 | No test shows that a copy keeps a line of an inactive raw material and warns in "Skład". | fixed in `c8faaa6` |
| R1-7 | P1 | standards | web/src/features/formulas/Drafts.test.tsx:92 | FR-009 (spec) | The assertion looks for an option in the "Wersje" table, where the closed select renders none, so it cannot fail; nothing tests that the version choice leaves out a discarded variant. | fixed in `c8faaa6` |
| R1-8 | P1 | standards | web/src/features/formulas/ComparisonPage.tsx:104 | FR-009 (spec) | No test opens the comparison or the formula page with a discarded key in the address. | fixed in `c8faaa6` |
| R1-9 | P1 | data | docs/domain-model.md:38 | BR-12, BR-26, core ADR-0038 | The reserved formula number has no concept, and the formula no lifecycle, though BR-26 lets a formula be discarded. | fixed in `c8faaa6` |
| R1-10 | P1 | data | docs/domain-model.md:112 | FR-24 | BR-26 keeps a discarded variant on record while FR-24 says "delete"; the departure is not noted. | fixed in `c8faaa6` |
| R1-11 | P1 | data | specs/034-copy-take-over-discard/data-model.md:37 | BR-26, NFR-02 | Discarding a formula removes it with its versions, so the record of variants discarded earlier is lost; the model does not decide it. | fixed in `c8faaa6` |
| R1-12 | P1 | ui | web/e2e/formula-drafts.spec.ts:104 | AC US3/2 | The copy dialog is captured only as its header; no baseline shows the number and name fields with the prefilled name. | fixed in `c8faaa6` |
| R1-13 | P1 | ui | web/e2e/formula-drafts.spec.ts:32 | AC US1/1, AC US1/3 | No capture shows "Zatwierdzanie" offering "Przejmij wariant", nor the section after the take-over. | fixed in `c8faaa6` |
| R1-14 | P1 | ui | web/e2e/formula-drafts.spec.ts | AC US3/4 | No end-to-end state shows the copy dialog refusing a number at its field. | fixed in `c8faaa6` |
| R1-15 | P2 | spec | docs/requirements/requirements.md:42 | II | FR-24 is `implemented` but still says "delete" while the product keeps a record. | fixed in `c8faaa6` |
| R1-16 | P2 | standards | web/src/mocks/handlers/drafts.ts:110 | – | No test of the refusal to copy a discarded variant. | fixed in `c8faaa6` |
| R1-17 | P2 | standards | web/src/mocks/handlers/drafts.ts:117 | – | The copy builds the same first draft literal as the create handler. | fixed in `c8faaa6` |
| R1-18 | P2 | data | docs/domain-model.md:95 | BR-09, BR-26 | BR-09's definition of editors does not include the authors before a take-over. | fixed in `c8faaa6` |
| R1-19 | P2 | data | docs/domain-model.md:136 | BR-26 | The deviation lifecycle has no end for a request whose variant is discarded. | fixed in `c8faaa6` |
| R1-20 | P2 | data | docs/domain-model.md:70 | FR-22, BR-26 | The model does not say how the source of a copy survives the discard of its formula. | fixed in `c8faaa6` |
| R1-21 | P2 | ui | web/e2e/formula-drafts.spec.ts:19 | UX-ACT-03 | The confirmation captures keep only the header; no baseline shows the confirm buttons, including the destructive one. | fixed in `c8faaa6` |
| R1-22 | P3 | standards | web/src/features/formulas/useApproval.tsx:267 | – | `version?.author.id ?? ""` sends an empty author instead of making the impossible case explicit. | fixed in `c8faaa6` |
| R1-23 | P3 | standards | web/src/domain/draft.ts:47 | – | The medium date format repeats `createFormat("pl")`. | carried: R2-5 |
| R1-24 | P3 | data | docs/domain-model.md:96 | BR-10 | BR-10's naming rule leaves out discarded variants. | fixed in `c8faaa6` |
| R1-25 | P3 | spec | docs/structure.md:139 | II | The page description does not mention "Kopiuj recepturę". | fixed in `c8faaa6` |
| R1-26 | P3 | spec | docs/GLOSSARY.md:57 | II | "variant" does not say that its author may discard it. | fixed in `c8faaa6` |
| R1-27 | P3 | spec | specs/034-copy-take-over-discard/tasks.md:77 | I | T016 and T017 are unchecked though done. | fixed in `c8faaa6` |
| R1-28 | P3 | spec | specs/034-copy-take-over-discard/tasks.md:26 | I | T005 and T006 name files the range does not change. | fixed in `c8faaa6` |
| R1-29 | P3 | ui | web/src/features/formulas/VersionsTable.tsx:146 | heuristic 6 | "Kopiuj recepturę" does not say that it copies the version shown, not a ticked one. | carried: R2-10 |

Verdict: blocked

## Round 2 – 2026-12-04 – `f86205b`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P1 | spec | web/src/mocks/handlers/drafts.ts:37 | spec Edge Cases | When the whole formula is discarded meanwhile, a take-over or discard answers 404, so the dialog shows the generic failure instead of "Wariant nie jest już szkicem." and the page stays on a formula that no longer exists. | fixed in `29af2d9` |
| R2-2 | P2 | data | docs/GLOSSARY.md:47 | core ADR-0038 | "reserved formula number" and "discarded variant" leave out the kept record of the formula that the domain model and CR-004 rest on. | fixed in `29af2d9` |
| R2-3 | P2 | data | docs/domain-model.md:59 | BR-26, FR-35 | No relationship records who discards a variant, who takes it over or who reserved a number. | fixed in `29af2d9` |
| R2-4 | P3 | standards | web/src/features/formulas/useApproval.tsx:211 | – | `getFormula(number).catch(() => null)` drops a failed reload without saying so. | fixed in `29af2d9` |
| R2-5 | P3 | standards | web/src/domain/draft.ts:47 | – | The medium date format repeats `createFormat("pl")`. | carried: R3-2 |
| R2-6 | P3 | data | docs/domain-model.md:59 | – | The relationship of the reserved formula number is missing from the erDiagram. | fixed in `29af2d9` |
| R2-7 | P3 | data | docs/domain-model.md:72 | – | The Origin cell of the copy relationship holds a rule in prose instead of IDs. | fixed in `29af2d9` |
| R2-8 | P3 | spec | specs/034-copy-take-over-discard/tasks.md:78 | I | T017 still says FR-24 is `implemented`. | fixed in `29af2d9` |
| R2-9 | P3 | spec | web/src/features/formulas/useApproval.tsx:227 | III | Comments still cite the deprecated FR-24 for the discard (also web/src/api/formulas.ts:103). | carried: R3-4 |
| R2-10 | P3 | ui | web/src/features/formulas/VersionsTable.tsx:146 | heuristic 6 | "Kopiuj recepturę" does not say that it copies the version shown, not a ticked one. | carried: R3-5 |
| R2-11 | P3 | ui | web/e2e/formula-drafts.spec.ts:108 | heuristic: baseline legibility | The copy captures use the form as region, which cuts the field borders and focus ring at its edge. | carried: R3-6 |

Verdict: blocked

## Round 3 – 2026-12-04 – `29af2d9`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P2 | data | docs/domain-model.md:34 | core ADR-0038 | The erDiagram line of the reserved formula number has its cardinalities reversed against its Relationships row (`RESERVED_FORMULA_NUMBER \|o--\|\| FORMULA`). | deferred: #35 |
| R3-2 | P3 | standards | web/src/domain/draft.ts:47 | – | The medium date format repeats `createFormat("pl")`. | deferred: #35 |
| R3-3 | P3 | standards | web/src/features/formulas/useApproval.tsx:212 | – | An identity fulfilment callback where `.catch(() => undefined)` would do. | deferred: #35 |
| R3-4 | P3 | spec | web/src/mocks/handlers/drafts.test.ts:10 | III | Test comments (also Drafts.test.tsx:10, draft.test.ts:9) and plan.md:106 still cite FR-24 for the discard. | deferred: #35 |
| R3-5 | P3 | ui | web/src/features/formulas/VersionsTable.tsx:146 | heuristic 6 | "Kopiuj recepturę" does not say that it copies the version shown, not a ticked one. | deferred: #35 |
| R3-6 | P3 | ui | web/e2e/formula-drafts.spec.ts:108 | heuristic: baseline legibility | The copy captures use the form as region, which cuts the field borders and focus ring at its edge. | deferred: #35 |
| R3-7 | P3 | ui | web/src/features/formulas/useApproval.tsx:219 | heuristic 2 | The toast for a formula discarded meanwhile repeats the variant's refusal as its description, which does not explain why the formula is gone. | deferred: #35 |

Verdict: pass with remarks
