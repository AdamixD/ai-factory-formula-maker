# Review record: 020-version-approval

## Round 1 – 2026-12-04 – `4d0efa4`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | web/src/mocks/handlers/approval.ts:184 | Clarifications 2026-12-04 Q2; FR-010 | An accepted deviation keeps the total of the request instead of the ingredient's total at the time of acceptance; the accept dialog says the opposite. | fixed in `cf5e756` |
| R1-2 | P0 | ui | web/src/features/formulas/columns.tsx:53 | E4 | The new "Odstępstwo" column makes the formula list wider than the 1280 px viewport: the header action, "Widok", "Ostatnia zmiana" and the paging are cut off. | fixed in `cf5e756` |
| R1-3 | P0 | ui | web/src/features/formulas/LimitTable.tsx:125 | UX-ACT-01, E10 | A head of R&D sees several primary buttons ("Przyjmij" in the section and in the row, "Zatwierdź"). | fixed in `cf5e756` |
| R1-4 | P0 | ui | web/src/features/formulas/useApproval.tsx:92 | UX-ACT-03 | A failed action closes the confirm dialogs, and a refusal in the approve or comment dialog is written behind the modal; the open dialog shows nothing. | fixed in `cf5e756` |
| R1-5 | P1 | standards | web/src/mocks/handlers/approval.test.ts:185 | FR-011 | No test fails when editor recording (`withEditor`) breaks: every test uses the author, who is an editor anyway. | fixed in `cf5e756` |
| R1-6 | P1 | spec | web/src/features/formulas/Approval.tsx:27 | AC US2/1 | The four-eyes reason is shown only to a reviewer who edited the version, not to the author or a technologist. | fixed in `cf5e756` |
| R1-7 | P1 | spec | web/src/features/formulas/LimitTable.tsx:113 | AC US3/5 | The lapse text differs from the scenario and no screen test shows a lapsed deviation. | fixed in `cf5e756` |
| R1-8 | P1 | spec | web/src/mocks/handlers/approval.test.ts:75 | AC US2/3; FR-006; BR-16 | No test checks that approval records the applied limits at the limits in force then. | fixed in `cf5e756` |
| R1-9 | P1 | spec | docs/domain-model.md:129 | II | The lapse of a deviation, the new request after a rejection or lapse, and four eyes for deviation decisions are not in the domain model; the plan says they are. | fixed in `cf5e756` |
| R1-10 | P1 | ui | web/e2e/formula-approval.spec.ts | AC US1/2, US1/3, US2/1, US2/4, US3/3, US3/5 | No `checkState` covers a successful submission, a withdrawal, the four-eyes note, an approval refused by a limit, a rejected or a lapsed deviation. | fixed in `cf5e756` |
| R1-11 | P1 | ui | web/e2e/formula-approval.spec.ts | AC US3/1, US3/3; FR-013 | No end-to-end state covers the list's badge and filter "Odstępstwo do decyzji". | fixed in `cf5e756` |
| R1-12 | P1 | ui | web/src/features/formulas/Approval.tsx:67 | UX-STATE-04; FR-001 | When the composition fails to load, "Do zatwierdzenia" shows an endless skeleton and still offers the submission. | fixed in `cf5e756` |
| R1-13 | P2 | spec | web/src/features/formulas/LimitTable.tsx:52 | AC US3/2 | A row over its legal limit does not say that no deviation can be requested. | fixed in `cf5e756` |
| R1-14 | P2 | spec | web/src/features/formulas/Approval.test.tsx | AC US1/4, US2/4, US2/7, US3/6 | Untested: no section for marketing, the legal-limit refusal message, no action on an approved version, KR-15 v1's deviation in its history. | fixed in `cf5e756` |
| R1-15 | P2 | standards | web/src/mocks/handlers/approval.ts:79 | – | The mock's refusal texts are hand-kept copies of `submissionText` and `blockText` with their own number format. | fixed in `cf5e756` |
| R1-16 | P2 | ui | web/src/mocks/data/formulas.ts | ui-patterns heuristic 2 | Under the fixed e2e clock (15.01.2026) new events are dated before the sample history of Oct–Nov 2026. | carried: R2-10 |
| R1-17 | P2 | ui | web/src/features/formulas/FormulaPage.tsx:129 | ui-patterns cognitive load 3, heuristic 6 | "Zatwierdzanie" describes the chosen version, but the version chooser sits below it in "Skład". | fixed in `cf5e756` |
| R1-18 | P3 | standards | web/src/mocks/handlers/approval.ts:102 | – | The 403 messages mix English and Polish. | fixed in `cf5e756` |
| R1-19 | P3 | standards | web/src/features/formulas/Approval.tsx:43 | – | The hand-written Polish plural is wrong for 22–24, 32–34 …; the catalogue uses `Intl.PluralRules("pl")`. | fixed in `cf5e756` |
| R1-20 | P3 | standards | web/src/mocks/handlers/approval.ts:184 | – | A redundant identity check next to the key comparison. | fixed in `cf5e756` |
| R1-21 | P3 | spec | specs/020-version-approval/tasks.md:38 | I | Tasks and the plan name `handlers/formulas.ts` and `store.ts` where the work is in `handlers/approval.ts` and `withEditor`. | fixed in `cf5e756` |
| R1-22 | P3 | ui | web/src/features/formulas/Approval.tsx:33 | ui-patterns repeated-container-text | The state is repeated: the badge and then "v3: Szkic – …". | fixed in `cf5e756` |
| R1-23 | P3 | ui | web/src/features/formulas/ApproveDialog.tsx:62 | AC US2/3 | With warnings the approval dialog no longer says the previous version will be superseded; "Odrzuć" is outline but its dialog's confirm is destructive. | fixed in `cf5e756` |

