---
status: proposed
date: 2026-12-09
decision-date:
deciders: maintainer (decisions relayed by the product owner's coordinator session)
supersedes:
superseded-by:
refines: ADR-0001
---
# ADR-0002 Operations require application roles that are permissions, which IT assigns to the five directory groups

## Context and Problem Statement
ADR-0001 lets users sign in with their company account and gives them five business roles from
the company user directory: technologist, senior technologist, head of R&D, regulatory and
marketing viewer (FR-20). Contract 0.2.0 expresses this as the OpenID Connect scheme
`companySignOn`, and the operations check the business roles.

Core v0.3.4's `fastapi` stack, which formula-maker adopts in E4 (#79), requires one `oauth2`
scheme whose scopes are application roles named `<Object>.<Role>`, and **exactly one role per
operation** (GR-AUTH-004, core ADR-0045; `.claude/skills/af-derive-model/references/contract-rules.md`,
Security). Its gate 1 checks each operation's role against the canon. Many operations of
formula-maker are open to several business roles: technologists and senior technologists both
edit drafts; senior technologists and the head of R&D both review; every role except marketing
exports formula sheets (FR-20). Which roles does an operation name, and how do the five business
roles reach them?

## Decision Drivers
- Core's rule of one application role per operation, checked by the contract gates.
- No user or role administration in formula-maker (ADR-0001).
- People keep the five business roles IT already grants; a role change is still one directory change.
- BR-09: whoever edited a version does not approve it, whatever roles they hold.

## Considered Options
1. Application roles are permissions (`<Object>.<Role>`, one per operation); IT assigns each of the five directory groups the set of application roles its business role has.
2. Application roles are the five business roles (for example `FormulaMaker.Technologist`); an operation names every business role that may call it.

## Decision Outcome
Chosen option: "1", because it is the only one that meets core's rule of one role per operation
without a change to core, while users keep the five business roles they are granted today
(E4 epic grilling P3, maintainer 2026-12-09, #79).

The canon's `oauth2` scheme declares the application roles as its scopes, and every operation
names exactly one of them. The draft set is `Formula.Reader`, `Formula.Author`,
`Formula.Reviewer`, `Deviation.Decider`, `RawMaterial.Reader`, `RawMaterial.Editor`,
`Ingredient.Reader`, `Ingredient.Editor`, `FormulaSheet.Exporter` and `InciList.Reader`; T-10's
feature grilling (#80) settles the final names, each operation's role and the mapping, which
`contracts/idp.yaml` records (T-11, #81) as the groups' members of each role. A user's token
carries the application roles of every group they belong to; formula-maker still stores no
roles (ADR-0001). BR-09 and other rules that depend on who acted stay in the backend's logic,
not in the roles.

ADR-0001 stays in force for the company account, the directory as the source of people and
their groups, and the kept `user_account`. This ADR replaces only how the roles reach the
token and the operations: the token's roles are application roles, not the business role names.

### Consequences
- Good: meets core's contract rule and gate 1 with the stack as it is.
- Good: an operation's right is one name in the canon; a business role's rights are one row of the mapping.
- Good: people and IT keep the five business roles and their groups.
- Bad: IT maintains the mapping of five groups to about ten application roles in the identity provider.
- Bad: a new operation that needs a new combination of rights may need a new application role and a mapping change.

### Confirmation
CI `Contract` and the `fastapi` gate 1 check that every operation names one `oauth2` scope of the
canon (T-10, T-11); the stack's `tests/test_idp_manifest.py` checks `contracts/idp.yaml` against
the API's roles (T-11); the contract axis of T-10's review checks the mapping against FR-20.

## Pros and Cons of the Options

### 1. Application roles as permissions, assigned to the directory groups
- Good: one role per operation, as core requires.
- Good: the five business roles stay the only thing people are granted.
- Bad: a mapping table to keep in the identity provider and in `contracts/idp.yaml`.

### 2. The five business roles as application roles
- Good: the token's roles are the words users know; no mapping.
- Bad: an operation open to several business roles needs several roles, which core's rule and gate 1 refuse; it would wait for a change in core.

## More Information
- Refines ADR-0001.
- Related: FR-20, BR-09, NFR-02; core ADR-0045, GR-AUTH-004; E4 (#79), T-10 (#80), T-11 (#81).
