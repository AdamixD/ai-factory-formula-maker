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
