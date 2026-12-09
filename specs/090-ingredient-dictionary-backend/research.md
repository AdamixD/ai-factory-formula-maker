# Research: Signed-in user and the ingredient dictionary with limits on the backend

Facts come from core v0.3.4's managed files in `api/` (`app/core/audit.py`, `oidc.py`,
`problems.py`, `decimals.py`, `invariants.py`, `jsontypes.py`, `scripts/baseline_migration.py`,
`scripts/db_checks.py`, `migrations/env.py`) and `pyproject.toml` (import-linter contracts).

## R1. The account, its name and the last sign-in (spec Q1, Q2)

- **Decision**: a product slice `app/accounts/` owns `user_account`. `AccountService.ensure(signed_in)`
  resolves the caller's key with core's `audit.user_key(session)` (which inserts a missing row from
  the subject, created by the System user), then sets `user_name` to the stand-in (the subject,
  at most 100 characters, within the column's 1..200) when the row has none or when `signed_in` is
  true (the name at the latest sign-in, `docs/data-model.md`), and sets `last_sign_in_ts = now()`
  under the same condition. `getCurrentUser` calls it with `signed_in=True`
  and commits; every writing service method of this story calls it with `signed_in=False` before its
  first write. The stand-in is computed in one function (`account_name(principal)`), the only place
  to change when core gives `Principal` a name.
- **Rationale**: `Principal` carries no name (core v0.3.4, `app/core/oidc.py`); GR-AUTH-006 and
  GR-AUTH-007 forbid reading claims or the token in product code. Reusing `user_key` keeps one
  insert path, so the audit module and the slice never race for the row (`ON CONFLICT DO NOTHING`).
  `now()` is the transaction's time, equal to the row's `audit_create_ts`, so
  `ck_user_account_last_sign_in_ts` holds.
- **Alternatives considered**: reading the `name` claim from the token – forbidden (GR-AUTH-006,
  GR-AUTH-007); an empty name until core – the contract requires `userName` (minLength 1); a second
  insert path in the slice – races with the audit insert. Core candidate: `Principal.name` from the
  profile's standard `name` claim.

## R2. The roles of `/me`

- **Decision**: `CurrentUser.roles` lists the caller's roles that the canon's `Role` enumeration
  names, in its order; others in the token are left out.
- **Rationale**: the canon's `Role` is a closed list; an unknown role in a token would make the
  response invalid (gate 3). `/me` requires `Formula.Viewer`, so the list is never empty
  (`minItems: 1`).

## R3. Fixed-precision shares with the vector's codes (`share`)

- **Decision**: a product type `PositiveSharePercent` (`app/ingredients/schemas.py`, the canon's
  name) validates a string in two steps and raises `PydanticCustomError` whose type is the vector's
  code: not a string, or not `^(0|[1-9][0-9]*)(\.[0-9]{1,3})?$` → `share-format`; zero →
  `share-not-positive`; above 100 → `share-above-hundred`. Its JSON Schema is the canon's
  (`type: string`, `format: decimal`, the canon's pattern); a `Decimal` from a model is accepted.
- **Rationale**: core's `problems` turns each Pydantic error type into `errors[].code`, and core
  #403 lets gate 3 accept a 422 for a schema-valid body only with a vector's code. The two steps
  accept exactly the canon's pattern (leading zeros and four decimals stay `share-format`).
  `Percent3` of core has other codes and allows 0.
- **Alternatives considered**: `Percent3` with `Field(gt=0)` – codes `decimal_string_pattern` and
  `greater_than`, not the vector's.

## R4. `limit-form` at the field's pointer

- **Decision**: `LimitForm` checks the form in `field_validator`s of `maxSharePct` and
  `conditionDesc` (both `default=None`, `validate_default=True`), reading `limitFormCode` from the
  values validated before them, and raises `PydanticCustomError` with the vector's code. A text of
  spaces only counts as missing. `LimitInput(LimitForm)` adds `sourceDesc` and `verificationDate`;
  `LimitImpactInput` is `LimitForm` itself.
- **Rationale**: a model validator reports at the body (`/`), the vector and the contract at
  `/maxSharePct` or `/conditionDesc`. The registry's `pydantic_check` takes the first error, and the
  field order (value before condition) gives the vector's code in every case.

## R5. `verification-date` and "today" in Poland (spec Q5)

- **Decision**: `VerificationDate` accepts only a `YYYY-MM-DD` string (a product JSON type, as
  core's `jsontypes` does for date-times) and refuses a date after today with
  `verification-date-in-future`. Today is `today(info)`: the validation context's `today` when
  given (the registry entry passes the vector's), otherwise the date in `Europe/Warsaw`
  (`zoneinfo`, `tzdata` as a direct dependency so the image does not depend on the system's zone
  files). `verifyLimit` records the same date.
- **Alternatives considered**: the server's date (UTC in the image) – wrong between midnight and
  1–2 a.m. in Poland; the client's date – not in the contract.

## R6. Blank INCI names and sources (spec Q6, Q9)

- **Decision**: two invariants with vector files (PO Q9 A): `inci-name` (`inci-name-blank` at
  `/inciName`) and `limit-source` (`limit-source-blank` at `/sourceDesc`), named with
  `x-invariants` on IngredientInput.inciName and LimitInput's sourceDesc. The schema types
  `InciName` and `SourceDesc` trim the text and refuse one of spaces only; the registry wraps
  `IngredientInput` and `SourceDesc`.
- **Rationale**: the canon allows one space; stored trimmed it would be empty (the database
  refuses it), and gate 3 accepts a 422 only for an invariant the body names.

## R7. Effective limit, verification state (BR-05, BR-08)

- **Decision**: pure functions in `app/ingredients/limits.py`: `effective_limit(limits, product_type)`
  (the lowest number, legal on a tie, with the text conditions legal first; otherwise the texts;
  otherwise not restricted; no limit: missing), `oldest_verification(limits)` and
  `to_verify(limits)` – the prototype's `web/src/domain/ingredient.ts` rules.
- **Rationale**: the list, the ingredient and the compliance rule (R8) need them; unit-tested
  without a database.

## R8. The compliance flag and the impact preview (BR-16, spec Q3, Q4)

- **Decision**: a slice `app/compliance/` without a router: `rules.py` holds the pure BR-16 rule
  (`not_compliant(total, current, applied)`) and the ingredient totals of a version
  (`ingredient_totals(lines)`: the q.s. line's share is 100 % minus the others, 0 when they exceed
  100 %; each line contributes share × composition share / 100; totals rounded half up to 0.001);
  `repository.py` reads the versions in force (`version_status_code = 'approved'`) of a product type
  that contain an ingredient, their lines with compositions, their applied limits and the
  ingredient's current limits; `service.py` offers `affected_by(ingredient, kind, product_type,
  form)` for the preview and `flags(versions)` for US-12. Nothing is stored.
- **Rationale**: one rule for the preview now and the flag of `listFormulas`/`getFormula` later
  (FR-37); the prototype's `complianceIssues` is the reference. A missing applied limit counts as
  "not a number" (spec Assumptions).
- **Alternatives considered**: storing a flag on `formula_version` – the model computes it on
  request (`docs/data-model.md`, Computed values); a stub – refused by the product owner (Q3).

## R9. Ingredient names (spec Q6)

- **Decision**: the service trims the name and looks for another ingredient with
  `lower(inci_name) = lower(:name)`; a hit is 409 `ingredient-name-taken`. Before the check, a
  create or rename takes a transaction-scoped advisory lock on the lower-cased name
  (`pg_advisory_xact_lock(90, hashtext(lower(:name)))`), so two concurrent writes of "Glycerin"
  and "glycerin" are serialised and the second is refused; the table's key `ak1_ingredient` is
  case-sensitive and would let both in. A write of the same name the lock did not see (one
  outside the service) still hits `ak1_ingredient`, which the service maps to the same 409
  (raised `from` it). `ingredient-in-use`: a `composition` row of
  the ingredient exists.

## R10. Models of every table and the migrations

- **Decision**: typed models in the slices that own the tables: `accounts` (`user_account`),
  `ingredients` (`ingredient`, `ingredient_limit`, `limit_change`), `raw_materials`
  (`raw_material`, `composition`) and `formulas` (the other ten); the slices of US-11 and US-12 add
  their other modules. Columns, types, keys, constraint and index names are those of `schema.sql`
  (its domains: `numeric(6,3)` for shares, `varchar(n)` per domain). The first migration is
  `uv run python -m scripts.baseline_migration` (unchanged); `0002` names the System user
  `System` (`UPDATE user_account SET user_name = 'System' WHERE subject_id = 'system'`).
- **Rationale**: `scripts.db_checks` compares the models with the migrated schema and the
  migrations with `schema.sql` (core `af-fastapi`, T-11 research R7); the baseline seed leaves the
  name empty (T-11 data model).

## R11. Errors and statuses

- **Decision**: `DomainError` codes: `ingredient-not-found` (404), `limit-not-found` (404),
  `ingredient-name-taken` (409), `ingredient-in-use` (409). Path parameters of kind and product
  type use the canon's enumerations, so an unknown value is a 422 from validation.
- **Rationale**: the canon lists exactly these statuses per operation; codes are stable and
  kebab-case like the vectors'.

## R12. Contract 0.3.3

- **Decision**: remove `x-planned: US-10` from the eleven operations, bump `info.version` to
  0.3.3 and add "Changes from 0.3.2" (not breaking: no operation, schema shape or response
  changes), with the `x-invariants` Q9 adds and, after review round 1, the 409 codes
  (`ingredient-name-taken`, `ingredient-in-use`) in the descriptions of createIngredient,
  renameIngredient and deleteIngredient, so a consumer learns them from the canon. No draft under `specs/090-…/contracts/` (as T-09,
  T-11): no operation's shape changes.

## R13. The canon's named components (found by gate 1)

- **Decision**: gate 1 compares component names, so the code produces the canon's: a type the
  canon names carries its name as the core schema's `ref` (`PositiveSharePercent` through
  `json_schema_input_schema`, `FormulaNumber` through `NamedPattern` in `app/common/types.py`);
  `LimitInput` builds the canon's `allOf: [LimitForm, {…}]` and `LimitImpactInput` the `$ref` to
  `LimitForm` in `__get_pydantic_json_schema__`; enumerations the canon names are `StrEnum`s
  (`Role`, `LimitKind`, `ProductType`, `LimitFormType`, `RawMaterialStatus`), inline ones
  `Literal`s. The two objects the canon nested inline – the items of `EffectiveLimit.conditions`
  and of `Ingredient.rawMaterials` – become components of their own in the canon
  (`EffectiveLimitCondition`, `IngredientRawMaterial`): same shape, not breaking (0.3.3).
- **Rationale**: Pydantic always emits a nested model as a component; replacing its schema by a
  static inline copy would duplicate the canon in code and leave dangling references
  (`RawMaterialStatus`). Naming the two objects keeps the canon and the code one-to-one.
- **Alternatives considered**: `WithJsonSchema` inline copies – rejected (duplication, dangling
  `$ref`); entries in `contract-allowlist.yaml` – rejected, the allowlist is for differences under
  review, not for a fixable mismatch.
- **Also**: SQLAlchemy 2.1 deprecates `Result.tuples()`; with `filterwarnings = error` the
  repositories iterate the result directly.

## R14. Gate 3 and the NUL character (a known core-side issue)

- **Finding**: gate 3 fails in about one run in four (3 of 13 local runs on `088f6ae`), always on
  the same case: Schemathesis generates `POST /v1/ingredients {"inciName": "\u0000"}` (it allows
  `\x00` by default), PostgreSQL cannot store a NUL character, and core's
  `app/core/problems.py` answers 422 `text_invalid` at the empty pointer. Core's gate 3
  (`tests/contract/conftest.py`, core #403) accepts a 422 for schema-valid data only with an
  `errorCode` of the operation's `x-invariants` vectors, so it refuses core's own answer. The same
  case can hit `sourceDesc` and `conditionDesc`. No other gate 3 failure was seen.
- **Decision** (product owner, 2026-12-09): the product changes neither its vectors nor its input
  (no NUL stripping, no new codes, no canon `pattern`). The contradiction is inside core – its NUL
  answer against its own gate 3 – and is fixed in core T-58
  ([AdamixD/ai-factory-core#441](https://github.com/AdamixD/ai-factory-core/issues/441),
  finding 19). US-10 merges after formula-maker syncs to the core release with T-58; until then a
  red gate 3 on this case is known and is not a defect of this story.
- **Alternatives considered**: a per-field invalid-character code in the vectors (changes T-09's
  `limit-form` vector); stripping NUL before storing (silently alters input); a canon `pattern`
  that excludes `\x00` (narrows the contract) – all rejected by the product owner.
