# Review record: 011-raw-material-catalogue

## Round 1 – 2026-12-03 – `8b88f43`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | ui | web/src/features/raw-materials/columns.tsx:36 | E4 | At 1280 px the default raw material list (17 rows, 8 columns) is wider than the page: "Stan" is cut to "Akt…" and the view options, pagination and the header's mode toggle are pushed off-screen. | fixed in `551e5e6` |
| R1-2 | P0 | ui | web/src/features/raw-materials/RawMaterialForm.tsx:127 | UX-ACT-06 | The locked ingredient of a used raw material is shown as a disabled select instead of text. | fixed in `551e5e6` |
| R1-3 | P0 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:182 | UX-ACT-02 | "Usuń" in the header uses the outline style, the same as "Oznacz jako nieaktywny". | fixed in `551e5e6` |
| R1-4 | P0 | ui | web/src/features/ingredients/IngredientPage.tsx:191 | UX-ACT-02 | The ingredient's "Usuń" uses the outline style, not the destructive one. | fixed in `551e5e6` |
| R1-5 | P0 | ui | web/src/features/ingredients/LimitForm.tsx:71 | UX-FORM-07 | The hint of "Data weryfikacji" gives a pattern, not an example. | fixed in `551e5e6` |
| R1-6 | P1 | data | docs/domain-model.md:43 | FR-28 | The domain model and the glossary define a limit as always having a verification date; the feature keeps it empty until regulatory verifies it (and that puts the ingredient "to verify"). | fixed in `551e5e6` |
| R1-7 | P1 | standards | web/e2e/raw-material.spec.ts:55 | AC US2/6 | Reactivating a raw material ("Aktywuj") has no test at any level. | fixed in `551e5e6` |
| R1-8 | P1 | standards | web/src/features/ingredients/LimitForm.tsx:136 | AC US4/3 | "The limit changes only on yes" is tested only on the yes side; cancelling the lowering is untested. | fixed in `551e5e6` |
| R1-9 | P1 | standards | web/src/features/ingredients/LimitForm.tsx:124 | spec FR-009 | Choosing "Brak danych" in the limit form is untested. | fixed in `551e5e6` |
| R1-10 | P1 | ui | web/src/features/ingredients/IngredientPage.tsx:52 | AC US4/1, AC US4/4, E4 | For regulatory the limits table (7 columns, two inline buttons) overflows; "Edytuj" is clipped and on Glycerin "Ostatnia zmiana" and the actions are off-screen. | fixed in `551e5e6` |
| R1-11 | P1 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:213 | UX-STATE-04, UX-STATE-03 | When the details fail to load, the other sections keep loading skeletons that never resolve (also IngredientPage.tsx:226, :229). | fixed in `551e5e6` |
| R1-12 | P1 | ui | web/e2e/raw-material.spec.ts:49 | AC US2/3, AC US2/6, AC US2/7 | The details after a price change, the reactivated raw material and the list after a deletion are never captured with checkState. | fixed in `551e5e6` |
| R1-13 | P1 | ui | web/e2e/ingredient.spec.ts:44 | AC US4/3, AC US4/4, AC US4/5, AC US4/6 | Confirming a limit, Aqua leaving "Do weryfikacji", the new, renamed and deleted ingredient and the lowered limit are never captured with checkState. | fixed in `551e5e6` |
| R1-14 | P1 | spec | docs/structure.md:130 | II | "Pages of the product" still lists /raw-materials and /ingredients as in preparation and none of the new routes; plan.md says structure.md needs no change. | fixed in `551e5e6` |
| R1-15 | P2 | data | docs/domain-model.md:100 | FR-25, BR-16 | BR-16 lists the non-numeric applied limits as "missing or a text condition" and omits "not restricted". | fixed in `551e5e6` |
| R1-16 | P2 | standards | web/src/features/raw-materials/RawMaterialsPage.test.tsx:38 | – | The test "hides inactive raw materials until the state filter asks for them" never opens the list or the filter. | fixed in `551e5e6` |
| R1-17 | P2 | standards | web/src/features/raw-materials/RawMaterialForm.tsx:19 | – | The form schema restates the rules of RawMaterialInputSchema with different messages. | fixed in `551e5e6` |
| R1-18 | P2 | standards | web/src/features/ingredients/LimitForm.tsx:23 | – | schemaFor re-implements limitInputSchema and verificationDateSchema. | fixed in `551e5e6` |
| R1-19 | P2 | ui | web/src/features/ingredients/LimitForm.tsx:185 | UX-ACT-03, spec Clarifications | The lower-limit dialog promises the compliance flag, which comes only with US-04. | fixed in `551e5e6` |
| R1-20 | P2 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:182 | UX-ACT-05, UX-FEED-02 | "Usuń" and "Zmień nazwę" are disabled with the reason as muted text; enabled controls that explain the refusal, or an inline Alert, are preferred. | fixed in `551e5e6` |
| R1-21 | P2 | spec | docs/requirements/requirements.md:46 | FR-28, FR-29 | FR-28 and FR-29 are `accepted`, but nothing in the range records the maintainer's acceptance of their wording. | fixed in `551e5e6` |
| R1-22 | P2 | spec | web/e2e/ingredient.spec.ts | AC US4/4, AC US1/2, AC US2/3 | Untested outcomes: Aqua leaving "Do weryfikacji", search by "S-01", "Ostatnia zmiana" after an edit. | fixed in `551e5e6` |
| R1-23 | P3 | data | docs/GLOSSARY.md | – | "to verify" (Do weryfikacji) is not defined in the glossary. | fixed in `551e5e6` |
| R1-24 | P3 | standards | web/src/features/ingredients/labels.ts:31 | – | effectiveLimitPlain claims to serve search and sorting, which these columns do not use. | fixed in `551e5e6` |
| R1-25 | P3 | standards | web/src/features/ingredients/columns.tsx:36 | – | withCell is copied in three features and the term/description Row in two pages. | carried: R2-3 |
| R1-26 | P3 | spec | web/src/features/ingredients/IngredientsPage.tsx:21 | – | The filter is named "Weryfikacja" with an extra option "Zweryfikowane" the spec does not mention. | fixed in `551e5e6` |
| R1-27 | P3 | spec | specs/011-raw-material-catalogue/tasks.md:92 | – | T030 names two catalogue gaps; the spec names a third (a filter's default value). | fixed in `551e5e6` |
| R1-28 | P3 | spec | specs/011-raw-material-catalogue/plan.md:31 | – | The plan says 19 ingredients and 10 routes; there are 17 and 9. | fixed in `551e5e6` |

Verdict: blocked

## Round 2 – 2026-12-03 – `656b8cf`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P1 | spec | web/src/features/raw-materials/columns.tsx:44 | FR-001, AC US1/1 | The separate "Funkcja" column the grilling decided is merged into "Nazwa handlowa / funkcja"; spec.md records no decision for it. | fixed in `1bad0af` |
| R2-2 | P1 | ui | web/src/features/ingredients/IngredientPage.tsx:159 | UX-ACT-04 | "Edytuj limit" in the row menu navigates from onClick instead of being a link. | fixed in `1bad0af` |
| R2-3 | P3 | standards | web/src/features/ingredients/columns.tsx:36 | – | withCell is copied in three features and the term/description Row in two pages. | carried: R3-2 |
| R2-4 | P3 | standards | web/src/features/raw-materials/columns.tsx:43 | – | Code comments cite review finding IDs as their reason (also IngredientPage.tsx:66). | fixed in `1bad0af` |
| R2-5 | P3 | ui | web/src/features/ingredients/IngredientPage.tsx:84 | – | The limits table's first column is headed "Rodzaj" but leads with the product type. | fixed in `1bad0af` |
| R2-6 | P3 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:199 | – | The refusal alert stays after the user follows its advice (also IngredientPage.tsx:298). | fixed in `1bad0af` |
| R2-7 | P3 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:200 | – | The refusal alerts have no icon (also IngredientPage.tsx:299). | fixed in `1bad0af` |

Verdict: blocked

## Round 3 – 2026-12-03 – `1bad0af`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P1 | standards | web/src/features/raw-materials/RawMaterialPage.tsx:150 | FR-005, AC US2/5, AC US4/6 | The refusal alert now clears after another action (also IngredientPage.tsx:190), but no test checks it. | fixed in `e703aae` |
| R3-2 | P3 | standards | web/src/features/ingredients/IngredientPage.tsx:33 | – | The term/description Row component is copied in IngredientPage.tsx and RawMaterialPage.tsx:28. | fixed in `e703aae` |
| R3-3 | P3 | spec | web/src/features/raw-materials/columns.tsx:41 | FR-001 | The comment speaks of eight columns; the list has seven. | fixed in `e703aae` |
| R3-4 | P3 | standards | web/src/features/ingredients/columns.tsx:36 | – | Removing the local withCell left two blank lines in a row (also raw-materials and formulas columns.tsx). | fixed in `e703aae` |

Verdict: blocked

## Round 4 – 2026-12-03 – `4876afb`

Escalated: 1a – zgoda na rundę 4: dopisz test zachowania „komunikat o odmowie usunięcia znika po innej akcji”, popraw 3 drobiazgi, krótki przegląd tylko tych zmian. Potem przyślij opis PR.

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

No findings.

Verdict: pass

## Round 5 – 2026-12-03 – `2e3bd56`

Escalated: 1a – tak: wyślij gałąź i otwórz PR „feat: #11 raw material catalogue and ingredient dictionary with limits”. Zrzuty wzorcowe z CI dołóż jak opisałeś, z krótką rundą przeglądu. Po zielonym CI daj znać – wtedy zdecyduję o scaleniu.

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R5-1 | P2 | ui | web/src/features/ingredients/IngredientPage.tsx:212 | heuristic 4 | On an unused ingredient "Zmień nazwę" (a Link with the outline button style) shows no border, unlike the outlined Button on a used ingredient; the new baselines lock it in. | deferred: #13 |
| R5-2 | P3 | ui | web/e2e/__screenshots__/raw-material.spec.ts/price-changed-light.png | heuristic 2 | The fixed test clock (2026-01-15) is earlier than the seed dates, so screenshots show a change older than the initial load and a verification date before its source. | deferred: #13 |

Verdict: pass with remarks
