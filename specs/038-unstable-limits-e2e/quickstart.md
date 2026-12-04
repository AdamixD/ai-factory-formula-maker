# Quickstart: verify the fix of #38

Prerequisites: `web/node_modules` installed; Docker for the container runs.

1. **Red, then green with a slow save** (local, scratch, not committed): copy the case
   "US3: the flag disappears when regulatory raises the limit back" into
   `web/e2e/zz-scratch-38.spec.ts` with a `beforeEach` init script that delays `fetch` for
   `PUT …/limits/…` by N ms; run
   `npx playwright test e2e/zz-scratch-38.spec.ts --project=dark --repeat-each=3` for N = 80, 180
   and 1,500. Expected: the old wait fails 3 of 3, the new wait passes 3 of 3. Delete the file.
2. **Repeated runs in the CI container**: in `web/`, run the case 30 times per project in the
   pinned image of `scripts/baselines.mjs`
   (`npx playwright test e2e/formula-limits.spec.ts -g "raises the limit back" --repeat-each=30`).
   Expected: 60 passed, 0 flaky.
3. **The file's other cases and the checks**: `npm run lint`, `npm run typecheck`,
   `npx playwright test e2e/formula-limits.spec.ts`. Expected: green.
4. **CI**: `react.yml` on the pull request: job `Web` green, no flaky test.