Verdict: blocked

## Round 2 – 2026-12-04 – `911522e`

Axes: spec, standards, ui, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P0 | spec | web/src/features/formulas/columns.tsx:29 | Clarifications 2026-12-04 Q1, Q6; FR-013 | The badge and filter became a value "Odstępstwo do decyzji" of "W toku" (research.md R8) without amending the spec: "W toku: Przesłana" no longer finds a submitted version with a pending request. | fixed in `bdfb3ee` |
| R2-2 | P0 | ui | web/src/features/formulas/useApproval.tsx:104 | UX-FEED-02; FR-014 | A refused withdrawal or deviation acceptance shows its reason only in a toast; the open confirm dialog says "spróbuj ponownie", which cannot succeed. | fixed in `bdfb3ee` |
| R2-3 | P1 | data | docs/domain-model.md:136 | BR-07; FR-010 | The lifecycle makes a lapse final, but the code computes it from the current total, so a total that falls back revives the deviation. | fixed in `bdfb3ee` |
| R2-4 | P1 | standards | web/src/features/formulas/ApproveDialog.tsx:88 | UX-ACT-03 | No test reaches the refusal inside the approve dialog or the failure of a confirm dialog. | fixed in `bdfb3ee` |
| R2-5 | P2 | data | specs/020-version-approval/data-model.md:22 | – | The feature data model still says a deviation's total is taken when requested, and `deviation-accepted` has no total. | fixed in `bdfb3ee` |
| R2-6 | P2 | ui | web/src/features/formulas/columns.tsx:29 | heuristic 4; UX-FILTER-02 | A version with a pending request is missing from "W toku: Szkic" / "Przesłana" although its cell shows that state. | carried: R3-3 |
| R2-7 | P2 | ui | web/e2e/formula-editor.spec.ts:151 | heuristic 1 | The refusal of removing a phase appears above the table, out of the viewport of the user who acted; the new section capture hides it. | carried: R3-4 |
| R2-8 | P2 | ui | web/e2e/formula-approval.spec.ts:103 | UX-FORM-03; core ADR-0037 | The "return without a comment" capture shows only the error summary, not the field error, the dialog or its buttons. | carried: R3-5 |
| R2-9 | P2 | ui | web/src/features/formulas/CommentDialog.tsx:76 | FR-014 | No end-to-end state captures a refusal inside the return, approval or deviation dialogs. | carried: R3-6 |
| R2-10 | P2 | ui | web/src/mocks/data/formulas.ts | ui-patterns heuristic 2 | Under the fixed e2e clock new events are dated before the sample history (R1-16). | carried: R3-7 |
| R2-11 | P3 | standards | web/src/lib/approval-terms.ts:8 | – | `percentOfThousandths` is a second percent formatter next to `percentText`. | carried: R3-8 |
| R2-12 | P3 | standards | web/src/mocks/handlers/approval.test.ts:200 | – | Test groups named after the review round or holding unrelated tests; a dynamic import where a static one exists. | fixed in `bdfb3ee` |
| R2-13 | P3 | ui | web/src/features/formulas/cells.tsx:27 | heuristic 4 | `flex-wrap` splits "v2" from its badge on the ŻM-04 row. | carried: R3-9 |
| R2-14 | P3 | ui | web/src/lib/approval-terms.ts:8 | web interface guidelines (non-breaking spaces) | A normal space before "%" lets the lapse hint wrap "0,900" / "%". | carried: R3-10 |

