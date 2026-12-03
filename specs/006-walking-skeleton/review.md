# Review record: 006-walking-skeleton

## Round 1 – 2026-12-03 – `d5d8852`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | web/src/app/App.tsx:12 | FR-011 | The locale is chosen once from the first address; following a link of the catalogue's reference shell into the product keeps English block texts on every product page. | open |
| R1-2 | P1 | spec | web/src/features/formulas/FormulasPage.test.tsx | AC US3/3 | No feature or end-to-end test filters the list by "Typ produktu". | open |
| R1-3 | P1 | ui | web/src/features/formulas/FormulaPage.tsx:77 | UX-STATE-03, UX-NAV-02 | While "Szczegóły receptury" loads or fails, the page drops its frame (no PageContainer, PageHeader or h1); the layout jumps when the data arrives. | open |
| R1-4 | P1 | ui | web/src/app/ProductShell.tsx:144 | AC US1/1, FR-002 | Two account menus with different contents (sidebar footer: only "Wyloguj"; header: switch and "Wyloguj"); the header one rebuilds the block's account menu by hand. | open |
| R1-5 | P1 | ui | web/e2e/formulas.spec.ts:10 | AC US3/1, AC US3/3 | The search result and the product-type filter are never captured with checkState; the product-type filter is never used through its control. | open |
| R1-6 | P1 | standards | web/src/app/ProductShell.tsx:71 | AC US2/4 | No test covers the quick switch on a formula's details page (stay on KN-07, leave TN-03 for marketing). | open |
| R1-7 | P2 | standards | web/src/app/ProductShell.tsx:58 | – | A failed load of the people list hides "Przełącz osobę" silently, without a message or a retry. | open |
| R1-8 | P2 | standards | web/src/app/ProductShell.tsx:28 | – | The rights per screen are defined in three places (SCREEN_RIGHTS, navFor, the guards of routes.tsx) that can drift apart. | open |
| R1-9 | P2 | standards | web/src/features/sign-in/search.ts:9 | spec Edge Cases | The redirect guard is untested and accepts a backslash (`/\host`), which browsers normalise to `//host`. | open |
| R1-10 | P2 | standards | web/src/app/routes.tsx:42 | FR-013 | The failure of the session check and the error messages of sign-in, switch and sign-out have no test. | open |
| R1-11 | P2 | spec | web/e2e/formulas.spec.ts | AC US3/1 | Search by part of a name and the filter values Szkic, Brak, Zgodna are never checked. | open |
| R1-12 | P2 | spec | web/src/app/shell.test.tsx:66 | AC US2/5 | No test checks that after "Wyloguj" an application address shows the start screen again. | open |
| R1-13 | P2 | spec | web/src/app/ReferenceShell.tsx:11 | I | research.md R4 says the reference shell links to /catalogue; the code links into the product. | open |
| R1-14 | P2 | ui | web/src/features/formulas/FormulaPage.tsx:18 | UX-TABLE-01 | The version history uses Table markup instead of the data-table block. | open |
| R1-15 | P2 | ui | web/src/features/formulas/FormulasPage.tsx:83 | UX-STATE-01 | The empty list offers no action to create the first formula (creation comes with a later story). | open |
| R1-16 | P2 | ui | web/src/features/sign-in/SignInPage.tsx:91 | UX-FEED-02 | A failed sign-in (and switch, sign-out) is reported only by a toast. | open |
| R1-17 | P3 | standards | web/src/features/formulas/FormulaPage.tsx:100 | – | The "Ekran w przygotowaniu" state repeats InPreparation of the placeholder feature. | open |
| R1-18 | P3 | standards | web/src/features/formulas/labels.ts:29 | – | NOT_COMPLIANT repeats the label of CURRENT_STATUS["not-compliant"]. | open |
| R1-19 | P3 | standards | web/src/app/routes.tsx:59 | – | Frame and localeFor decide differently what the showcase address is. | open |
| R1-20 | P3 | standards | web/src/features/formulas/FormulasPage.test.tsx:54 | – | The test name mentions a search the test does not do. | open |
| R1-21 | P3 | spec | web/src/app/ProductShell.tsx:65 | – | tasks.md T008, T020 and the plan's source tree do not match where the code went. | open |
| R1-22 | P3 | spec | web/src/mocks/data/formulas.ts | – | The note on sample compositions does not name the formula that holds Sensiva SC 50 and Parfum. | open |
| R1-23 | P3 | spec | web/src/features/formulas/FormulaPage.test.tsx:7 | – | Product type and dates of the details, and the compliance flag for marketing, are not asserted. | open |
| R1-24 | P3 | ui | web/src/features/sign-in/SignInPage.tsx:106 | UX-NAV-02 | The h1 of the start screen does not name the page ("Logowanie"). | open |
| R1-25 | P3 | ui | web/src/features/formulas/cells.tsx:13 | – | The compliance badge wraps under the version, doubling the row height of BL-05. | open |
| R1-26 | P3 | ui | web/e2e/states.spec.ts | UX-FILTER-01, UX-FILTER-03 | No end-to-end test of the formula list for an outdated address or reserved characters in the search. | open |

Verdict: blocked
