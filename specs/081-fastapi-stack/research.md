# Research: The fastapi stack with the identity provider manifest and planned operations

## R1. How the stack is added

- **Decision**: run `uv run generator/factory_stack.py add fastapi --root <core> --product <product>`
  from a detached worktree of the local core clone at `v0.3.4` (commit `7fe029c`, the lock's tag),
  then commit its output unchanged in its own commit.
- **Rationale**: core runbook `product-sync.md` §6 and core `docs/tech.md` ("Adding a stack to a
  product"); a worktree leaves the shared core checkout on its branch for other sessions. A dry
  run on a throwaway worktree of `develop` gave `[ok] product sync v0.3.4 (62 change(s), 0
  conflict(s))` and `[ok] stack fastapi added`.
- **Alternatives considered**: `git -C <core> checkout v0.3.4` in the shared clone – rejected,
  it moves a checkout other sessions use; copying files by hand – rejected (constitution VII).

## R2. The user account and the stack's audit trail

- **Decision**: a model change of the kind "our model" (`af-derive-model` Change, core
  ADR-0039): in `docs/data-model.md` the column `directory_id` becomes `subject_id` (domain
  Identifier, AK1, personal), and `user_name` and `last_sign_in_ts` become nullable. The table
  definition names the "System" user. Then `scripts/data_model_ddl.py`, `data_model_package.py`
  and `data_model_diagram.py` regenerate, and their `--check` passes.
- **Rationale**: the stack's `scripts/baseline_migration.py` refuses a user table without
  `subject_id` under a unique key, or with a `NOT NULL` column without a default besides its key,
  `subject_id` and the audit columns (core US-32, ADR-0068): `app.core.audit` creates a caller's
  row from the subject alone and seeds "System" as key 1 with subject `system`. The product owner
  accepted it (Clarifications). `directory_id` is not in the contract (checked: no `directoryId`
  in `contracts/openapi.yaml`), so the API does not change. ADR-0002 keeps "a user account
  (directory identifier, latest name, first and last sign-in)": the subject is that identifier,
  so no ADR changes.
- **Constraints kept**: `ck_user_account_user_name` (length 1..200) and
  `ck_user_account_last_sign_in_ts` (`>= audit_create_ts`) hold for empty values (a check on
  NULL passes).
- **Breaking signal**: CI `Commit messages` reports P1 (a dropped column, `directory_id`); the
  pull request carries `Not breaking: no database holds formula-maker's data yet and the API does
  not change` (no data in production, ADR-0074).
- **Alternatives considered**: a default for the name (for example `'unknown'`) – rejected, it
  would show a false name in records; a second table for the sign-in data – rejected, more model
  for no rule.

## R3. The identity provider manifest

- **Decision**: `contracts/idp.yaml` with `application` `formula-maker`, `audience`
  `api://formula-maker`, the nine roles of ADR-0002, each `members: [users]` and a description
  naming what it opens and its directory groups, no `scopes`, `redirect-uris: []`, no `client`.
- **Rationale**: schema `.factory/schemas/idp.schema.json` (roles' `members` is only `users` or
  `applications`, so the groups go into the description, as report-service writes its consumers);
  product owner P2 A (people only; the client with US-14); redirect URIs come with the backend
  for frontend of core v0.4.0 (T-12). The managed `tests/test_idp_manifest.py` requires every role
  the app declares; while no operation is built the app declares none, so the manifest test passes
  on the schema alone and stays right when US-10 starts.
- **Delegated scopes**: none: the API is called with tokens of the users themselves until T-12;
  `access_as_user` comes with the backend for frontend if it needs it.

## R4. Local personas

- **Decision**: `api/idp/local.json` keeps the stack's issuers (`local-entra`, `local-ping`) and
  has, in each, the five personas of the business roles – `technologist`, `senior-technologist`,
  `head-of-rd`, `regulatory`, `marketing` – with the roles of ADR-0002's table, plus the two
  personas the managed smoke test uses: `viewer` (`Example.Reader` only) and `service` (machine
  persona). The template's `reviewer` goes.
- **Rationale**: product owner P3 A; the managed `tests/test_oidc_smoke.py` asks the local issuer
  for tokens of `viewer` (must hold `Example.Reader` and not `Example.Author`) and `technologist`
  (any roles), so those names stay; `technologist` takes formula-maker's roles, `viewer` stays a
  persona without any formula-maker role. report-service keeps the same stack personas beside its
  own.
- **Roles per persona** (ADR-0002):

  | Persona | Roles |
  |---|---|
  | technologist | Formula.Viewer, Formula.Reader, Formula.Author, RawMaterial.Reader, Ingredient.Reader |
  | senior-technologist | Formula.Viewer, Formula.Reader, Formula.Author, Formula.Reviewer, RawMaterial.Reader, RawMaterial.Editor, Ingredient.Reader |
  | head-of-rd | Formula.Viewer, Formula.Reader, Formula.Reviewer, Deviation.Decider, RawMaterial.Reader, Ingredient.Reader |
  | regulatory | Formula.Viewer, Formula.Reader, RawMaterial.Reader, Ingredient.Reader, Ingredient.Editor |
  | marketing | Formula.Viewer |

## R5. The planned operations

- **Decision**: `x-planned` on each operation (never on a path item), the value from the E4 notes:

  | Item | Operations |
  |---|---|
  | US-10 | getCurrentUser, listIngredients, createIngredient, getIngredient, renameIngredient, deleteIngredient, listLimitChanges, saveLimit, deleteLimit, verifyLimit, previewLimitImpact (11) |
  | US-11 | listRawMaterials, createRawMaterial, getRawMaterial, updateRawMaterial, deleteRawMaterial, setRawMaterialStatus (6) |
  | US-12 | listFormulas, createFormula, getFormula, startVariant, updateFormulaVersion, getComposition, addPhase, updatePhase, deletePhase, addFormulaLine, updateFormulaLine, deleteFormulaLine, moveFormulaLine (13) |
  | US-13 | submitFormulaVersion, withdrawFormulaVersion, returnFormulaVersion, approveFormulaVersion, requestDeviation, decideDeviation, takeOverFormulaVersion, discardFormulaVersion, copyFormulaVersion (9) |
  | US-14 | getFormulaSheet, getInciList (2) |

- **Rationale**: contract rules "Planned" and gates.py (a value `US-<nn>` or `T-<nn>`, on the
  operation); the version moves to 0.3.1 (contract rules "Version": `y` for a change that is not
  breaking) with a row in `info.description`.
- **Alternatives considered**: no marker and a gate failure until US-10 – rejected, CI `API
  database` must pass on this branch (#81 Acceptance).

## R7. When the baseline migration lands

- **Decision**: not in T-11. US-10 runs `scripts.baseline_migration` and writes a typed model for
  every table of `schema.sql` in the same pull request.
- **Rationale**: core's `af-fastapi`, "From the contract to the backend (P3 → P4)": the first P4
  story that touches the database writes the baseline migration and a model for every table,
  because `scripts.db_checks` compares the models with the migrated schema (`alembic check`). A
  baseline alone fails CI `API database` with "the models differ from the migrations" (seen on
  this branch: every table reported as to be removed). Without a migration and a model table the
  schema comparison passes with a notice until P5. T-11 keeps what makes the baseline possible:
  the model change (R2), `USER_TABLE`, and a dry run (the script writes the schema with the seed;
  on a scratch database the seed gives one row, key 1, subject `system`, name and last sign-in
  empty).
- **Alternatives considered**: the baseline and models of all 16 tables in T-11 – rejected: the
  models belong to the domain slices the stories design (`app/<domain>/models.py`), and the issue
  is the stack's adoption; a baseline without models – rejected, CI red.

## R6. Local ports

- **Decision**: the defaults of `.env.example` (database 5432, issuer 8080); a developer with
  another stack's containers running sets `DB_PORT`/`IDP_PORT` in their git-ignored `api/.env`.
- **Rationale**: the stack's convention; nothing product-specific is needed.
