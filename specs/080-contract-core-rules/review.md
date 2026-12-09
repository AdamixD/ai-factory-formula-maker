# Review record: 080-contract-core-rules

## Round 1 – 2026-12-09 – `09f06d9`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | contracts/openapi.yaml:1026 | ADR-0001 | The canon drops `companySignOn` and the business roles in the token while ADR-0001, which requires them, is still accepted and ADR-0002, which supersedes it "once accepted", is still proposed; the canon and docs/tech.md:15 cite ADR-0002 as if it were in force. | open |
| R1-2 | P1 | spec, contract | contracts/openapi.yaml:1148 | FR-010 | `Role` already holds the nine application roles and the changes table presents it as settled, while FR-010, the Clarification, research R7, data-model.md and T009 still record the product owner's answer as pending; the breaking change is ahead of its spec item. | open |
| R1-3 | P1 | spec | specs/080-contract-core-rules/tasks.md:50 | AC US1/1 | No test and no recorded check covers the acceptance scenarios: the structure script of quickstart.md step 3 is not committed, T013 is unticked and no result is recorded. | open |
| R1-4 | P3 | spec | specs/080-contract-core-rules/research.md | plan.md | Research R8 says the descriptions of `approveFormulaVersion` and `Forbidden` name `Formula.Reviewer`; neither does. | open |
| R1-5 | P3 | spec | specs/080-contract-core-rules/spec.md:141 | III | The Sources table places BR-09 and BR-19 in docs/requirements/requirements.md; they are defined in docs/domain-model.md. | open |

Verdict: blocked
