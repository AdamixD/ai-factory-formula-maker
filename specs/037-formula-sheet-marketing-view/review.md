# Review record: 037-formula-sheet-marketing-view

## Round 1 – 2026-12-04 – `3aaef2a`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | ui | web/src/app/routes.tsx:65 | UX-NAV-03, UX-NAV-02, UX-STATE-05 | The document frame shows the sheet address without the shell: no skip link, no `main` landmark, no breadcrumbs; its not-found page and marketing's "Brak dostępu" render outside the application without padding or navigation. | open |
| R1-2 | P1 | spec | docs/structure.md:134 | II | "Pages of the product" lists neither `/formulas/$number/sheet` nor marketing's "Skład INCI" and "Karta receptury" in "Partia", and still says every signed-in address renders in the shell. | open |
| R1-3 | P1 | standards | web/src/features/formulas/SheetPage.test.tsx | spec Edge Cases; T006 | No test covers the sheet page's failure state ("Nie udało się wczytać karty receptury." with its retry). | open |
| R1-4 | P1 | spec | web/src/features/formulas/SheetPage.tsx:130 | AC US1/6 | AC US1/6 says "Phenoxyethanol 0,95 %"; the sheet renders "0,950 %" and the tests assert it. | open |
| R1-5 | P1 | ui | web/e2e/formula-sheet.spec.ts:87 | AC US2/4, AC US2/5 | Marketing's "Brak dostępu" on the sheet address has no `checkState`, and no end-to-end test opens the sheet of an unknown formula; both render in the new frame without an axe scan or image. | open |
| R1-6 | P1 | ui | web/e2e/formula-sheet.spec.ts:39 | AC US1/4 | No end-to-end state reaches an invalid batch size on the sheet page (the field error with the last valid sheet kept). | open |
| R1-7 | P2 | data | docs/domain-model.md:115 | BR-20, BR-16 | "approved version" means `approved` or `superseded` in BR-20 but one state in the lifecycle; "in force" and "current" name one concept; neither "superseded" nor "in force" is in the glossary. | open |
| R1-8 | P2 | data | docs/domain-model.md:114 | BR-19, FR-31 | BR-19 still says "only approved versions" while marketing now sees superseded versions too. | open |
| R1-9 | P2 | ui | web/e2e/formula-sheet.spec.ts:29 | AC US1/3 | No capture shows the sheet page's toolbar (back link, "Drukuj", "Wielkość partii", the note "Podgląd…"). | open |
| R1-10 | P2 | ui | web/src/features/formulas/SheetPage.tsx:59 | ui-patterns heuristic 4 | The A4 preview is a hand-built card (`rounded-lg border bg-card p-8`) instead of the catalogue's `Card`. | open |
| R1-11 | P2 | ui | web/src/features/formulas/InciList.tsx:42 | ui-patterns heuristic 9 | A failed copy asks the user to act ("Zaznacz tekst i skopiuj go ręcznie.") in a toast that disappears; an inline message fits better (UX-FEED-02). | open |
| R1-12 | P3 | data | docs/domain-model.md:115 | – | BR-20's origin "US-08 grilling (#37)" does not follow the form "feature grilling US-<nn> <date>". | open |
| R1-13 | P3 | standards | web/src/domain/limit-check.ts:32 | – | `inciKey` lives in `domain/inci.ts` but is re-exported and aliased as `keyOf` in `limit-check.ts`; callers import it from both. | open |
| R1-14 | P3 | standards | web/src/app/routes.tsx:55 | – | `isDocument` matches the sheet address with its own regex, apart from the route definition. | open |
| R1-15 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:37 | – | T005, T009 and T011 name tests in `routes.test.tsx` and `FormulaPage.test.tsx`; the range tests the behaviour in `SheetPage.test.tsx` and `InciList.test.tsx`. | open |
| R1-16 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:25 | – | T004, the plan and research R6 move `massText` to `BatchSize.tsx`; it went to `labels.ts`. | open |
| R1-17 | P3 | spec | specs/037-formula-sheet-marketing-view/tasks.md:68 | – | T013 is unchecked although `3aaef2a` took the page baselines from CI. | open |
| R1-18 | P3 | spec | web/e2e/formula-batch.spec.ts:15 | – | The longer first-load timeouts in `formula-batch.spec.ts` are in no task. | open |
| R1-19 | P3 | ui | web/src/features/formulas/SheetPage.tsx:209 | – | A refused sheet shows "Wróć do receptury" twice (header and empty state). | open |
| R1-20 | P3 | ui | web/src/features/formulas/InciList.tsx:50 | – | A superseded version looks different in "Wersje" (neutral badge), "Skład INCI" (warning badge) and on the sheet (line with an icon). | open |

Verdict: blocked
