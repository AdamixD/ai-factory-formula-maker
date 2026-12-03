# Review record: 014-formula-editor

## Round 1 – 2026-12-03 – `6325c7b`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | ui | web/src/features/formulas/FormulasPage.tsx:103 | UX-ACT-01 | On the empty formula list a technologist sees two primary "Nowa receptura" buttons, in the header and in the empty state. | fixed in `caff5a4` |
| R1-2 | P0 | ui | web/src/features/formulas/LineDialog.tsx:39 | UX-FORM-02, UX-FORM-03 | The line dialog stops at the first problem (no raw material hides an invalid share), has no error summary and does not move the focus to a problem. | fixed in `caff5a4` |
| R1-3 | P0 | ui | web/src/features/formulas/LineDialog.tsx:117 | UX-FORM-03 | Errors at "Faza", q.s., "Udział % w/w" and the phase "Opis" (PhaseDialog.tsx:54) have no "Błąd:" prefix for screen readers. | fixed in `caff5a4` |
| R1-4 | P1 | standards | web/src/features/formulas/useComposition.ts:50 | spec Edge Cases, T009 | No test covers a change that fails (not a 400/409 refusal): the toast and the composition left as it was. | fixed in `caff5a4` |
| R1-5 | P1 | spec | web/src/features/formulas/Composition.test.tsx:100 | AC US2/6 | Unmarking q.s. (the share field takes the computed share, empty on overflow; the share then stays typed) is untested at every level. | carried: R2-7 |
| R1-6 | P1 | spec | web/src/mocks/handlers/formulas.test.ts:176 | AC US4/6 | That the only phase cannot be removed is untested: the mock test's 409 comes from a phase with lines, and the hidden "Usuń fazę" is not checked. | fixed in `caff5a4` |
| R1-7 | P1 | spec | web/src/features/formulas/Composition.test.tsx:154 | AC US5/6 | No test opens the add dialog and checks that an inactive raw material is not offered. | fixed in `caff5a4` |
| R1-8 | P1 | ui | web/src/features/formulas/Composition.tsx:94 | UX-FEED-01 | Only removals are reported by toast; adding, changing and moving a line, adding and describing a phase are silent (a move changes the order without notice). | fixed in `caff5a4` |
| R1-9 | P1 | ui | web/e2e/formula-editor.spec.ts | AC US3/5, AC US4/3, AC US2/3, AC US2/4, AC US5/5 | Visible outcomes without an end-to-end state: no "Nowa receptura" and no access for other roles, no "Dodaj fazę" with five phases, the water share "–" on overflow, no q.s. for other raw materials, the inactive warning gone after removing its line. | fixed in `caff5a4` |
| R1-10 | P1 | ui | web/e2e/__screenshots__ | AC US1/1, AC US3/6 | No baselines for formula-editor.spec.ts and formula-new.spec.ts, and none updated for the screens the range changes (formula details, formula list for technologists, empty list, formula loading and error states). | carried: R2-8 |
| R1-11 | P2 | standards | web/src/features/formulas/Composition.tsx:59 | – | A failed load of the raw material catalogue becomes an empty picker ("Żaden aktywny surowiec nie pasuje") with no error or retry. | fixed in `caff5a4` |
| R1-12 | P2 | standards | web/src/features/formulas/LineDialog.tsx:84 | – | Water is looked up among active raw materials only, so editing a q.s. line of an inactive water raw material silently drops q.s. | fixed in `caff5a4` |
| R1-13 | P2 | standards | web/src/mocks/handlers/formulas.test.ts:146 | AC US1/6 | "Przesuń w dół" and the last line not moving down are untested. | fixed in `caff5a4` |
| R1-14 | P2 | spec | web/src/features/formulas/Composition.test.tsx:154 | AC US5/1 | No UI test opens another author's draft as a technologist or senior technologist, the case where the author check decides. | fixed in `caff5a4` |
| R1-15 | P2 | spec | specs/014-formula-editor/tasks.md:72 | I | T020, T021, T025 and T026 name files the range does not change; the work is in other test files. | fixed in `caff5a4` |
| R1-16 | P2 | spec | specs/014-formula-editor/data-model.md:20 | II | "Composition" is used for a version's phases and lines, while docs/GLOSSARY.md defines it as a raw material's ingredients. | fixed in `caff5a4` |
| R1-17 | P2 | ui | web/e2e/formula-editor.spec.ts:73 | AC US2/1, AC US2/3, AC US5/4 | The states "water q.s.", "q.s. overflow" and "inactive raw material warning" capture images without the water row or the "Nieaktywny" badge. | fixed in `caff5a4` |
| R1-18 | P2 | ui | web/src/features/formulas/LineDialog.tsx:105 | UX-FORM-10 | The line and phase dialogs close on Escape or an outside click and drop typed values without asking. | carried: R2-11 |
| R1-19 | P3 | standards | web/src/features/formulas/LineDialog.tsx:23 | – | The local `shareText` shares its name with the exported `shareText` of labels.ts but formats differently. | fixed in `caff5a4` |
| R1-20 | P3 | standards | web/src/mocks/handlers/catalogue.ts:25 | – | `resetCatalogue` and `resetFormulas` both reset the whole store and setup.ts calls both. | fixed in `caff5a4` |
| R1-21 | P3 | standards | web/src/features/formulas/FormulaPage.tsx:100 | – | `PageSections` is not re-indented inside the new conditional. | fixed in `caff5a4` |
| R1-22 | P3 | ui | web/src/features/formulas/RawMaterialPicker.tsx:43 | – | An invalid picker turns the search text and every option label red. | fixed in `caff5a4` |
| R1-23 | P3 | ui | web/src/features/formulas/RawMaterialPicker.tsx:47 | – | The hint breaks the example code "S-002" across two lines. | fixed in `caff5a4` |
| R1-24 | P3 | ui | web/src/features/formulas/CompositionTable.tsx:74 | UX-TABLE-01 | Raw material codes use the body font here and the monospace face in the raw material list. | fixed in `caff5a4` |
| R1-25 | P3 | ui | web/src/features/formulas/Composition.tsx:160 | – | The edit hint next to "Wersja" moves with its length (beside or below the select). | fixed in `caff5a4` |

