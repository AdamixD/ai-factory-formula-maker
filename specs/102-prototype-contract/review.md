# Review record: 102-prototype-contract

## Round 1 – 2026-12-10 – `9d1f82c`

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | web/e2e/__screenshots__/ | SC-003, FR-010 | The range changes the screen texts of captured states ("formula loading", "formula error", "existing number", "reserved number refused", "copy refused for a number in use") but no baseline under `web/e2e/__screenshots__/`; SC-003, the Independent Test of US3 and quickstart step 4 expect exactly these baselines to change, and no task updates them while every task is ticked. | carried: R2-1 |
| R1-2 | P1 | spec | web/e2e/formula-drafts.spec.ts:6 | FR-009 | #35 R3-4 is not fixed in this changed file: its header still cites the deprecated FR-24 for the discard instead of FR-35. | fixed in 9177338 |
| R1-3 | P1 | spec | web/src/lib/refusals.ts:64 | AC US1/2 | No screen test feeds a 422 `errors[]` to a form, so `fieldTexts` and its use in `NewFormulaPage`, `IngredientForm`, `RawMaterialForm` and `LimitForm` are untested; the scenario's own example, a blank INCI name (`inci-name-blank`), has no mock test either. | fixed in 9177338 |
| R1-4 | P2 | spec | specs/102-prototype-contract/spec.md:17 | VIII | All six answers are still marked "recommended, awaiting confirmation"; nothing records the product owner's confirmation, though Q6 and FR-010 change accepted texts. | fixed in 228ae38 |
| R1-5 | P2 | spec | web/src/domain/user.ts:30 | III | Lines added or rewritten in the range cite superseded or deprecated IDs as current: ADR-0001 (superseded by ADR-0002) in `user.ts:30`; FR-21 (→ FR-31) in `api/formulas.ts:12`, `domain/formula.ts:9`, `:224`, `domain/formula.test.ts:7`, `:88`, `mocks/handlers/formulas.ts:30`, `mocks/handlers/formulas.test.ts:26`; FR-33 (→ FR-36) in `features/formulas/search.ts:36`. | fixed in 9177338 |
| R1-6 | P2 | standards | web/src/domain/user.ts:46 | – | The branch of `groupsOf` for a member of several directory groups is reached by no test and no sample person, yet it decides the role label the shell shows (`roleLabelOf`). | fixed in 9177338 |
| R1-7 | P3 | standards | web/src/features/ingredients/LimitForm.tsx:58 | – | The inline `format` of `defaultsOf` repeats the thousandths-to-Polish-decimal formatting of `percentOfThousandths` (`lib/approval-terms.ts:9`) without the " %". | fixed in 9177338 |
| R1-8 | P3 | standards | web/src/domain/composition.test.ts:10 | – | The test helper `uuid` is copied word for word in `domain/comparison.test.ts:8` and re-implements `sampleId` of `mocks/data/ids.ts` under a kind `KINDS` does not list. | fixed in 9177338 |
| R1-9 | P3 | standards | web/src/domain/batch.ts:60 | – | The fallback of `DEFAULT_BATCH` writes the 5 kg pilot batch a second time, the duplication #21 R2-3 removes. | fixed in 9177338 |

Verdict: blocked

## Round 2 – 2026-12-10 – `11cba50`

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P1 | spec | web/e2e/__screenshots__/ | SC-003, FR-010 | The two region baselines of `formula-drafts.spec.ts` now change, but the four page baselines "formula loading", "formula error" (`states.spec.ts`), "details error" (`raw-materials.spec.ts`) and "existing number" (`formula-new.spec.ts`) are unchanged at HEAD; T022 is honestly unticked, but SC-003 and the Independent Test of US3 are not met yet. | fixed in d8cdf5d |
| R2-2 | P1 | spec | web/src/mocks/handlers/http.ts:32 | II | The delta makes the planned US-13/US-14 409 codes provisional, but `docs/tech.md:44` still says the mocks answer the refusal codes of the contract, and `docs/structure.md:95` lists `handlers/http.ts` without the provisional refusals. | fixed in f40ef89 |
| R2-3 | P3 | standards | web/src/domain/formula.ts:9 | – | The ID update left requirement lists out of order ("FR-05, FR-06, FR-31, FR-27, FR-32, FR-37"), also in `domain/formula.test.ts:7`, `mocks/handlers/formulas.ts:30`, `features/formulas/Composition.tsx:36` and `features/formulas/LimitCheck.test.tsx:11`. | carried: R3-1 |
| R2-4 | P3 | standards | web/src/lib/approval-terms.ts:9 | – | `decimalOfShare` fills the ingredient limit form but lives in the module of the approval words; `lib/limit-terms.ts` is the module the dictionary and the limit check share; `decimalOfThousandths` is exported but used only in its file. | carried: R3-2 |

