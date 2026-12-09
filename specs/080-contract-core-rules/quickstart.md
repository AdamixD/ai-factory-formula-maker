# Quickstart: validate contract 0.3.0

From the repository root, on `feat/80-contract-core-rules`.

1. The canon is valid OpenAPI 3.1:

   ```bash
   uvx --from 'openapi-spec-validator==0.9.0' openapi-spec-validator contracts/openapi.yaml
   ```

   Expected: `OK`.

2. CI `Contract` passes locally:

   ```bash
   python3 scripts/ci/check_contract.py --base origin/develop
   ```

3. The structure holds: [check_structure.py](check_structure.py) loads the canon with PyYAML:

   ```bash
   git show origin/develop:contracts/openapi.yaml > /tmp/openapi-0.2.0.yaml
   uv run --no-project --with pyyaml python specs/080-contract-core-rules/check_structure.py contracts/openapi.yaml --since /tmp/openapi-0.2.0.yaml
   ```

   Expected: `OK: 41 operations, changes table complete`. It asserts:
   - `info.version == "0.3.0"`, no `servers`, no root `security`;
   - `components.securitySchemes` has the one key `oauth2`, type `oauth2`, a `clientCredentials`
     flow, and nine scopes equal to the roles of [data-model.md](data-model.md);
   - every operation's `security` is `[{oauth2: [<one role>]}]`, the role of the table in
     [data-model.md](data-model.md);
   - every path starts with `/v1/`;
   - every 4xx/5xx response resolves to `application/problem+json` with `#/components/schemas/Problem`;
   - no operation lists `"400"`; every operation lists `"401"` and `"403"`; every operation with a
     body or a parameter lists `"422"`;
   - `Problem` and `ProblemError` equal core's (contract rules, Errors);
   - the string `companySignOn` occurs nowhere in the canon outside the changes table of
     `info.description`;
   - with `--since` (US3/1, SC-004): every change from the earlier canon is named in the
     "Changes from 0.2.0" table: `servers`, the `/v1` prefix (and no other path change), each
     added or removed security scheme, the root `security`, the per-operation `security`, every
     removed or added status (an operation that gains a status other than 422 by name in the
     Where column), and every schema whose definition differs apart from descriptions (by name in
     the Where column).

4. The other checks of the pull request:

   ```bash
   python3 scripts/ci/check_doc_ids.py
   python3 scripts/ci/check_roadmap.py
   python3 scripts/ci/check_spec_artifacts.py --base origin/develop --head-branch "$(git branch --show-current)"
   python3 scripts/data_model_ddl.py --check
   ```

## Results (2026-12-09)

| Step | Canon | Result |
|---|---|---|
| 1 | 0.3.0 | `contracts/openapi.yaml: OK` |
| 2 | 0.3.0 | `[ok] Contract` |
| 3 | 0.3.0 `--since` 0.2.0 | `OK: 41 operations, changes table complete` |
| 3 | 0.2.0 (`origin/develop`) | 150 failures, every structure rule above (the check catches what it is meant to) |
| 3 | 0.3.0 without the `403`, `Role` and description rows, `--since` 0.2.0 | 8 failures naming the missing changes (getCurrentUser, listFormulas, getFormula; FormulaSheet, FormulaSummary, FormulaVersion, Role; the 403 status) |
| 3 | 0.3.0 without the `Problem.errors[]` row, `--since` 0.2.0 | 1 failure: ProblemError not named |
| 4 | 0.3.0 | `[ok]` Document IDs, Roadmap; Data model `schema.sql is current`; Spec artefacts full path |
