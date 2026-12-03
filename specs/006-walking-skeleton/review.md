# Review record: 006-walking-skeleton

## Round 1 – 2026-12-03 – `d5d8852`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | web/src/app/App.tsx:12 | FR-011 | The locale is chosen once from the first address; following a link of the catalogue's reference shell into the product keeps English block texts on every product page. | fixed in `6a3db7c` |
| R1-2 | P1 | spec | web/src/features/formulas/FormulasPage.test.tsx | AC US3/3 | No feature or end-to-end test filters the list by "Typ produktu". | fixed in `6a3db7c` |
| R1-3 | P1 | ui | web/src/features/formulas/FormulaPage.tsx:77 | UX-STATE-03, UX-NAV-02 | While "Szczegóły receptury" loads or fails, the page drops its frame (no PageContainer, PageHeader or h1); the layout jumps when the data arrives. | fixed in `6a3db7c` |
| R1-4 | P1 | ui | web/src/app/ProductShell.tsx:144 | AC US1/1, FR-002 | Two account menus with different contents (sidebar footer: only "Wyloguj"; header: switch and "Wyloguj"); the header one rebuilds the block's account menu by hand. | carried: R2-1 |
| R1-5 | P1 | ui | web/e2e/formulas.spec.ts:10 | AC US3/1, AC US3/3 | The search result and the product-type filter are never captured with checkState; the product-type filter is never used through its control. | fixed in `6a3db7c` |
| R1-6 | P1 | standards | web/src/app/ProductShell.tsx:71 | AC US2/4 | No test covers the quick switch on a formula's details page (stay on KN-07, leave TN-03 for marketing). | fixed in `6a3db7c` |
| R1-7 | P2 | standards | web/src/app/ProductShell.tsx:58 | – | A failed load of the people list hides "Przełącz osobę" silently, without a message or a retry. | fixed in `6a3db7c` |
| R1-8 | P2 | standards | web/src/app/ProductShell.tsx:28 | – | The rights per screen are defined in three places (SCREEN_RIGHTS, navFor, the guards of routes.tsx) that can drift apart. | fixed in `6a3db7c` |
| R1-9 | P2 | standards | web/src/features/sign-in/search.ts:9 | spec Edge Cases | The redirect guard is untested and accepts a backslash (`/\host`), which browsers normalise to `//host`. | fixed in `6a3db7c` |
| R1-10 | P2 | standards | web/src/app/routes.tsx:42 | FR-013 | The failure of the session check and the error messages of sign-in, switch and sign-out have no test. | fixed in `6a3db7c` |
| R1-11 | P2 | spec | web/e2e/formulas.spec.ts | AC US3/1 | Search by part of a name and the filter values Szkic, Brak, Zgodna are never checked. | fixed in `6a3db7c` |
| R1-12 | P2 | spec | web/src/app/shell.test.tsx:66 | AC US2/5 | No test checks that after "Wyloguj" an application address shows the start screen again. | fixed in `6a3db7c` |
| R1-13 | P2 | spec | web/src/app/ReferenceShell.tsx:11 | I | research.md R4 says the reference shell links to /catalogue; the code links into the product. | fixed in `6a3db7c` |
| R1-14 | P2 | ui | web/src/features/formulas/FormulaPage.tsx:18 | UX-TABLE-01 | The version history uses Table markup instead of the data-table block. | carried: R2-3 |
| R1-15 | P2 | ui | web/src/features/formulas/FormulasPage.tsx:83 | UX-STATE-01 | The empty list offers no action to create the first formula (creation comes with a later story). | carried: R2-4 |
| R1-16 | P2 | ui | web/src/features/sign-in/SignInPage.tsx:91 | UX-FEED-02 | A failed sign-in (and switch, sign-out) is reported only by a toast. | carried: R2-5 |
| R1-17 | P3 | standards | web/src/features/formulas/FormulaPage.tsx:100 | – | The "Ekran w przygotowaniu" state repeats InPreparation of the placeholder feature. | carried: R2-9 |
| R1-18 | P3 | standards | web/src/features/formulas/labels.ts:29 | – | NOT_COMPLIANT repeats the label of CURRENT_STATUS["not-compliant"]. | fixed in `6a3db7c` |
| R1-19 | P3 | standards | web/src/app/routes.tsx:59 | – | Frame and localeFor decide differently what the showcase address is. | fixed in `6a3db7c` |
| R1-20 | P3 | standards | web/src/features/formulas/FormulasPage.test.tsx:54 | – | The test name mentions a search the test does not do. | fixed in `6a3db7c` |
| R1-21 | P3 | spec | web/src/app/ProductShell.tsx:65 | – | tasks.md T008, T020 and the plan's source tree do not match where the code went. | fixed in `6a3db7c` |
| R1-22 | P3 | spec | web/src/mocks/data/formulas.ts | – | The note on sample compositions does not name the formula that holds Sensiva SC 50 and Parfum. | fixed in `6a3db7c` |
| R1-23 | P3 | spec | web/src/features/formulas/FormulaPage.test.tsx:7 | – | Product type and dates of the details, and the compliance flag for marketing, are not asserted. | fixed in `6a3db7c` |
| R1-24 | P3 | ui | web/src/features/sign-in/SignInPage.tsx:106 | UX-NAV-02 | The h1 of the start screen does not name the page ("Logowanie"). | fixed in `6a3db7c` |
| R1-25 | P3 | ui | web/src/features/formulas/cells.tsx:13 | – | The compliance badge wraps under the version, doubling the row height of BL-05. | carried: R2-10 |
| R1-26 | P3 | ui | web/e2e/states.spec.ts | UX-FILTER-01, UX-FILTER-03 | No end-to-end test of the formula list for an outdated address or reserved characters in the search. | fixed in `6a3db7c` |

