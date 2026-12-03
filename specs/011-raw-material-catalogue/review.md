# Review record: 011-raw-material-catalogue

## Round 1 – 2026-12-03 – `8b88f43`

Axes: spec, standards, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | ui | web/src/features/raw-materials/columns.tsx:36 | E4 | At 1280 px the default raw material list (17 rows, 8 columns) is wider than the page: "Stan" is cut to "Akt…" and the view options, pagination and the header's mode toggle are pushed off-screen. | open |
| R1-2 | P0 | ui | web/src/features/raw-materials/RawMaterialForm.tsx:127 | UX-ACT-06 | The locked ingredient of a used raw material is shown as a disabled select instead of text. | open |
| R1-3 | P0 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:182 | UX-ACT-02 | "Usuń" in the header uses the outline style, the same as "Oznacz jako nieaktywny". | open |
| R1-4 | P0 | ui | web/src/features/ingredients/IngredientPage.tsx:191 | UX-ACT-02 | The ingredient's "Usuń" uses the outline style, not the destructive one. | open |
| R1-5 | P0 | ui | web/src/features/ingredients/LimitForm.tsx:71 | UX-FORM-07 | The hint of "Data weryfikacji" gives a pattern, not an example. | open |
| R1-6 | P1 | data | docs/domain-model.md:43 | FR-28 | The domain model and the glossary define a limit as always having a verification date; the feature keeps it empty until regulatory verifies it (and that puts the ingredient "to verify"). | open |
| R1-7 | P1 | standards | web/e2e/raw-material.spec.ts:55 | AC US2/6 | Reactivating a raw material ("Aktywuj") has no test at any level. | open |
| R1-8 | P1 | standards | web/src/features/ingredients/LimitForm.tsx:136 | AC US4/3 | "The limit changes only on yes" is tested only on the yes side; cancelling the lowering is untested. | open |
| R1-9 | P1 | standards | web/src/features/ingredients/LimitForm.tsx:124 | spec FR-009 | Choosing "Brak danych" in the limit form is untested. | open |
| R1-10 | P1 | ui | web/src/features/ingredients/IngredientPage.tsx:52 | AC US4/1, AC US4/4, E4 | For regulatory the limits table (7 columns, two inline buttons) overflows; "Edytuj" is clipped and on Glycerin "Ostatnia zmiana" and the actions are off-screen. | open |
| R1-11 | P1 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:213 | UX-STATE-04, UX-STATE-03 | When the details fail to load, the other sections keep loading skeletons that never resolve (also IngredientPage.tsx:226, :229). | open |
| R1-12 | P1 | ui | web/e2e/raw-material.spec.ts:49 | AC US2/3, AC US2/6, AC US2/7 | The details after a price change, the reactivated raw material and the list after a deletion are never captured with checkState. | open |
| R1-13 | P1 | ui | web/e2e/ingredient.spec.ts:44 | AC US4/3, AC US4/4, AC US4/5, AC US4/6 | Confirming a limit, Aqua leaving "Do weryfikacji", the new, renamed and deleted ingredient and the lowered limit are never captured with checkState. | open |
| R1-14 | P1 | spec | docs/structure.md:130 | II | "Pages of the product" still lists /raw-materials and /ingredients as in preparation and none of the new routes; plan.md says structure.md needs no change. | open |
| R1-15 | P2 | data | docs/domain-model.md:100 | FR-25, BR-16 | BR-16 lists the non-numeric applied limits as "missing or a text condition" and omits "not restricted". | open |
| R1-16 | P2 | standards | web/src/features/raw-materials/RawMaterialsPage.test.tsx:38 | – | The test "hides inactive raw materials until the state filter asks for them" never opens the list or the filter. | open |
| R1-17 | P2 | standards | web/src/features/raw-materials/RawMaterialForm.tsx:19 | – | The form schema restates the rules of RawMaterialInputSchema with different messages. | open |
| R1-18 | P2 | standards | web/src/features/ingredients/LimitForm.tsx:23 | – | schemaFor re-implements limitInputSchema and verificationDateSchema. | open |
| R1-19 | P2 | ui | web/src/features/ingredients/LimitForm.tsx:185 | UX-ACT-03, spec Clarifications | The lower-limit dialog promises the compliance flag, which comes only with US-04. | open |
| R1-20 | P2 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:182 | UX-ACT-05, UX-FEED-02 | "Usuń" and "Zmień nazwę" are disabled with the reason as muted text; enabled controls that explain the refusal, or an inline Alert, are preferred. | open |
| R1-21 | P2 | spec | docs/requirements/requirements.md:46 | FR-28, FR-29 | FR-28 and FR-29 are `accepted`, but nothing in the range records the maintainer's acceptance of their wording. | open |
| R1-22 | P2 | spec | web/e2e/ingredient.spec.ts | AC US4/4, AC US1/2, AC US2/3 | Untested outcomes: Aqua leaving "Do weryfikacji", search by "S-01", "Ostatnia zmiana" after an edit. | open |
| R1-23 | P3 | data | docs/GLOSSARY.md | – | "to verify" (Do weryfikacji) is not defined in the glossary. | open |
| R1-24 | P3 | standards | web/src/features/ingredients/labels.ts:31 | – | effectiveLimitPlain claims to serve search and sorting, which these columns do not use. | open |
| R1-25 | P3 | standards | web/src/features/ingredients/columns.tsx:36 | – | withCell is copied in three features and the term/description Row in two pages. | open |
| R1-26 | P3 | spec | web/src/features/ingredients/IngredientsPage.tsx:21 | – | The filter is named "Weryfikacja" with an extra option "Zweryfikowane" the spec does not mention. | open |
| R1-27 | P3 | spec | specs/011-raw-material-catalogue/tasks.md:92 | – | T030 names two catalogue gaps; the spec names a third (a filter's default value). | open |
| R1-28 | P3 | spec | specs/011-raw-material-catalogue/plan.md:31 | – | The plan says 19 ingredients and 10 routes; there are 17 and 9. | open |

Verdict: blocked
