# Quickstart: checking the prototype's deferred review findings

Prerequisites: `web/node_modules` installed (`npm ci` in `web/`); Playwright's Chromium installed.

In `web/`:

1. `npm run lint && npm run typecheck` – pass; `src/lib/approval-terms.ts` exports neither `decimalOfShare` nor `decimalOfThousandths`, and `src/features/ingredients/LimitForm.tsx` imports `decimalOfShare` from `src/lib/limit-terms.ts` (FR-003).
2. `npm test -- --maxWorkers=2` – every unit test passes (the limit form fills "0,800" as before).
3. `npx playwright test --workers=2` – every end-to-end test passes against the unchanged baselines (FR-001, FR-004; SC-001).
4. `git grep -n "FR-31, FR-27\|FR-37, FR-27" web/src` – no match (FR-002).
