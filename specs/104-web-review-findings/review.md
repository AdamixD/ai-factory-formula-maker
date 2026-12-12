# Review record: 104-web-review-findings

## Round 1 – 2026-12-12 – `8c88db6`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | specs/104-web-review-findings/quickstart.md:6 | AC US1/3 | No test checks the value the limit form pre-fills from `decimalOfShare` (`LimitForm.tsx:61`); the unit and end-to-end tests clear or overwrite the field before asserting, and quickstart step 2 claims a check no test makes. | fixed in `a80fed9` |
| R1-2 | P1 | spec | specs/104-web-review-findings/tasks.md:35 | AC US1/2 | The ordered requirement lists have no test and no recorded check: quickstart step 4 is the intended check, but T004 is unchecked and no result is recorded. | fixed in `a80fed9` |
| R1-3 | P3 | standards | web/src/features/ingredients/LimitForm.tsx:15 | – | The rewritten `decimalOfShare` import stays a separate statement next to the existing import from `@/lib/limit-terms` (line 17); one module, two imports. | fixed in `a80fed9` |
| R1-4 | P3 | spec | specs/104-web-review-findings/plan.md:22 | – | Technical Context says "seven files in `web/`", while the plan's tree and the diff have nine. | fixed in `a80fed9` |

Verdict: blocked

## Round 2 – 2026-12-12 – `a80fed9`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

No findings.

Verdict: pass
