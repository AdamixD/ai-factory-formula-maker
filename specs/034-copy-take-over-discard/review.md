# Review record: 034-copy-take-over-discard

## Round 1 – 2026-12-04 – `102bea8`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | web/e2e/__screenshots__/formula.spec.ts/kn-07-details-light.png | FR-012 (spec), Clarification 7 | The spec says no existing page screenshot changes, but 30 existing baselines change because of the new "Odrzuć wariant" and "Kopiuj recepturę" buttons; research R8 and T016 plan it without an amended clarification. | open |
| R1-2 | P0 | ui | web/src/features/formulas/Approval.tsx:142 | UX-ACT-02 | "Odrzuć wariant" starts an irreversible discard but is drawn as a neutral outline button; destructive actions use the destructive style. | open |
| R1-3 | P1 | spec | web/src/mocks/handlers/drafts.ts:84 | spec Edge Cases, FR-010 | A discard after someone else took the variant over answers 403 without a reason, so the dialog shows only the generic failure instead of "Wariant ma już innego autora.". | open |
| R1-4 | P1 | spec | web/src/features/formulas/useApproval.tsx:123 | spec Edge Cases | After a stale take-over or discard the page does not reload the formula, and the reasons differ from the spec ("Wariant ma już innego autora." / "Wariant nie jest już szkicem."). | open |
| R1-5 | P1 | spec | web/src/domain/draft.ts:48 | Clarifications 1, 5, 6 | Three texts with names differ from the wording the product owner agreed ("Przejęty od …", "odrzucił …", "… przez …"); research R4 changed them without the product owner's confirmation. | open |
| R1-6 | P1 | spec | – | AC US3/5 | No test shows that a copy keeps a line of an inactive raw material and warns in "Skład". | open |
| R1-7 | P1 | standards | web/src/features/formulas/Drafts.test.tsx:92 | FR-009 (spec) | The assertion looks for an option in the "Wersje" table, where the closed select renders none, so it cannot fail; nothing tests that the version choice leaves out a discarded variant. | open |
| R1-8 | P1 | standards | web/src/features/formulas/ComparisonPage.tsx:104 | FR-009 (spec) | No test opens the comparison or the formula page with a discarded key in the address. | open |
| R1-9 | P1 | data | docs/domain-model.md:38 | BR-12, BR-26, core ADR-0038 | The reserved formula number has no concept, and the formula no lifecycle, though BR-26 lets a formula be discarded. | open |
| R1-10 | P1 | data | docs/domain-model.md:112 | FR-24 | BR-26 keeps a discarded variant on record while FR-24 says "delete"; the departure is not noted. | open |
| R1-11 | P1 | data | specs/034-copy-take-over-discard/data-model.md:37 | BR-26, NFR-02 | Discarding a formula removes it with its versions, so the record of variants discarded earlier is lost; the model does not decide it. | open |
| R1-12 | P1 | ui | web/e2e/formula-drafts.spec.ts:104 | AC US3/2 | The copy dialog is captured only as its header; no baseline shows the number and name fields with the prefilled name. | open |
| R1-13 | P1 | ui | web/e2e/formula-drafts.spec.ts:32 | AC US1/1, AC US1/3 | No capture shows "Zatwierdzanie" offering "Przejmij wariant", nor the section after the take-over. | open |
| R1-14 | P1 | ui | web/e2e/formula-drafts.spec.ts | AC US3/4 | No end-to-end state shows the copy dialog refusing a number at its field. | open |
| R1-15 | P2 | spec | docs/requirements/requirements.md:42 | II | FR-24 is `implemented` but still says "delete" while the product keeps a record. | open |
| R1-16 | P2 | standards | web/src/mocks/handlers/drafts.ts:110 | – | No test of the refusal to copy a discarded variant. | open |
| R1-17 | P2 | standards | web/src/mocks/handlers/drafts.ts:117 | – | The copy builds the same first draft literal as the create handler. | open |
| R1-18 | P2 | data | docs/domain-model.md:95 | BR-09, BR-26 | BR-09's definition of editors does not include the authors before a take-over. | open |
| R1-19 | P2 | data | docs/domain-model.md:136 | BR-26 | The deviation lifecycle has no end for a request whose variant is discarded. | open |
| R1-20 | P2 | data | docs/domain-model.md:70 | FR-22, BR-26 | The model does not say how the source of a copy survives the discard of its formula. | open |
| R1-21 | P2 | ui | web/e2e/formula-drafts.spec.ts:19 | UX-ACT-03 | The confirmation captures keep only the header; no baseline shows the confirm buttons, including the destructive one. | open |
| R1-22 | P3 | standards | web/src/features/formulas/useApproval.tsx:267 | – | `version?.author.id ?? ""` sends an empty author instead of making the impossible case explicit. | open |
| R1-23 | P3 | standards | web/src/domain/draft.ts:47 | – | The medium date format repeats `createFormat("pl")`. | open |
| R1-24 | P3 | data | docs/domain-model.md:96 | BR-10 | BR-10's naming rule leaves out discarded variants. | open |
| R1-25 | P3 | spec | docs/structure.md:139 | II | The page description does not mention "Kopiuj recepturę". | open |
| R1-26 | P3 | spec | docs/GLOSSARY.md:57 | II | "variant" does not say that its author may discard it. | open |
| R1-27 | P3 | spec | specs/034-copy-take-over-discard/tasks.md:77 | I | T016 and T017 are unchecked though done. | open |
| R1-28 | P3 | spec | specs/034-copy-take-over-discard/tasks.md:26 | I | T005 and T006 name files the range does not change. | open |
| R1-29 | P3 | ui | web/src/features/formulas/VersionsTable.tsx:146 | heuristic 6 | "Kopiuj recepturę" does not say that it copies the version shown, not a ticked one. | open |

Verdict: blocked
