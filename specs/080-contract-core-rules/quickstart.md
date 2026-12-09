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

3. The structure holds (a throw-away script in the scratchpad, not committed), which loads the canon
   with PyYAML and asserts:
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
   - the string `companySignOn` occurs nowhere in the canon.

4. The other checks of the pull request:

   ```bash
   python3 scripts/ci/check_doc_ids.py
   python3 scripts/ci/check_roadmap.py
   python3 scripts/ci/check_spec_artifacts.py --base origin/develop --head-branch "$(git branch --show-current)"
   python3 scripts/data_model_ddl.py --check
   ```
