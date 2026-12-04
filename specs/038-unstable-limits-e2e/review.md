# Review record: 038-unstable-limits-e2e

## Round 1 – 2026-12-04 – `83ae061`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | specs/038-unstable-limits-e2e/spec.md:32 | AC US1/1 | Scenario 1, SC-001, T001 and quickstart step 1 say the current test fails at 60 ms with the notice staying; research.md records 1 of 3 and later 3 of 3 passing at 60 ms, and the reliable failure only at 80 ms. | fixed in `d4b3337` |
| R1-2 | P3 | standards | web/e2e/formula-limits.spec.ts:121 | – | After the fix `closeToasts` already waits for the saved-limit notice to leave before the test moves on; the comment at line 121 is stale and the wait at line 122 repeats the helper inline. | fixed in `d4b3337` |
| R1-3 | P3 | standards | specs/038-unstable-limits-e2e/research.md:20 | VIII | English prose uses decimal commas ("5,8 s", "8,9 min", spec.md "1,5 s"). | fixed in `d4b3337` |

Verdict: blocked

## Round 2 – 2026-12-04 – `d4b3337`

Axes: spec, standards, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P3 | spec | specs/038-unstable-limits-e2e/tasks.md:33 | – | T002 says "nothing else in the case changes", but the delta also removes the later, now repeated wait for the notice before "BL-05 compliant again"; no task records it. | fixed in `f87a74e` |

Verdict: pass with remarks

## Round 3 – 2026-12-05 – `f87a74e`

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P3 | spec | specs/038-unstable-limits-e2e/tasks.md:47 | – | T008 is tagged `[US1]`, but it investigates `formula-editor.spec.ts` US4, which the spec leaves to #43; "Dependencies & Execution Order" does not place it. | open |

Verdict: pass with remarks
