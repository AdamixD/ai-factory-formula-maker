# Review record: 109-approval-lifecycle-backend

## Round 1 – 2026-12-11 – `21d79b4`

Axes: spec, standards, contract, data, ui

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | api/app/approvals/rules.py:76 | Clarification T7; VIII | T7 (PO proxy) says an id that is no warning answers 422; the code, FR-005, US2/6 and the contract answer 409 `acknowledgement-unknown`, and the spec records no confirmation of the change by the PO proxy (research R5 says only that the coordinator is told). | fixed in `04a97bc` |
| R1-2 | P1 | data | docs/domain-model.md:184 | BR-07; core ADR-0038 | BR-07 now lapses an accepted deviation on a product type change too, but the deviation lifecycle diagram names only the rise of the total, and `lapsed --> requested` contradicts "for good" (a new request is a new deviation row). | fixed in `04a97bc` |
| R1-3 | P1 | data | docs/data-model.md:272 | BR-07; core ADR-0038 | The rule text of `deviation_status_code` still names only the rise of the total, not the product type change BR-07 and `FormulaService.update_version` add; schema.sql's comment with it. | fixed in `04a97bc` |
| R1-4 | P1 | spec | docs/tech.md:15 | II | The Contract row stops at 0.3.5; 0.4.0 (US-13's nine operations, `x-preconditions` on the built ones, `approval-text`, `acknowledgement-unknown`) is not described. | fixed in `04a97bc` |
| R1-5 | P1 | spec | docs/tech.md:44 | II | docs/tech.md:44 and docs/structure.md:96 still say the contract does not name the 409 codes of the operations planned for US-13, which 0.4.0 does. | fixed in `04a97bc` |
| R1-6 | P1 | spec | api/tests/test_drafts_api.py | AC US5/4 | No test copies a source with an inactive raw material and checks that the copy keeps the line. | fixed in `04a97bc` |
| R1-7 | P1 | standards | api/app/approvals/service.py:283 | FR-011; BR-09, BR-26 | No test takes a draft over by someone already among its editors (A → B → A), the only path that reaches the `is_editor` guard against a duplicate editor row. | fixed in `04a97bc` |
| R1-8 | P2 | data | docs/GLOSSARY.md:22 | core ADR-0038 | "expired deviation request" says a lapsed deviation lapsed when the total rose; the product type change is missing. | fixed in `04a97bc` |
| R1-9 | P2 | contract | contracts/openapi.yaml:47 | core NFR-09; Clarification T2 | "Changes from 0.3.5" says the prototype's mock already answers these codes; it does not answer `acknowledgement-unknown` (it approves). | fixed in `04a97bc` |
| R1-10 | P2 | spec | api/tests/test_approvals_api.py | AC US1/2, US2/8, US3/6, US4/3, US5/1 | Untested parts: a phase change of a submitted version (409), a return without the comment field (422), a decision on a version that is not open (409 `version-not-open`), the deletion of a discarded variant's deviations, a copy with another product type than the source's. | fixed in `04a97bc` |
| R1-11 | P2 | standards | api/app/approvals/rules.py:20 | – | `LAPSED` is unused; `"lapsed"`, `"rejected"` and `"expired"` are literals beside `REQUESTED` and `ACCEPTED`: a deviation status enum would hold them. | fixed in `04a97bc` |
| R1-12 | P2 | standards | api/app/approvals/schemas.py:53 | – | A repeated acknowledged ingredient is refused with a plain `ValueError`, without a stable code, and no test sends one. | fixed in `04a97bc` |
| R1-13 | P3 | standards | api/app/approvals/service.py:47 | – | `OPEN` is defined a third time and `DISCARDED_FORMULA` repeats `formulas.service.DISCARDED`. | fixed in `04a97bc` |
| R1-14 | P3 | standards | api/app/approvals/service.py:209 | – | `request_deviation` refuses a missing check itself, so `rules.request_refusal`'s own `None` branch never runs from the service. | fixed in `04a97bc` |
| R1-15 | P3 | standards | api/app/approvals/service.py:124 | research R6 | `approve` and `discard` repeat the lock sequence of research R6; one helper would hold it. | fixed in `04a97bc` |
| R1-16 | P3 | standards | api/app/approvals/service.py:140 | – | The comprehension reuses the name `uid` (the version's id) for an ingredient id. | fixed in `04a97bc` |
| R1-17 | P3 | spec | specs/109-approval-lifecycle-backend/plan.md | plan.md | The plan's source tree omits `compliance/repository.py`, `formulas/rules.py`, `versions.py`, `repository.py` and names `formulas/schemas.py`, which is unchanged. | fixed in `04a97bc` |

Verdict: blocked

## Round 2 – 2026-12-11 – `04a97bc`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P3 | standards | api/app/approvals/rules.py:30 | – | The aliases `REQUESTED` and `ACCEPTED` stay beside the new `DeviationStatus`, so callers mix two spellings of one value set (service.py:387-388 compares with `rules.REQUESTED` and assigns `rules.DeviationStatus.EXPIRED`). | fixed in `c3417b9` |
| R2-2 | P3 | standards | api/app/approvals/service.py:301 | – | The bare `DISCARDED` from formulas.service is the formula's status, next to `VersionStatus.DISCARDED` a line above; a qualified or specific name would tell them apart. | fixed in `c3417b9` |

Verdict: pass with remarks

## Round 3 – 2026-12-11 – `1435f42`

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

No findings.

Verdict: pass