Verdict: blocked

## Round 3 – 2026-12-10 – `62274fd`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

The ui axis reviewed the whole branch (`0f6b3f9..f40ef89`, its first review, with the screenshots of
`npm run e2e:shots`) and then this round's delta with its changed baselines.

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P3 | standards | web/src/domain/formula.ts:9 | – | The ID update left requirement lists out of order ("FR-05, FR-06, FR-31, FR-27, FR-32, FR-37"), also in `domain/formula.test.ts:7`, `mocks/handlers/formulas.ts:30`, `features/formulas/Composition.tsx:36` and `features/formulas/LimitCheck.test.tsx:11`. | carried: R4-2 |
| R3-2 | P3 | standards | web/src/lib/approval-terms.ts:9 | – | `decimalOfShare` fills the ingredient limit form but lives in the module of the approval words; `lib/limit-terms.ts` is the module the dictionary and the limit check share; `decimalOfThousandths` is exported but used only in its file. | carried: R4-3 |
| R3-3 | P3 | ui | web/src/features/raw-materials/RawMaterialPage.tsx:184 | ui-patterns (redundant text) | While a raw material's page loads or fails, the h1 and the description under it both read "Surowiec" (baseline `raw-materials.spec.ts` "details error"); FR-010 sets only the title, so the description could say what the page is, as the ingredient page does. | overridden: keep "Surowiec" in both header and description while the raw material page loads or fails – accepted text, no change (product owner through the coordinator, 2026-12-10) |

Verdict: pass with remarks

## Round 4 – 2026-12-10 – `7acd771`

Kind: technical – ci: CI `Web` (run 48543781931) failed on the page capture "TN-03 without phase B" of `web/e2e/formula-editor.spec.ts`, whose page scroll after a menu click differed between CI runs; the state now captures the composition table.

Scope: narrow

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R4-1 | P3 | standards | web/e2e/formula-editor.spec.ts:141 | – | The new wait for the toasts to leave repeats the file's helper `closeToasts(page)` (lines 17–20), which the same test calls further down. | deferred: #104 |
| R4-2 | P3 | standards | web/src/domain/formula.ts:9 | – | The ID update left requirement lists out of order ("FR-05, FR-06, FR-31, FR-27, FR-32, FR-37"), also in `domain/formula.test.ts:7`, `mocks/handlers/formulas.ts:30`, `features/formulas/Composition.tsx:36` and `features/formulas/LimitCheck.test.tsx:11`. | deferred: #104 |
| R4-3 | P3 | standards | web/src/lib/approval-terms.ts:9 | – | `decimalOfShare` fills the ingredient limit form but lives in the module of the approval words; `lib/limit-terms.ts` is the module the dictionary and the limit check share; `decimalOfThousandths` is exported but used only in its file. | deferred: #104 |

Verdict: pass with remarks

## Round 5 – 2026-12-10 – `1454cbf`

Kind: technical – ci: CI `Web` (run 48553092050) failed on the page capture "warning gone after the line is removed" of `web/e2e/formula-editor.spec.ts`, the second page capture whose scroll after a menu step differed between CI runs; the steps now wait for the page's sections, and the three states taken after a step capture the composition table.

Scope: narrow

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R5-1 | P2 | ui | web/e2e/formula-editor.spec.ts:89 | axis-ui §4 | The state "total within the tolerance" now captures only the composition table, without the total ("Suma składu") it is named after; the text assertion still checks it. The section (`section(page)`) would show it but is taller than the viewport, and its capture differed in its last pixel row between two container passes. | deferred: #104 |
| R5-2 | P2 | ui | web/e2e/formula-editor.spec.ts:211 | axis-ui §4 | The state "warning gone after the line is removed" captures the composition table, without the area of the warning "Skład zawiera surowiec nieaktywny" above it; the assertion checks its absence (the old page capture did not show it either). | deferred: #104 |

Verdict: pass with remarks
