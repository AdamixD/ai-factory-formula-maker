# Review record: 097-formula-composition-backend

## Round 1 – 2026-12-10 – `72f0e21`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P2 | contract | contracts/openapi.yaml:370 | core ADR-0050, core #447 | `addPhase` (`x-invariants: [phase-letters]`), `addFormulaLine` and `updateFormulaLine` (`x-invariants: [qs-line, raw-material-once-per-phase]`) list 409 codes no vector names (`version-not-draft`, `phase-unknown`, `raw-material-unknown`, `raw-material-inactive`); gate 3's binding (`conflict_failure`) wants a 409 to a schema-valid request on such an operation to carry one of its vectors' codes. Gate 3 passes today only because random identifiers get 404 first. | open |
| R1-2 | P2 | standards | api/app/common/types.py:68 | GR-API-001, II | `NamedDecimal` is a second decimal-string type next to core's `DecimalString`: its `parse` repeats the logic, `SharePercent` copies `PERCENT3_PATTERN`, and it serialises to three places while `DecimalString` and `PositiveShare` keep the stored form, so one answer mixes `"maxSharePct": "0.8"` and `"excessSharePct": "0.100"`; the Decimals row of docs/tech.md (spec axis, docs/tech.md:82) does not describe it. | open |
| R1-3 | P2 | standards | api/app/compositions/service.py:244 | research R6 | `finish()` maps a violation of `fk_raw_material_formula_line` to 409 `raw-material-unknown`, but no test reaches it, and the `FOR KEY SHARE` lock of `raw_material_by_uid` makes a concurrent delete wait, so the branch may never run: test it or remove it. | open |
| R1-4 | P2 | spec | api/tests/test_formulas_api.py:351 | AC US4/4, SC-004, Q9 | The marketing test seeds an approved version, a draft and a drafts-only formula, but no superseded version (which marketing sees) and no submitted, not selected or discarded one (which it never receives), so the Q9 note is shown for the approved half only. | open |
| R1-5 | P2 | spec | api/tests/test_formulas_api.py:251 | AC US3/5, AC US5/2 | The source test covers superseded, another formula and an unknown id, not not-selected and discarded sources; the not-a-draft test checks only a submitted version and 4 of the 9 changing operations. | open |
| R1-6 | P3 | standards | api/app/formulas/service.py:39 | – | Version status strings are defined in several modules (`DRAFT`, `APPROVED`, `OPEN`, `DISCARDED`, `SHOWN_TO_MARKETING`, bare literals) instead of `schemas.VersionStatus`; `APPROVED` is a string here and a set in `formulas/rules.py`. | open |
| R1-7 | P3 | standards | api/app/formulas/service.py:160 | – | `update_version` builds the `formula-version-not-found` problem inline although `compositions.service.not_found` builds it. | open |
| R1-8 | P3 | standards | api/app/formulas/service.py:316 | – | `cast(Any, …)` turns off type checking for `formulaStatusCode`, `versionEventTypeCode` and `deviationStatusCode`. | open |
| R1-9 | P3 | standards | api/app/compositions/service.py:38 | – | `refusal(code, detail)` only calls `DomainError(code, detail)`. | open |
| R1-10 | P3 | standards | api/app/formulas/repository.py:53 | – | `holders_of` already filters on the number, so `rules.number_taken(…, held)` reduces to `bool(held)`. | open |
| R1-11 | P3 | standards | api/tests/test_composition_rules.py:148 | – | The helper `check` has `# type: ignore[no-untyped-def]` instead of `-> Check`. | open |
| R1-12 | P3 | spec | specs/097-formula-composition-backend/tasks.md:26 | tasks.md T009 | T009 names `api/tests/api_support.py` for the seed helpers; they are in the new `api/tests/formula_support.py`, which plan and tasks do not name. | open |
| R1-13 | P3 | spec | api/app/common/types.py:68 | plan.md | `NamedDecimal`, `SharePercent` and `ShareSum` go into `api/app/common/types.py`, which the plan's source tree does not name. | open |

Verdict: pass with remarks
