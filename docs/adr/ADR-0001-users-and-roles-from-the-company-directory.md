---
status: superseded
date: 2026-12-05
decision-date: 2026-12-05
deciders: product owner (Marta Zielińska, maintainer decisions delegated to the PO-proxy session by the user on 2026-12-04)
supersedes:
superseded-by: ADR-0002
---
# ADR-0001 Users sign in with the company account and get their roles from the company user directory

## Context and Problem Statement
FR-20 gives each of five roles its rights, and BR-09 keeps an editor of a version from approving
it. Prototype v1 signs in a sample person with one role (`web/src/domain/user.ts`,
`web/src/mocks/handlers/session.ts`, "a stand-in for the company's single sign-on"); the domain
model left the user's system of record "to be decided at P3". Records name people for years:
the approver on a formula sheet (FR-38), the author, the history of a version (NFR-02). At P3 the
data model and the contract need the answer (T-06 #50): where do users and their roles come
from, and what does formula-maker keep about them?

## Decision Drivers
- No user administration to build or run in formula-maker (no screen in prototype v1).
- IT already manages company accounts and access groups.
- Records must name who acted after the person leaves the company (product owner, 2026-12-05).
- A person may hold several roles (glossary user).

## Considered Options
1. Company account through single sign-on; roles from the company user directory; formula-maker keeps a user account (the directory's identifier and the latest name).
2. Company account through single sign-on; formula-maker manages the roles itself.
3. Accounts and roles kept in formula-maker.

## Decision Outcome
Chosen option: "1", because IT already grants access in the directory and the product owner
wants no administration in formula-maker, while the kept name lets records outlive accounts.

Users sign in with their company account through OpenID Connect (`companySignOn` in
`contracts/openapi.yaml`); the token carries the directory's identifier, the name and the roles
(groups) technologist, senior technologist, head of R&D, regulatory and marketing viewer. IT
grants the roles at the head of R&D's request. A user with several roles has every right of each;
BR-09 holds whatever roles they hold. formula-maker stores a `user_account` (directory identifier,
latest name, first and last sign-in) and references people only through it; it stores no roles
and has no user administration operations.

### Consequences
- Good: no administration screen, no password handling, one place to revoke access.
- Good: names stay in history and on formula sheets after a person leaves.
- Bad: a role change waits for IT; P4 must map the directory's groups to the five roles.
- Bad: the name shown is the latest the directory gave, also on older records.

### Confirmation
`docs/data-model.md` has `user_account` and no role table; `contracts/openapi.yaml` has the
`companySignOn` scheme, `GET /me` with `roles[]` and no sign-in or user operations; reviewed in
the pull request of T-06 (data and contract axes). The P4 backend confirms the provider.

## Pros and Cons of the Options

### 1. Single sign-on, roles from the directory, a kept user account
- Good: no administration in the product; access follows the company's joiner and leaver process.
- Good: foreign keys to one user account keep one name per person.
- Bad: depends on IT for every role change and on the directory's group names.

### 2. Single sign-on, roles managed in formula-maker
- Good: the head of R&D changes roles at once.
- Bad: an administration screen and a role owner in the product; two places decide access.

### 3. Accounts and roles in formula-maker
- Good: independent of the company directory.
- Bad: passwords, resets and leavers handled by the product; against the company's sign-on.

## More Information
- Accepted 2026-12-05 by the maintainer (the human user), answering the question on this ADR's status in the PO-proxy session `local_9ddb17ad-7599-4430-8568-dcffd916ec1a`, which relayed it: "Przyjmij" (issue #54).
- Related: FR-20, FR-38, NFR-02, BR-09; T-06 #50 (spec `specs/050-data-model-contract/`
  Clarification 1); glossary user and user account.