Verdict: blocked

## Round 3 – 2026-12-04 – `bdfb3ee`

Axes: spec, standards, ui, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P2 | ui | web/src/features/formulas/useApproval.tsx:191 | ui-patterns heuristic 9; UX-ACT-03 | A refused confirm dialog shows the reason in its description and the block's generic "Spróbuj ponownie lub anuluj" alert, which screen readers announce instead of the reason. | deferred: #27 |
| R3-2 | P2 | spec | specs/020-version-approval/research.md:25 | II | Research R2 still computes a lapse from the current total and rejects a stored flag, which the code now stores. | deferred: #27 |
| R3-3 | P2 | ui | web/src/features/formulas/columns.tsx:29 | heuristic 4; UX-FILTER-02 | A version with a pending request is missing from "W toku: Szkic" / "Przesłana" (accepted by the product owner, spec Review round 1). | deferred: #27 |
| R3-4 | P2 | ui | web/e2e/formula-editor.spec.ts:151 | heuristic 1 | The refusal of removing a phase appears out of the viewport of the user who acted. | deferred: #27 |
| R3-5 | P2 | ui | web/e2e/formula-approval.spec.ts:103 | UX-FORM-03; core ADR-0037 | The "return without a comment" capture shows only the error summary. | deferred: #27 |
| R3-6 | P2 | ui | web/src/features/formulas/CommentDialog.tsx:76 | FR-014 | No end-to-end state captures a refusal inside the dialogs, confirm dialogs included. | deferred: #27 |
| R3-7 | P2 | ui | web/src/mocks/data/formulas.ts | ui-patterns heuristic 2 | Under the fixed e2e clock new events are dated before the sample history. | deferred: #27 |
| R3-8 | P3 | standards | web/src/lib/approval-terms.ts:8 | – | A second percent formatter next to `percentText`. | deferred: #27 |
| R3-9 | P3 | ui | web/src/features/formulas/cells.tsx:27 | heuristic 4 | `flex-wrap` splits "v2" from its badge on the ŻM-04 row. | deferred: #27 |
| R3-10 | P3 | ui | web/src/lib/approval-terms.ts:8 | web interface guidelines | A normal space before "%" lets the lapse hint wrap. | deferred: #27 |

Verdict: pass with remarks

## Round 4 – 2026-12-04 – `84752a0`

Escalated: Po rundzie 3 zgadzam się z góry na rundy wąskie: tylko delta, nowe P2/P3 → issue.

Axes: spec, standards, ui

Reviewers: sequential, claude-opus-5-5

The delta turns the unstable page capture "list without the flag" (US-04, CI run 47309301572) into a capture of the formula table, rendered locally twice with identical images.

No findings.

Verdict: pass