Verdict: blocked

## Round 2 – 2026-12-03 – `caff5a4`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P0 | ui | web/src/features/formulas/FieldMessage.tsx:31 | UX-FORM-02 | The dialogs' error summary is titled "Popraw 1 błąd" / "Popraw błędy: n"; the form-page block (and UX-FORM-02) title it "Wystąpił problem". | fixed in `4548f48` |
| R2-2 | P0 | ui | web/src/features/formulas/PhaseDialog.tsx:34 | UX-FORM-02 | A failed submit of the phase dialog shows no error summary and leaves the focus where it was. | fixed in `4548f48` |
| R2-3 | P0 | ui | web/src/features/formulas/RawMaterialPicker.tsx:74 | UX-STATE-03 | The raw material list loads with a spinner and text instead of skeletons in the shape of the content. | fixed in `4548f48` |
| R2-4 | P1 | standards | web/src/features/formulas/LineDialog.tsx:114 | UX-FORM-02 | The error summary is untested: its title, the focus moving to it and its links focusing their fields. | fixed in `4548f48` |
| R2-5 | P1 | standards | web/src/features/formulas/LineDialog.tsx:129 | UX-FORM-10 | That a dialog with changes does not close on an outside click is untested. | fixed in `4548f48` |
| R2-6 | P1 | standards | web/src/features/formulas/Composition.tsx:139 | UX-FEED-01 | The toasts after changing a line, adding a phase and describing a phase are never asserted. | fixed in `4548f48` |
| R2-7 | P1 | spec | web/src/features/formulas/LineDialog.tsx:208 | AC US2/6 | Unmarking q.s. on overflow (the share field stays empty) is untested. | fixed in `4548f48` |
| R2-8 | P1 | ui | web/e2e/__screenshots__ | AC US1/1, AC US3/6 | No baselines for formula-editor.spec.ts and formula-new.spec.ts; formula-list-empty and kn-07-details baselines are stale. | fixed in `d6275d4` |
| R2-9 | P2 | standards | web/src/features/formulas/LineDialog.tsx:52 | – | `validate` restates the "share required unless q.s." rule instead of using the domain's `LineInputSchema`. | fixed in `4548f48` |
| R2-10 | P2 | spec | specs/014-formula-editor/plan.md:84 | II | plan.md, tasks.md (T005) and research.md still say both reset calls remain; the plan's tree lacks FieldMessage.tsx. | fixed in `4548f48` |
| R2-11 | P2 | ui | web/src/features/formulas/LineDialog.tsx:129 | UX-FORM-10 | Escape and "Anuluj" still close a dialog with changes and drop them without asking. | fixed in `4548f48` |
| R2-12 | P2 | ui | web/src/features/formulas/RawMaterialPicker.tsx:79 | UX-STATE-04 | After a failed catalogue load the list says "Żaden aktywny surowiec nie pasuje do „”", as if a search had no matches. | fixed in `4548f48` |
| R2-13 | P2 | ui | web/src/features/formulas/LineDialog.tsx:165 | FR-013 | The loading and failed states of the raw material list have no end-to-end state. | fixed in `4548f48` |
| R2-14 | P2 | ui | web/e2e/formula-editor.spec.ts:81 | – | Toasts cover the subject of "q.s. overflow" (the total's message) and "inactive raw material warning" (the S-012 row). | fixed in `4548f48` |
| R2-15 | P3 | standards | web/src/mocks/handlers/catalogue.ts:24 | – | Two blank lines left where the reset wrappers were removed (also formulas.ts:16). | fixed in `4548f48` |

Verdict: blocked

## Round 3 – 2026-12-03 – `d6275d4`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P1 | standards | web/src/features/formulas/PhaseDialog.tsx:58 | UX-FORM-02 | The phase dialog's error summary (title, focus, link to "Opis") is untested. | fixed in `9fe04a5` |
| R3-2 | P1 | standards | web/src/features/formulas/PhaseDialog.tsx:33 | UX-FORM-10 | The phase dialog's discard question and its staying open on an outside click are untested. | fixed in `9fe04a5` |
| R3-3 | P2 | spec | specs/014-formula-editor/tasks.md:43 | II | T011, T022 and research.md R7 do not describe the discard question, the phase dialog's summary or the raw material list's loading and failed states. | fixed in `9fe04a5` |
| R3-4 | P2 | ui | web/src/features/formulas/dialog-form.tsx:16 | UX-FORM-10 | Closing or reloading the tab with changes in a dialog gets no browser question. | fixed in `9fe04a5` |
| R3-5 | P3 | standards | web/src/features/formulas/LineDialog.tsx:130 | – | The new fragment and its children share one indentation (also PhaseDialog.tsx:50). | fixed in `9fe04a5` |
| R3-6 | P3 | standards | web/src/features/formulas/LineDialog.tsx:20 | – | A header comment line runs past the wrap width. | fixed in `9fe04a5` |
| R3-7 | P3 | ui | web/src/features/formulas/dialog-form.tsx:20 | UX-ACT-01 | The discard question's keep-editing button reads "Anuluj", the same as the button that opened it. | carried: R4-4 |
| R3-8 | P3 | ui | web/src/features/formulas/RawMaterialPicker.tsx:75 | UX-STATE-03 | The list's loading skeletons are the generic table rows, not the shape of a radio item with two lines. | carried: R4-5 |

Verdict: blocked

## Round 4 – 2026-12-03 – `9fe04a5`

Escalated: 14a: Zgoda na czwartą rundę przeglądu ograniczoną do poprawek po rundzie 3 (decyzja PO w imieniu maintainera).

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R4-1 | P1 | standards | web/src/features/formulas/dialog-form.tsx:20 | UX-FORM-10 | The browser's question before a tab with a changed dialog is closed is untested. | fixed in `2e5f8b9` |
| R4-2 | P2 | ui | web/src/features/formulas/dialog-form.tsx:20 | UX-FORM-10 | The tab-close question is a hand-written listener instead of the navigation block's `useLeaveGuard`, so the browser's Back or a route change with a changed dialog leaves without asking. | fixed in `2e5f8b9` |
| R4-3 | P3 | spec | specs/014-formula-editor/research.md:102 | UX-FORM-10 | Research R7 and tasks T011 and T022 do not mention the browser's question when the tab is closed. | fixed in `2e5f8b9` |
| R4-4 | P3 | ui | web/src/features/formulas/dialog-form.tsx:20 | UX-ACT-01 | The discard question's keep-editing button reads "Anuluj" (the confirm-dialog block's cancel label), the same as the button that opened it. | carried: R5-5 |
| R4-5 | P3 | ui | web/src/features/formulas/RawMaterialPicker.tsx:75 | UX-STATE-03 | The list's loading skeletons are the generic table rows, not the shape of a radio item with two lines. | carried: R5-6 |

