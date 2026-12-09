# Quickstart: validate T-07

From the repository root, on `feat/60-data-model-convention`:

```bash
python3 scripts/data_model_ddl.py --check        # no "Format: legacy" warning; ok
python3 scripts/data_model_package.py --check    # ok; 11 CSV files and model.json
python3 scripts/data_model_diagram.py --check    # ok; both SVGs current, geometry lint clean
uvx --from 'openapi-spec-validator==0.9.0' openapi-spec-validator contracts/openapi.yaml
python3 scripts/ci/check_contract.py --base origin/develop
python3 scripts/ci/check_vectors.py              # still "no vectors" (T-09)
python3 scripts/ci/check_doc_ids.py
python3 scripts/ci/check_roadmap.py
python3 scripts/ci/check_spec_artifacts.py --base origin/develop --head-branch feat/60-data-model-convention
python3 scripts/ci/check_commits.py --title "feat: #60 …" --range origin/develop..HEAD
```

Expected:
- `grep -c 'Format: legacy' docs/data-model.md` prints 0.
- `ls docs/generated/data-model/` lists 11 CSV files, `model.json` and
  `Formula Maker_logical.svg` and `Formula Maker_physical.svg`.
- `grep -E 'numeric\(6,3\)' docs/generated/schema.sql` lists the share, composition, limit and
  ingredient-total columns.
- `git diff --name-only origin/develop -- web/` prints nothing.
- Both SVGs opened in a browser: every name readable, related tables next to each other, every line
  traceable (GR-DATA-020).
- `check_breaking.py` (CI `Commit messages`) accepts the pull request with the line
  `Not breaking: no database and no API consumer exist yet (react-only product, backend E4 deferred)`.

## Results (2026-12-09, on the branch)

- `data_model_ddl.py --check`, `data_model_package.py --check`, `data_model_diagram.py --check`:
  ok, no ERROR. The WARNs, all from `data_model_diagram.py` (GR-DATA-019, geometry advice, not lint
  errors):
  - logical diagram: about 60 line crossings for 16 tables;
  - physical diagram: about 290 line crossings, and the line `user_account → version_event` is longer
    than half the perimeter. The physical diagram draws the generated audit relationships of every
    table to `user_account` (two per table for most kinds), so the user table has more than 60 lines.
    The automatic placement had 169 and 474 crossings; `docs/data-model-layout.json` pins the tables by
    subject area (Formulas at the left, Catalogue at the right, Approval in the bottom row).
- Both SVGs opened after rendering (GR-DATA-020). Logical: every name is readable inside its box,
  the related tables stand next to each other, and every line can be followed from parent to child.
  Physical: names are readable and the boxes are in the same places as on the logical diagram. The
  audit lines from `user_account` run in bundles along the edges, and each can be followed, but the
  diagram is dense; no other placement tried (3 variants) gave fewer than about 280 crossings.
- No ERROR or WARN from `data_model_ddl.py` or `data_model_package.py`; GR-DATA-014 did not warn.
- OpenAPI validator, `check_contract.py`, `check_vectors.py` (no vectors), `check_doc_ids.py`,
  `check_roadmap.py`, `check_spec_artifacts.py` (full path): ok. `check_breaking.py` fails without
  the `Not breaking:` line (dropped and renamed columns) and passes with it.
- `git diff --name-only origin/develop -- web/`: empty.
