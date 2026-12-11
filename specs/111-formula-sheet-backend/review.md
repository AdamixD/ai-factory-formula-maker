# Review record: 111-formula-sheet-backend

## Round 1 – 2026-12-11 – `1292778`

Axes: spec, standards, contract, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | contract | contracts/openapi.yaml:4 | core T-57 | 0.4.0 → 0.5.0 while the canon calls the change not breaking; in 0.x a new operation alone is a `y` change. The new `x-preconditions` code of getFormulaSheet and getInciList and the widened `FormulaSheet.totalSharePct` are breaking by the contract rules, and the spec must name them. | fixed in `1529540` |
| R1-2 | P1 | spec | docs/tech.md:44 | II | The Mocks row (and docs/structure.md:99) still says US-14's `version-not-approved` is a proposal the contract does not name; contract 0.5.0 adopts it. | fixed in `11c02a8` |
| R1-3 | P1 | spec | docs/tech.md:15 | II | The Contract row records every version up to 0.4.0 and has no 0.5.0 entry. | fixed in `11c02a8` |
| R1-4 | P1 | spec | contracts/idp.yaml:5 | FR-007, FR-013, II | The manifest and docs/tech.md say the client for the call to report-service comes with US-14, but no `client` is declared, so the identity team cannot register the client credentials the export needs. | fixed in `1529540` |
| R1-5 | P1 | spec | api/app/outputs/rules.py:123 | AC US2/2 | The card leaves out phases without lines and reads an empty description as "Faza X"; the spec's scenario says one phase per phase with its description, and only research R7 records the change. | fixed in `5767858` |
| R1-6 | P1 | spec | api/tests/test_formula_sheet_api.py:96 | AC US1/5 | No test shows that a rejected, lapsed or expired request stays off the sheet or the card. | fixed in `5767858` |
| R1-7 | P2 | spec | api/tests/test_formula_sheet_api.py:105 | AC US1/6, AC US3/4 | No test refuses a not-selected version for the sheet, the export or the INCI list. | fixed in `5767858` |
| R1-8 | P3 | contract | contracts/openapi.yaml:1443 | – | `WholeGramBatchSize`'s pattern accepts up to 9 999 999 while its description and vector stop at 1 000 000; bound it as `BatchSize` does. | fixed in `1529540` |
| R1-9 | P3 | data | docs/domain-model.md:139 | BR-20; BR-01 | "approved within BR-01's tolerance" includes exactly 100 %, which does get a PDF; say "at a total other than exactly 100 %". | fixed in `11c02a8` |
| R1-10 | P3 | standards | api/app/outputs/repository.py:13 | – | `ACCEPTED` and `INTERNAL` copy `DeviationStatus.ACCEPTED` and `LimitKind.INTERNAL`. | fixed in `5767858` |
| R1-11 | P3 | standards | api/app/outputs/service.py:222 | – | `deviation_texts` reads the version again and narrows it with a bare `assert`; pass the version in. | fixed in `5767858` |
| R1-12 | P3 | standards | api/app/outputs/rules.py:73 | – | `plain()` assigns a local only to return it. | fixed in `5767858` |
| R1-13 | P3 | standards | api/app/integrations/report_service/records.py:71 | – | `Report` has camelCase attributes, unlike the snake_case fields with aliases everywhere else. | fixed in `5767858` |

Verdict: blocked

## Round 2 – 2026-12-11 – `714dbd8`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P2 | contract | contracts/idp.yaml:43 | core NFR-09 | The delta declares the service's `client` in the manifest, but plan.md:157 still says `contracts/idp.yaml` does not change and no task covers it. | fixed in `7d53492` |
| R2-2 | P3 | standards | api/tests/output_support.py:209 | – | `after_rejection_and_lapse` imports `composition` and `line_id` inside the function although the module imports from `tests.formula_support` at the top; its nested `set_share` reads `version` before it is bound. | fixed in `7d53492` |

Verdict: pass with remarks

## Round 3 – 2026-12-11 – `7d53492`

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

No findings.

Verdict: pass