Verdict: blocked

## Round 5 – 2026-12-03 – `2e5f8b9`

Escalated: 15a: Zgoda na piątą, ostatnią rundę przeglądu wyłącznie dla blokady wyjścia i jej testu; nowe uwagi spoza tej poprawki trafiają do osobnego zgłoszenia, a kolejnej rundy nie będzie bez decyzji maintainera (decyzja PO w imieniu maintainera).

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R5-1 | P1 | standards | web/src/features/formulas/dialog-form.tsx:38 | UX-FORM-10 | That confirming the question carries on with a blocked navigation (`leaving.leave()`) is untested. | fixed in `f717ba7` |
| R5-2 | P3 | standards | web/src/features/formulas/dialog-form.tsx:28 | – | After a confirmed leave, `onOpenChange(false)` also calls `stay()`; it works only because the router ignores a second answer. | fixed in `f717ba7` |
| R5-3 | P3 | spec | specs/014-formula-editor/research.md:102 | UX-FORM-10 | Research R7 and T011 do not mention the question before a link or the browser's Back leaves the page. | fixed in `f717ba7` |
| R5-4 | P3 | ui | web/src/features/formulas/dialog-form.tsx:26 | UX-ACT-01 | Leaving the page asks with the close-dialog wording instead of the form block's "Wyjść bez zapisywania?". | fixed in `f717ba7` |
| R5-5 | P3 | ui | web/src/features/formulas/dialog-form.tsx:20 | UX-ACT-01 | The discard question's keep-editing button reads "Anuluj" (the confirm-dialog block's cancel label). | carried: R6-3 |
| R5-6 | P3 | ui | web/src/features/formulas/RawMaterialPicker.tsx:75 | UX-STATE-03 | The list's loading skeletons are the generic table rows, not the shape of a radio item. | carried: R6-4 |

