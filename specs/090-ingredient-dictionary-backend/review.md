# Review record: 090-ingredient-dictionary-backend

## Round 1 – 2026-12-09 – `4f4fede`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | contract | api/app/ingredients/schemas.py:124 | SC-001, core ADR-0056 | The canon accepts any string of 1–120 characters for `IngredientInput.inciName` (and `LimitInput.sourceDesc`, `LimitForm.conditionDesc`), but a schema-valid value with U+0000 is refused: PostgreSQL rejects NUL and core's `app/core/problems.py` answers 422 `text_invalid` at the empty pointer, which no invariant of the canon names; gate 3 fails intermittently on it (research R14). | overridden: Override by the PO (coordinator, on the maintainer's delegation), 2026-12-09: NUL in a schema-valid text is a contradiction inside core (core answers 422 text_invalid, core's gate 3 refuses it), not a product defect; it is fixed in core T-58 (AdamixD/ai-factory-core#441, finding 19). US-10 does not change its vectors and merges only after formula-maker syncs to the core release that contains T-58. |
| R1-2 | P2 | contract | contracts/openapi.yaml:905 | FR-003 | The 409 codes `ingredient-name-taken` (createIngredient, renameIngredient) and `ingredient-in-use` (renameIngredient, deleteIngredient, BR-23) are named nowhere in the canon, so a consumer cannot learn them from it. | fixed in `abb9fbe` |
| R1-3 | P2 | standards | api/app/common/types.py:28 | – | No test covers `JsonDate`'s refusal of a number or a date-time for `verificationDate` (research R5); the suite stays green without the validator. | fixed in `abb9fbe` |
| R1-4 | P2 | standards | api/app/ingredients/service.py:295 | – | `flush_name`'s mapping of a concurrent `ak1_ingredient` violation to 409 `ingredient-name-taken` and its re-raise of other integrity errors have no test. | fixed in `abb9fbe` |
| R1-5 | P2 | standards | api/app/invariants.py:42 | – | The registry entries `verification_date` and `source` copy `pydantic_check` without its guard and return the raw Pydantic error type as the vector code, so an unmapped error yields a made-up code instead of failing. | fixed in `abb9fbe` |
| R1-6 | P2 | spec | specs/090-ingredient-dictionary-backend/tasks.md:67 | SC-005 | T028 is ticked while research R14 records gate 3's NUL failure; the plan's constraint (every 422 for a schema-valid body carries a vector's code), SC-005 and the spec's Clarifications do not record the deviation. | fixed in `abb9fbe` |
| R1-7 | P2 | spec | api/app/ingredients/service.py:295 | Q6, FR-003 | The case-insensitive name check runs before the insert without a lock and the race fallback maps only the case-sensitive `ak1_ingredient`, so concurrent creates of "Glycerin" and "glycerin" can both succeed. | fixed in `abb9fbe` |
| R1-8 | P2 | spec | api/app/accounts/service.py:40 | Q1 | `ensure` sets `user_name` only when empty and `sign_in` never refreshes it, although Q1 and `docs/data-model.md` define the name as the one at the latest sign-in. | fixed in `abb9fbe` |
| R1-9 | P3 | contract | contracts/openapi.yaml:1833 | – | `sourceDesc`'s description does not say that the source is stored without its outer spaces, as `inciName`'s does. | fixed in `abb9fbe` |
| R1-10 | P3 | contract | contracts/openapi.yaml:1805 | – | The descriptions of `inciName`, `sourceDesc` and "Changes from 0.3.2" say "spaces only", while the vectors and the code refuse any whitespace only. | fixed in `abb9fbe` |
| R1-11 | P3 | standards | api/app/ingredients/repository.py:92 | – | `now()` is defined twice word for word (also `api/app/accounts/repository.py:25`); `limits_of` exists here and in `api/app/compliance/repository.py:119` with different shapes. | carried: R2-2 |
| R1-12 | P3 | standards | api/app/compliance/repository.py:26 | – | `VersionInForce.formula_uid` is typed `object`, which forces a `type: ignore` in `api/app/ingredients/service.py:144`. | fixed in `abb9fbe` |
| R1-13 | P3 | standards | api/app/ingredients/service.py:312 | – | `record()` takes ten positional parameters passed by position; same-typed arguments can be swapped silently. | fixed in `abb9fbe` |
| R1-14 | P3 | standards | api/tests/test_ingredients_api.py:321 | – | `lastChangeTs` values are compared as ISO strings, which disagrees with time order when the microsecond is 0. | fixed in `abb9fbe` |
| R1-15 | P3 | standards | api/tests/test_limit_impact_api.py:127 | – | `Session` is imported inside the test body. | fixed in `abb9fbe` |
| R1-16 | P3 | spec | specs/090-ingredient-dictionary-backend/plan.md:37 | – | The plan's constraint and T027 do not name the canon's new components `EffectiveLimitCondition` and `IngredientRawMaterial` (research R13). | fixed in `abb9fbe` |
| R1-17 | P3 | spec | docs/tech.md:81 | II | `docs/tech.md` does not mention the product's `JsonDate` and `PositiveSharePercent` request types, and its "Contract" row stops at 0.3.1. | fixed in `abb9fbe` |

Verdict: blocked

## Round 2 – 2026-12-09 – `abb9fbe`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P2 | standards | api/tests/test_ingredients_api.py:320 | – | The concurrency test takes the name's lock with its own copy of the SQL and requests the name already in lower case, so it would still pass if `repository.lock_name` stopped lower-casing the name. | fixed in `6185f73` |
| R2-2 | P3 | standards | api/app/ingredients/repository.py:105 | – | `now()` is defined twice word for word (also `api/app/accounts/repository.py:25`); `limits_of` exists here and in `api/app/compliance/repository.py:120` with different shapes. | carried: R3-1 |
| R2-3 | P3 | contract | contracts/openapi.yaml:909 | FR-003 | The new 409 descriptions of createIngredient and renameIngredient (`:952`) say "outer spaces aside" while the rest of the canon says "outer whitespace" and the code strips all outer whitespace (also found by the spec axis). | fixed in `6185f73` |
| R2-4 | P3 | standards | api/app/invariants.py:42 | – | `vector_code` copies how core's `pydantic_check` reads the code from `ctx`; without a note naming the core candidate (`pydantic_check` with a validation context) the copies may drift. | fixed in `6185f73` |

Verdict: pass with remarks

## Round 3 – 2026-12-09 – `6185f73`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P3 | standards | api/app/ingredients/repository.py:105 | – | `now()` is defined twice word for word (also `api/app/accounts/repository.py:25`); `limits_of` exists here and in `api/app/compliance/repository.py:120` with different shapes. | open |

Verdict: pass with remarks
