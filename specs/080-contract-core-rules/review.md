# Review record: 080-contract-core-rules

## Round 1 – 2026-12-09 – `09f06d9`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | contracts/openapi.yaml:1026 | ADR-0001 | The canon drops `companySignOn` and the business roles in the token while ADR-0001, which requires them, is still accepted and ADR-0002, which supersedes it "once accepted", is still proposed; the canon and docs/tech.md:15 cite ADR-0002 as if it were in force. | fixed in `39524b2` |
| R1-2 | P1 | spec, contract | contracts/openapi.yaml:1148 | FR-010 | `Role` already holds the nine application roles and the changes table presents it as settled, while FR-010, the Clarification, research R7, data-model.md and T009 still record the product owner's answer as pending; the breaking change is ahead of its spec item. | fixed in `39524b2` |
| R1-3 | P1 | spec | specs/080-contract-core-rules/tasks.md:50 | AC US1/1 | No test and no recorded check covers the acceptance scenarios: the structure script of quickstart.md step 3 is not committed, T013 is unticked and no result is recorded. | fixed in `587fa29` |
| R1-4 | P3 | spec | specs/080-contract-core-rules/research.md | plan.md | Research R8 says the descriptions of `approveFormulaVersion` and `Forbidden` name `Formula.Reviewer`; neither does. | fixed in `587fa29` |
| R1-5 | P3 | spec | specs/080-contract-core-rules/spec.md:141 | III | The Sources table places BR-09 and BR-19 in docs/requirements/requirements.md; they are defined in docs/domain-model.md. | fixed in `39524b2` |

Verdict: blocked

## Round 2 – 2026-12-09 – `39524b2`

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P1 | spec | docs/adr/ADR-0001-users-and-roles-from-the-company-directory.md:2 | FR-012 | The delta marks ADR-0001 superseded and edits docs/product.md, while FR-012, plan.md (Summary, Constraints) and research R8 still say ADR-0001 and docs/product.md keep their text unchanged. | fixed in `3d143f9` |
| R2-2 | P1 | spec | specs/080-contract-core-rules/quickstart.md:48 | AC US3/1 | No test or recorded check proves that the changes table of `info.description` lists every change of a path, status, security declaration or schema since 0.2.0 (AC US3/1, SC-004). | fixed in `3d143f9` |
| R2-3 | P3 | spec | specs/080-contract-core-rules/plan.md:49 | plan.md | Constitution Check row VIII still says "ADR-0002 stays proposed"; it is accepted. | fixed in `3d143f9` |
| R2-4 | P3 | standards | specs/080-contract-core-rules/check_structure.py:32 | – | The `companySignOn` check skips the whole `info` object, looser than "outside the changes table" in quickstart.md and the message. | fixed in `3d143f9` |
| R2-5 | P3 | standards | specs/080-contract-core-rules/check_structure.py:10 | – | The script is hard to read: several imports on one line, statements joined with semicolons, a one-letter helper, `open()` without `with` or encoding, packed literals. | fixed in `3d143f9` |
| R2-6 | P3 | spec | docs/data-model.md:63 | II | `user_account` still cites only ADR-0001, now superseded; ADR-0002 restates the decision and is the one in force. | carried: R3-1 |

Verdict: blocked

## Round 3 – 2026-12-09 – `3d143f9`

Axes: spec, standards, contract

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P3 | spec | docs/data-model.md:63 | II | `user_account` still cites only ADR-0001, now superseded; FR-012 records that the citations stay because ADR-0002 restates the decision unchanged, but the file still points to a superseded ADR. | open |
| R3-2 | P3 | standards | specs/080-contract-core-rules/check_structure.py:242 | – | `check_changes_table` reads `old_ops[op_id]` without a guard, so an operation new since the earlier canon stops the script with a `KeyError`; the "operation security" message repeats per operation; `[p for p in old["paths"]]` is a redundant comprehension. | open |

Verdict: pass with remarks
