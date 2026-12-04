# Review record: 037-formula-sheet-marketing-view

## Round 1 – 2026-12-04 – `3aaef2a`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | ui | web/src/app/routes.tsx:65 | UX-NAV-03, UX-NAV-02, UX-STATE-05 | The document frame shows the sheet address without the shell: no skip link, no `main` landmark, no breadcrumbs; its not-found page and marketing's "Brak dostępu" render outside the application without padding or navigation. | fixed in `ee24626` |
| R1-2 | P1 | spec | docs/structure.md:134 | II | "Pages of the product" lists neither `/formulas/$number/sheet` nor marketing's "Skład INCI" and "Karta receptury" in "Partia", and still says every signed-in address renders in the shell. | fixed in `ee24626` |
| R1-3 | P1 | standards | web/src/features/formulas/SheetPage.test.tsx | spec Edge Cases; T006 | No test covers the sheet page's failure state ("Nie udało się wczytać karty receptury." with its retry). | fixed in `ee24626` |
| R1-4 | P1 | spec | web/src/features/formulas/SheetPage.tsx:130 | AC US1/6 | AC US1/6 says "Phenoxyethanol 0,95 %"; the sheet renders "0,950 %" and the tests assert it. | fixed in `ee24626` |
| R1-5 | P1 | ui | web/e2e/formula-sheet.spec.ts:87 | AC US2/4, AC US2/5 | Marketing's "Brak dostępu" on the sheet address has no `checkState`, and no end-to-end test opens the sheet of an unknown formula; both render in the new frame without an axe scan or image. | fixed in `ee24626` |
| R1-6 | P1 | ui | web/e2e/formula-sheet.spec.ts:39 | AC US1/4 | No end-to-end state reaches an invalid batch size on the sheet page (the field error with the last valid sheet kept). | fixed in `ee24626` |
| R1-7 | P2 | data | docs/domain-model.md:115 | BR-20, BR-16 | "approved version" means `approved` or `superseded` in BR-20 but one state in the lifecycle; "in force" and "current" name one concept; neither "superseded" nor "in force" is in the glossary. | carried: R2-2 |
| R1-8 | P2 | data | docs/domain-model.md:114 | BR-19, FR-31 | BR-19 still says "only approved versions" while marketing now sees superseded versions too. | fixed in `ee24626` |
| R1-9 | P2 | ui | web/e2e/formula-sheet.spec.ts:29 | AC US1/3 | No capture shows the sheet page's toolbar (back link, "Drukuj", "Wielkość partii", the note "Podgląd…"). | fixed in `ee24626` |
| R1-10 | P2 | ui | web/src/features/formulas/SheetPage.tsx:59 | ui-patterns heuristic 4 | The A4 preview is a hand-built card (`rounded-lg border bg-card p-8`) instead of the catalogue's `Card`. | fixed in `ee24626` |
| R1-11 | P2 | ui | web/src/features/formulas/InciList.tsx:42 | ui-patterns heuristic 9 | A failed copy asks the user to act ("Zaznacz tekst i skopiuj go ręcznie.") in a toast that disappears; an inline message fits better (UX-FEED-02). | fixed in `ee24626` |
| R1-12 | P3 | data | docs/domain-model.md:115 | – | BR-20's origin "US-08 grilling (#37)" does not follow the form "feature grilling US-<nn> <date>". | fixed in `ee24626` |
| R1-13 | P3 | standards | web/src/domain/limit-check.ts:32 | – | `inciKey` lives in `domain/inci.ts` but is re-exported and aliased as `keyOf` in `limit-check.ts`; callers import it from both. | fixed in `0fedad3` |
| R1-14 | P3 | standards | web/src/app/routes.tsx:55 | – | `isDocument` matches the sheet address with its own regex, apart from the route definition. | fixed in `ee24626` |
| R1-15 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:37 | – | T005, T009 and T011 name tests in `routes.test.tsx` and `FormulaPage.test.tsx`; the range tests the behaviour in `SheetPage.test.tsx` and `InciList.test.tsx`. | fixed in `ee24626` |
| R1-16 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:25 | – | T004, the plan and research R6 move `massText` to `BatchSize.tsx`; it went to `labels.ts`. | fixed in `ee24626` |
| R1-17 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:68 | – | T013 is unchecked although `3aaef2a` took the page baselines from CI. | fixed in `ee24626` |
| R1-18 | P3 | spec | web/e2e/formula-batch.spec.ts:15 | – | The longer first-load timeouts in `formula-batch.spec.ts` are in no task. | fixed in `ee24626` |
| R1-19 | P3 | ui | web/src/features/formulas/SheetPage.tsx:209 | – | A refused sheet shows "Wróć do receptury" twice (header and empty state). | fixed in `ee24626` |
| R1-20 | P3 | ui | web/src/features/formulas/InciList.tsx:50 | – | A superseded version looks different in "Wersje" (neutral badge), "Skład INCI" (warning badge) and on the sheet (line with an icon). | fixed in `ee24626` |

