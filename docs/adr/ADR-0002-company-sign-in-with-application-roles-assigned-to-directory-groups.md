---
status: accepted
date: 2026-12-09
decision-date: 2026-12-09
deciders: maintainer (decisions relayed by the product owner's coordinator session)
supersedes: ADR-0001
superseded-by:
refines:
---
# ADR-0002 Users sign in with the company account, and each operation requires one application role that IT assigns to the directory groups

## Context and Problem Statement
ADR-0001 decided that users sign in with their company account through OpenID Connect
(`companySignOn` in contract 0.2.0), that the token carries the five business roles of FR-20
(technologist, senior technologist, head of R&D, regulatory, marketing viewer) as directory
groups, and that formula-maker keeps a `user_account` and no roles.

Core v0.3.4's `fastapi` stack, which formula-maker adopts in E4 (#79), requires one `oauth2`
scheme whose scopes are application roles named `<Object>.<Role>`, **exactly one role per
operation**, and no other scheme (GR-AUTH-004, core ADR-0045;
`.claude/skills/af-derive-model/references/contract-rules.md`, Security); its gate 1 checks each
operation's role against the canon. Many operations of formula-maker are open to several business
roles: technologists and senior technologists both edit drafts, senior technologists and the head
of R&D both review, and every role except marketing exports formula sheets (FR-20). User sign-in
in the browser comes with core v0.4.0 (core US-28, a backend for frontend), which formula-maker
takes in T-12. Which roles does an operation name, how do the five business roles reach them, and
what of ADR-0001 still holds?

## Decision Drivers
- Core's rule of one application role per operation and one `oauth2` scheme, checked by the contract gates.
- No user or role administration in formula-maker (ADR-0001).
- People keep the five business roles IT already grants; a role change stays one directory change.
- BR-09: whoever edited a version does not approve it, whatever roles they hold.
- The rights of each business role were accepted with prototype v1 (`web/src/domain/user.ts`, FR-20).

## Considered Options
1. Application roles are permissions (`<Object>.<Role>`, one per operation), one for each right of the accepted prototype; IT assigns each of the five directory groups the application roles of its business role.
2. Application roles are the five business roles (for example `FormulaMaker.Technologist`); an operation names every business role that may call it.

## Decision Outcome
Chosen option: "1", because it is the only one that meets core's rule of one role per operation
without a change to core, while users keep the five business roles they are granted today
(E4 epic grilling P3, #79; T-10 feature grilling Q1–Q4, #80; maintainer 2026-12-09).

**Kept from ADR-0001.** Users are people of the company directory and sign in with their company
account; IT grants the five business roles as directory groups at the head of R&D's request; a
user with several groups has every right of each; formula-maker stores a `user_account` (directory
identifier, latest name, first and last sign-in), references people only through it, stores no
roles and has no user administration operations.

**Changed.** The contract has one `oauth2` scheme (client credentials flow; its token URL is a
placeholder until the identity provider is chosen at P5) instead of `companySignOn`. Its scopes
are nine application roles, and every operation names exactly one:

| Application role | Operations | Directory groups |
|---|---|---|
| `Formula.Viewer` | the signed-in user, the formula list, a formula, the INCI list | all five |
| `Formula.Reader` | drafts, compositions, work history, the formula sheet export | all but marketing viewer |
| `Formula.Author` | create, variants, phases, lines, product type, submit, withdraw, deviation request, take-over, discard, copy | technologist, senior technologist |
| `Formula.Reviewer` | approve, return | senior technologist, head of R&D |
| `Deviation.Decider` | decide a deviation | head of R&D |
| `RawMaterial.Reader` | the raw material catalogue | all but marketing viewer |
| `RawMaterial.Editor` | create, change, delete, activate and deactivate raw materials | senior technologist |
| `Ingredient.Reader` | the ingredient dictionary, limits and their history | all but marketing viewer |
| `Ingredient.Editor` | ingredients, limits, their verification and the impact preview | regulatory |

A user's token carries the application roles of every group they belong to; `contracts/idp.yaml`
records the groups as the members of each role (T-11). A caller with `Formula.Viewer` but without
`Formula.Reader` gets the marketing view of the shared reads (BR-19). Rules about who acted stay
in the backend's logic, not in the roles: only the author edits, withdraws and discards a draft;
nobody who edited a version approves it or decides its deviations (BR-09).

Until T-12 brings user sign-in in the browser (core v0.4.0), the backend is called with tokens of
the stack's local identity provider and its personas; the web client stays on mocks (#79 P7).

### Consequences
- Good: meets core's contract rule and gate 1 with the stack as it is.
- Good: an operation's right is one name in the canon; a business role's rights are one row of the mapping.
- Good: people and IT keep the five business roles and their groups.
- Bad: IT maintains the mapping of five groups to nine application roles in the identity provider.
- Bad: no user signs in through the browser before T-12 and core v0.4.0.
- Bad: a new operation that needs a new combination of rights may need a new application role and a mapping change.

### Confirmation
CI `Contract` and the `fastapi` gate 1 check that every operation names one `oauth2` scope of the
canon and that no other scheme exists (T-10, T-11); the stack's `tests/test_idp_manifest.py`
checks `contracts/idp.yaml` against the API's roles (T-11); the contract axis of T-10's review
checks the table above against FR-20; `docs/data-model.md` keeps `user_account` and no role table.

## Pros and Cons of the Options

### 1. Application roles as permissions, assigned to the directory groups
- Good: one role per operation, as core requires.
- Good: the five business roles stay the only thing people are granted.
- Bad: a mapping table to keep in the identity provider and in `contracts/idp.yaml`.

### 2. The five business roles as application roles
- Good: the token's roles are the words users know; no mapping.
- Bad: an operation open to several business roles needs several roles, which core's rule and gate 1 refuse; it would wait for a change in core.

## More Information
- Accepted 2026-12-09 by the maintainer (the human user) in the product session of T-10 (#80): "Przyjmuję ADR-0002".
- Supersedes ADR-0001 once accepted; what ADR-0001 decided and still holds is restated above.
- Related: FR-20, BR-09, BR-19, NFR-02; core ADR-0045, GR-AUTH-004; E4 (#79), T-10 (#80), T-11 (#81), T-12.
