# Review record: 081-fastapi-stack

## Round 1 – 2026-12-09 – `2bb7042`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | spec | specs/081-fastapi-stack/spec.md:48 | AC US1/2 | Acceptance scenario US1/2 says the migrations give the data model's generated schema, but no migration is committed (the baseline moves to US-10, FR-003, research R7); quickstart.md:22 and plan.md:41 repeat the stale claim. | fixed in `c7828f2` |
| R1-2 | P1 | spec, standards | docs/roadmap.md:14 | II | Row T-11 still says "with the baseline migration", and row US-10 does not say it writes the baseline migration and the models it inherits. | fixed in `c7828f2` |
| R1-3 | P1 | data, contract | docs/data-model.md:71 | core ADR-0039; FR-03; FR-38 | `user_account.user_name` is now nullable (the System user, an account created at a user's first action), while the canon's `UserRef.userName` and `CurrentUser.userName` (contracts/openapi.yaml:1203) are required and non-empty; neither the model nor the contract says how such an account appears in a response, and specs/081-fastapi-stack/data-model.md wrongly says no property maps to the changed columns. | fixed in `c7828f2` |
| R1-4 | P1 | data | docs/data-model.md:62 | core ADR-0038 | The definition of table `user_account` and the `user account` row of docs/GLOSSARY.md:62 are no longer the same text. | fixed in `c7828f2` |
| R1-5 | P1 | standards | api/tests/test_scripts.py | FR-003; AC US2/1; AC US2/2 | No automated test proves that the stack's baseline script accepts the product's `schema.sql` and `model.json` and seeds exactly one "System" row; the only evidence is a manual dry run whose file was deleted. | fixed in `c7828f2` |
| R1-6 | P1 | spec | contracts/idp.yaml:139 | ADR-0002 | ADR-0002 says `contracts/idp.yaml` records the groups as the members of each role; the manifest has `members: [users]` and the groups only in the description, and neither the spec nor the plan says why ADR-0002 is still met. | fixed in `c7828f2` |
| R1-7 | P2 | data | docs/domain-model.md:67 | II | The domain model's concept `user` does not mention the System account or the name that may be empty, which `user_account` now holds. | fixed in `c7828f2` |
| R1-8 | P2 | contract | contracts/openapi.yaml:158 | – | The FR of some operations' `x-fr` are not in the FR column of the story `x-planned` names: `listFormulas` (FR-31, FR-37) and `getFormula` (FR-13, FR-31, FR-35, FR-37) under US-12, `approveFormulaVersion` (FR-29) under US-13. | fixed in `c7828f2` |
| R1-9 | P2 | standards, spec | api/idp/local.json | FR-005; AC US3/3; SC-003 | Nothing checks that the five personas hold exactly the roles of their ADR-0002 group in both issuers, or that their roles are declared in `contracts/idp.yaml`; the recorded check covers only `regulatory`. | fixed in `c7828f2` |
| R1-10 | P2 | spec, standards | docs/tech.md:88 | II | The "Audit columns" row names the user table `app_user`; formula-maker's is `user_account`. | fixed in `c7828f2` |
| R1-11 | P3 | standards | docs/runbooks/local-development.md:42 | – | The runbook's example persona `viewer` holds no formula-maker role, so its token gets 403 on every built operation. | fixed in `c7828f2` |
| R1-12 | P3 | spec | specs/081-fastapi-stack/plan.md:41 | plan | "Scale/Scope: … 1 migration" contradicts the plan's Data bullet and research R7. | fixed in `c7828f2` |

Verdict: blocked

## Round 2 – 2026-12-09 – `c7828f2`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P2 | spec | specs/081-fastapi-stack/spec.md:31 | ADR-0002; VIII | The spec reads ADR-0002's "`contracts/idp.yaml` records the groups as the members of each role" as met by the groups in each role's description, while the accepted ADR still says the groups are the members; the decision is reinterpreted in a spec instead of in an ADR (a refining ADR through `af-adr` would remove the conflict). | deferred: #87 |
| R2-2 | P3 | standards | api/tests/test_personas.py:79 | – | The docstring says the stack personas `viewer` and `service` hold no formula-maker role, but the test checks only that they exist. | deferred: #87 |
| R2-3 | P3 | standards | specs/081-fastapi-stack/tasks.md:47 | – | The phase "Review round 1 fixes" (T016–T018) stands before "Phase 6: Polish" (T014, T015), so the task IDs do not read in order. | deferred: #87 |

Verdict: pass with remarks