Verdict: blocked

## Round 2 – 2026-12-04 – `ee24626`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P1 | ui | web/e2e/formula-sheet.spec.ts:90 | AC US3/3 | A failed copy leaves a message on the page, but no end-to-end test makes the copy fail and ends with `checkState`, so the state has no image and no axe scan. | fixed in `6ec092d` |
| R2-2 | P2 | data | docs/GLOSSARY.md:53 | BR-20, BR-16 | The glossary says a superseded version "stays approved" while the lifecycle moves it out of `approved`; "version in force" keeps "approved current version" as a synonym and BR-16 still uses it. | fixed in `6ec092d` |
| R2-3 | P2 | standards | web/src/features/formulas/SheetPage.tsx:409 | – | No test checks that leaving the sheet page removes `print:hidden` from `#root`; a broken cleanup would print every other page blank. | fixed in `6ec092d` |
| R2-4 | P2 | ui | web/src/features/formulas/InciList.tsx:62 | UX-FEED-02 | The copy-failure message is a plain paragraph, not the catalogue's `Alert`, and it is not reset when another version is chosen. | fixed in `6ec092d` |
| R2-5 | P3 | standards | web/src/domain/limit-check.ts:31 | – | Two blank lines in a row before `severityOf`. | fixed in `6ec092d` |
| R2-6 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:61 | – | T011 and research R5 still describe a toast for a failed copy. | fixed in `6ec092d` |
| R2-7 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:67 | – | T012 and research R8 list the old captures and the old print check. | fixed in `6ec092d` |
| R2-8 | P3 | ui | web/src/features/formulas/SheetPage.tsx:219 | – | The region "Ustawienia karty" also wraps the page's h1 and actions, and holds only the header when the sheet is refused, loading or failed. | fixed in `6ec092d` |
| R2-9 | P3 | ui | web/e2e/formula-sheet.spec.ts:53 | – | With an invalid batch size the quick choices "5 kg" and "250 kg" take the error colour with the field (`SizeField`). | carried: R3-2 |

Verdict: blocked

## Round 3 – 2026-12-04 – `6ec092d`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P2 | standards | web/src/features/formulas/FormulaPage.tsx:101 | T011 | No test covers the reset of the failed-copy `Alert` when another version is chosen (the `key` on `InciList`); the end-to-end test reloads the page. | deferred: #39 |
| R3-2 | P3 | ui | web/e2e/formula-sheet.spec.ts:53 | – | With an invalid batch size the quick choices "5 kg" and "250 kg" take the error colour with the field (`SizeField`, as in "Partia"). | deferred: #39 |
| R3-3 | P3 | spec | web/src/features/formulas/SheetPage.tsx:219 | II | Research R1 still calls the page's settings "Ustawienia karty", a name the page no longer gives them. | deferred: #39 |
| R3-4 | P3 | standards | web/src/features/formulas/SheetPage.test.tsx:107 | – | The test's `#root` element is removed only on its last line; a failed assertion would leak it into later tests. | deferred: #39 |
| R3-5 | P3 | data | docs/GLOSSARY.md:61 | FR-25 | FR-25 still says "approved current version", which no glossary term covers any more. | deferred: #39 |

Verdict: pass with remarks
