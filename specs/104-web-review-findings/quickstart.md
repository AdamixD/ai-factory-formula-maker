# Quickstart: checking the prototype's deferred review findings

Prerequisites: `web/node_modules` installed (`npm ci` in `web/`); Playwright's Chromium installed.

In `web/`:

1. `npm run lint && npm run typecheck` – pass; `src/lib/approval-terms.ts` exports neither `decimalOfShare` nor `decimalOfThousandths`, and `src/features/ingredients/LimitForm.tsx` imports `decimalOfShare` from `src/lib/limit-terms.ts` (FR-003).
2. `npm test -- --maxWorkers=2` – every unit test passes; `LimitForm.test.tsx` ("keeps the limit when the lowering is cancelled") asserts that the form pre-fills Phenoxyethanol's internal leave-on limit as "0,800" (AC US1/3).
3. `npx playwright test --workers=2` – every end-to-end test passes against the unchanged baselines (FR-001, FR-004; SC-001).
4. `git grep -n "FR-31, FR-27\|FR-37, FR-27" web/src` – no match (FR-002).