Verdict: blocked

## Round 6 – 2026-12-03 – `f717ba7`

Escalated: Szósta runda

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R6-1 | P3 | spec | specs/014-formula-editor/research.md:103 | UX-FORM-10 | Research R7 and T011 call the leave-page question "the same question" ("Odrzucić wpisane zmiany?"), while the code asks the form block's "Wyjść bez zapisywania?". | deferred: #15 |
| R6-2 | P3 | ui | web/e2e/formula-editor.spec.ts:225 | UX-FORM-10 | The leave-page question is tested but not captured with checkState. | deferred: #15 |
| R6-3 | P3 | ui | web/src/features/formulas/dialog-form.tsx:20 | UX-ACT-01 | The question's keep-editing button reads "Anuluj" (the confirm-dialog block's cancel label, not configurable); the form block's leave question says "Zostań na stronie". | deferred: #15 |
| R6-4 | P3 | ui | web/src/features/formulas/RawMaterialPicker.tsx:75 | UX-STATE-03 | The list's loading skeletons are the generic table rows, not the shape of a radio item. | deferred: #15 |

Verdict: pass with remarks

## Round 7 – 2026-12-03 – `8424e10`

Escalated: Tak, runda 7

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R7-1 | P2 | ui | web/e2e/__screenshots__/formula-editor.spec.ts/second-q-s-refused-light.png | ui-patterns text-overflow | The re-accepted baseline (light and dark) shows the line dialog's content about 16 px past the dialog card's right edge (error summary, raw material list, "Dodaj surowiec"); likely the summary's link-variant Button in FieldMessage.tsx:41 keeps the long message on one line and widens the form grid. Already in the round 6 baseline. | deferred: #15 |
| R7-2 | P3 | ui | web/e2e/formula-editor.spec.ts:101 | web-interface-guidelines | In "no q.s. for glycerin" the list filtered to one item still shows a scrollbar thumb. | deferred: #15 |

Verdict: pass with remarks

## Round 8 – 2026-12-03 – `67bfa95`

Escalated: Zgoda na rundę 8 ograniczoną wyłącznie do tej poprawki testu i zrzutów; blokuje tylko błąd w tych zmianach, reszta → #15 (decyzja PO w imieniu maintainera).

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

No findings.

Verdict: pass