Verdict: blocked

## Round 2 – 2026-12-03 – `6a3db7c`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P1 | ui | web/src/app/ProductShell.tsx:110 | AC US1/1, FR-002 | The menus now hold the same items, but the screen still has two account controls (header and sidebar footer); the header one is built by hand from Avatar, Button and DropdownMenu as a copy of the block's account trigger. | fixed in `046ea63` |
| R2-2 | P1 | standards | web/src/features/formulas/FormulaPage.tsx:85 | UX-STATE-03, UX-STATE-04 | No test checks that the details page keeps its header and sections while loading and after a failure, or that the retry loads the formula. | fixed in `046ea63` |
| R2-3 | P2 | ui | web/src/features/formulas/FormulaPage.tsx:18 | UX-TABLE-01 | The version history uses Table markup instead of the data-table block. | carried: R3-2 |
| R2-4 | P2 | ui | web/src/features/formulas/FormulasPage.tsx:83 | UX-STATE-01 | The empty list offers no action to create the first formula (creation comes with a later story). | carried: R3-3 |
| R2-5 | P2 | ui | web/src/app/ProductShell.tsx:66 | UX-FEED-02 | A failed person switch and a failed sign-out are reported only by a toast. | carried: R3-4 |
| R2-6 | P2 | spec | docs/structure.md:69 | II | The `app/` entry of docs/structure.md does not list screens.ts and showcase.ts. | fixed in `046ea63` |
| R2-7 | P2 | ui | web/src/features/sign-in/SignInPage.tsx:121 | UX-FEED-02 | The failed-sign-in alert and the account menu after a failed load of the people list have no end-to-end state with checkState. | fixed in `046ea63` |
| R2-8 | P2 | ui | web/src/app/ProductShell.tsx:94 | – | The people-list failure is one long menu item that is both message and retry; while loading, "Przełącz osobę" has nothing under it. | fixed in `046ea63` |
| R2-9 | P3 | standards | web/src/features/formulas/FormulaPage.tsx:102 | – | The "Ekran w przygotowaniu" state repeats InPreparation of the placeholder feature. | carried: R3-7 |
| R2-10 | P3 | ui | web/src/features/formulas/cells.tsx:13 | – | The compliance badge wraps under the version, doubling the row height of BL-05. | carried: R3-8 |
| R2-11 | P3 | spec | web/src/app/showcase.ts:5 | – | research.md R6 still says the locale is always pl. | fixed in `046ea63` |
| R2-12 | P3 | spec | web/e2e/formulas.spec.ts:46 | – | tasks.md T024 does not list the new end-to-end tests. | fixed in `046ea63` |
| R2-13 | P3 | ui | web/src/features/sign-in/SignInPage.tsx:112 | – | The h1 "Logowanie" is smaller than the brand line above it. | fixed in `046ea63` |
| R2-14 | P3 | standards | web/src/app/screens.ts:18 | – | The group lookup in navFor is hard to read. | fixed in `046ea63` |

Verdict: blocked

