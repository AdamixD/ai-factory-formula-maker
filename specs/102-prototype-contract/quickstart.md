# Quickstart: validate T-08

From the repository root on `feat/102-prototype-contract`.

1. The vectors and the contract still agree (CI `Contract`):

   ```bash
   python3 scripts/ci/check_vectors.py
   ```

2. The prototype's checks (CI `Web`):

   ```bash
   cd web && npm run lint && npm run typecheck && npm test
   ```

   Expected: `src/domain/invariants.test.ts` passes every vector file (15), no file waits; core's
   `src/test/vectors.test.ts` passes.

3. The end-to-end flows (assertions and the axe scan; screenshots compare only in core's
   container):

   ```bash
   cd web && npm run e2e
   ```

4. The screenshot baselines: only the six states of spec FR-010 change – the formula and raw
   material headers while loading or failed (`states.spec.ts` "formula loading", "formula error";
   `raw-materials.spec.ts` "details error"), the taken-number refusals (`formula-new.spec.ts`
   "existing number"; `formula-drafts.spec.ts` "reserved number refused", "copy refused for a
   number in use"). The two region captures of `formula-drafts.spec.ts` are rendered locally in
   core's container (`npm run e2e:update -- <spec>:<line>`); the four page captures come from one CI
   `react.yml` run of the pushed branch (`npm run e2e:accept -- <run>`, then restore any other
   image it brings), committed once before the merge.

5. By hand: open the prototype (`cd web && npm run dev`), sign in as Tomasz Wróbel, open KN-07 from
   the list; the address shows the formula's id and the page shows what prototype v1 showed.
