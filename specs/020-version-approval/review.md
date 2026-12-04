# Review record: 020-version-approval

## Round 1 – 2026-12-04 – `4d0efa4`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | web/src/mocks/handlers/approval.ts:184 | Clarifications 2026-12-04 Q2; FR-010 | An accepted deviation keeps the total of the request instead of the ingredient's total at the time of acceptance; the accept dialog says the opposite. | open |
| R1-2 | P0 | ui | web/src/features/formulas/columns.tsx:53 | E4 | The new "Odstępstwo" column makes the formula list wider than the 1280 px viewport: the header action, "Widok", "Ostatnia zmiana" and the paging are cut off. | open |
| R1-3 | P0 | ui | web/src/features/formulas/LimitTable.tsx:125 | UX-ACT-01, E10 | A head of R&D sees several primary buttons ("Przyjmij" in the section and in the row, "Zatwierdź"). | open |
| R1-4 | P0 | ui | web/src/features/formulas/useApproval.tsx:92 | UX-ACT-03 | A failed action closes the confirm dialogs, and a refusal in the approve or comment dialog is written behind the modal; the open dialog shows nothing. | open |
| R1-5 | P1 | standards | web/src/mocks/handlers/approval.test.ts:185 | FR-011 | No test fails when editor recording (`withEditor`) breaks: every test uses the author, who is an editor anyway. | open |
| R1-6 | P1 | spec | web/src/features/formulas/Approval.tsx:27 | AC US2/1 | The four-eyes reason is shown only to a reviewer who edited the version, not to the author or a technologist. | open |
| R1-7 | P1 | spec | web/src/features/formulas/LimitTable.tsx:113 | AC US3/5 | The lapse text differs from the scenario and no screen test shows a lapsed deviation. | open |
| R1-8 | P1 | spec | web/src/mocks/handlers/approval.test.ts:75 | AC US2/3; FR-006; BR-16 | No test checks that approval records the applied limits at the limits in force then. | open |
| R1-9 | P1 | spec | docs/domain-model.md:129 | II | The lapse of a deviation, the new request after a rejection or lapse, and four eyes for deviation decisions are not in the domain model; the plan says they are. | open |
| R1-10 | P1 | ui | web/e2e/formula-approval.spec.ts | AC US1/2, US1/3, US2/1, US2/4, US3/3, US3/5 | No `checkState` covers a successful submission, a withdrawal, the four-eyes note, an approval refused by a limit, a rejected or a lapsed deviation. | open |
| R1-11 | P1 | ui | web/e2e/formula-approval.spec.ts | AC US3/1, US3/3; FR-013 | No end-to-end state covers the list's badge and filter "Odstępstwo do decyzji". | open |
| R1-12 | P1 | ui | web/src/features/formulas/Approval.tsx:67 | UX-STATE-04; FR-001 | When the composition fails to load, "Do zatwierdzenia" shows an endless skeleton and still offers the submission. | open |
| R1-13 | P2 | spec | web/src/features/formulas/LimitTable.tsx:52 | AC US3/2 | A row over its legal limit does not say that no deviation can be requested. | open |
| R1-14 | P2 | spec | web/src/features/formulas/Approval.test.tsx | AC US1/4, US2/4, US2/7, US3/6 | Untested: no section for marketing, the legal-limit refusal message, no action on an approved version, KR-15 v1's deviation in its history. | open |
| R1-15 | P2 | standards | web/src/mocks/handlers/approval.ts:79 | – | The mock's refusal texts are hand-kept copies of `submissionText` and `blockText` with their own number format. | open |
| R1-16 | P2 | ui | web/src/mocks/data/formulas.ts | ui-patterns heuristic 2 | Under the fixed e2e clock (15.01.2026) new events are dated before the sample history of Oct–Nov 2026. | open |
| R1-17 | P2 | ui | web/src/features/formulas/FormulaPage.tsx:129 | ui-patterns cognitive load 3, heuristic 6 | "Zatwierdzanie" describes the chosen version, but the version chooser sits below it in "Skład". | open |
| R1-18 | P3 | standards | web/src/mocks/handlers/approval.ts:102 | – | The 403 messages mix English and Polish. | open |
| R1-19 | P3 | standards | web/src/features/formulas/Approval.tsx:43 | – | The hand-written Polish plural is wrong for 22–24, 32–34 …; the catalogue uses `Intl.PluralRules("pl")`. | open |
| R1-20 | P3 | standards | web/src/mocks/handlers/approval.ts:184 | – | A redundant identity check next to the key comparison. | open |
| R1-21 | P3 | spec | specs/020-version-approval/tasks.md:38 | I | Tasks and the plan name `handlers/formulas.ts` and `store.ts` where the work is in `handlers/approval.ts` and `withEditor`. | open |
| R1-22 | P3 | ui | web/src/features/formulas/Approval.tsx:33 | ui-patterns repeated-container-text | The state is repeated: the badge and then "v3: Szkic – …". | open |
| R1-23 | P3 | ui | web/src/features/formulas/ApproveDialog.tsx:62 | AC US2/3 | With warnings the approval dialog no longer says the previous version will be superseded; "Odrzuć" is outline but its dialog's confirm is destructive. | open |

Verdict: blocked
