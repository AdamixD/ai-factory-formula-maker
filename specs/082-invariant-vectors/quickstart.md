# Quickstart: validate T-09

From the repository root on `feat/82-invariant-vectors`.

1. The vectors and the contract agree (CI `Contract`):

   ```bash
   python3 scripts/ci/check_vectors.py
   ```

   Expected: ok, 11 vector files, every one named in `x-invariants` and every name with its file.

2. The canon stays valid and its version is 0.3.2:

   ```bash
   python3 scripts/ci/check_contract.py --base origin/develop
   ```

3. The backend's runner checks the format and reports the waiting vectors (CI `API test`):

   ```bash
   cd api && uv run pytest tests/test_invariants.py tests/test_vector_runner.py -q -rs
   ```

   Expected: passes; one skip naming the eleven files ("only planned operations (x-planned) reach
   their invariants").

4. The contract gates still pass with every operation planned (CI `API database`):

   ```bash
   cd api && uv run python -m scripts.gates all
   ```

5. The remaining checks of `AGENTS.md` ("Checks") pass: document IDs, sources, roadmap, data model,
   commits, spec artefacts, review record.

6. By eye: every invalid case of `tests/vectors/*.json` breaks one condition of
   `specs/082-invariant-vectors/data-model.md` and names its code; the 22 codes of the spec's
   FR-001 each appear at least once.