## Round 3 – 2026-12-03 – `046ea63`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P1 | standards | web/src/app/ProductShell.tsx:83 | FR-002 | The account menu's loading item ("Wczytywanie listy osób…") is new behaviour that no test opens. | fixed in `f09b8b4` |
| R3-2 | P2 | ui | web/src/features/formulas/FormulaPage.tsx:18 | UX-TABLE-01 | The version history uses Table markup instead of the data-table block. | carried: R4-1 |
| R3-3 | P2 | ui | web/src/features/formulas/FormulasPage.tsx:83 | UX-STATE-01 | The empty list offers no action to create the first formula (creation comes with a later story). | carried: R4-2 |
| R3-4 | P2 | ui | web/src/app/ProductShell.tsx:56 | UX-FEED-02 | A failed person switch and a failed sign-out are reported only by a toast. | carried: R4-3 |
| R3-5 | P2 | spec | specs/006-walking-skeleton/tasks.md:44 | I | T014 still says the person and the account menu are in the header. | fixed in `f09b8b4` |
| R3-6 | P2 | ui | web/src/app/ProductShell.tsx:116 | FR-002 | With the sidebar collapsed or on a narrow screen, the signed-in person's name and role are not visible at a glance. | carried: R4-4 |
| R3-7 | P3 | standards | web/src/features/formulas/FormulaPage.tsx:102 | – | The "Ekran w przygotowaniu" state repeats InPreparation of the placeholder feature. | carried: R4-5 |
| R3-8 | P3 | ui | web/src/features/formulas/cells.tsx:13 | – | The compliance badge wraps under the version, doubling the row height of BL-05. | carried: R4-6 |
| R3-9 | P3 | spec | web/src/mocks/handlers/session.ts:31 | – | plan.md and T006 do not list the new `session` mock scenario. | fixed in `f09b8b4` |
| R3-10 | P3 | ui | web/src/app/ProductShell.tsx:94 | – | In the sidebar's narrower account menu some person items wrap onto two lines. | carried: R4-7 |
| R3-11 | P3 | standards | web/e2e/states.spec.ts:140 | – | The header comment of states.spec.ts does not list the two new states. | fixed in `f09b8b4` |
| R3-12 | P3 | standards | web/src/app/shell.test.tsx:7 | – | Extra blank lines after the imports (also SignInPage.test.tsx) and at the end of states.spec.ts. | fixed in `f09b8b4` |

Verdict: blocked

## Round 4 – 2026-12-03 – `f09b8b4`

Escalated: Tak, jeszcze jedna runda (Rekomendowane)

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R4-1 | P2 | ui | web/src/features/formulas/FormulaPage.tsx:18 | UX-TABLE-01 | The version history uses Table markup instead of the data-table block. | deferred: #9 |
| R4-2 | P2 | ui | web/src/features/formulas/FormulasPage.tsx:83 | UX-STATE-01 | The empty list offers no action to create the first formula (creation comes with a later story). | deferred: #9 |
| R4-3 | P2 | ui | web/src/app/ProductShell.tsx:56 | UX-FEED-02 | A failed person switch and a failed sign-out are reported only by a toast. | deferred: #9 |
| R4-4 | P2 | ui | web/src/app/ProductShell.tsx:116 | FR-002 | With the sidebar collapsed or on a narrow screen, the signed-in person's name and role are not visible at a glance. | deferred: #9 |
| R4-5 | P3 | standards | web/src/features/formulas/FormulaPage.tsx:102 | – | The "Ekran w przygotowaniu" state repeats InPreparation of the placeholder feature. | carried: R5-1 |
| R4-6 | P3 | ui | web/src/features/formulas/cells.tsx:13 | – | The compliance badge wraps under the version, doubling the row height of BL-05. | carried: R5-2 |
| R4-7 | P3 | ui | web/src/app/ProductShell.tsx:94 | – | In the sidebar's narrower account menu some person items wrap onto two lines. | carried: R5-3 |

Verdict: pass with remarks

## Round 5 – 2026-12-03 – `7464dbc`

Escalated: Tak, wyślij (Rekomendowane)

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R5-1 | P3 | standards | web/src/features/formulas/FormulaPage.tsx:102 | – | The "Ekran w przygotowaniu" state repeats InPreparation of the placeholder feature. | open |
| R5-2 | P3 | ui | web/src/features/formulas/cells.tsx:13 | – | The compliance badge wraps under the version, doubling the row height of BL-05. | open |
| R5-3 | P3 | ui | web/src/app/ProductShell.tsx:94 | – | In the sidebar's narrower account menu some person items wrap onto two lines. | open |

Verdict: pass with remarks

