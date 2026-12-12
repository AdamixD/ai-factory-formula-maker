---
status: proposed
date: 2026-12-12
decision-date:
deciders: maintainer
supersedes:
superseded-by:
refines: ADR-0002
---
# ADR-0003 The identity provider manifest names each application role's directory groups in the role's description

## Context and Problem Statement
ADR-0002 decided that IT assigns each of the five directory groups the application roles of its
business role, and that `contracts/idp.yaml` "records the groups as the members of each role"
(T-11). Core's manifest schema (`.factory/schemas/idp.schema.json`) leaves no room for that: a
role's `members` takes only `users` and `applications`, and a role allows no further property
(`additionalProperties: false`). T-11 (#81) therefore wrote the groups into each role's
`description` and kept `members: [users]`. Its spec (`specs/081-fastapi-stack/spec.md`, review
R1-6) explained this as meeting ADR-0002. The review of #81 found that this reinterprets an
accepted decision in a spec instead of in an ADR (#87 R2-1).

Where does the identity provider manifest record which directory groups hold each application
role?

## Decision Drivers
- IT configures the identity provider from the manifest, so the groups must be readable there (ADR-0002).
- The manifest must stay valid against core's schema: CI checks it, and product sync owns the schema.
- No decision of ADR-0002 should change other than where the groups are written.

## Considered Options
1. Name the directory groups in each role's `description`; `members` stays `[users]`.
2. Add a `groups` property to a role, through a change to core's manifest schema.
3. Keep the groups only in ADR-0002's table, and leave the manifest silent about them.

## Decision Outcome
Chosen option: "1", because it keeps the manifest valid against core's schema today and still puts the groups where IT reads the roles.

Each role of `contracts/idp.yaml` ends its `description` with `Directory groups - <group>, …`. Those
are the groups ADR-0002's table assigns to the role. Its `members` is `[users]`: who holds a role
is stated by kind, and the groups say which users. This replaces only ADR-0002's words
"records the groups as the members of each role". Every other decision of ADR-0002 stands.

### Consequences
- Good: the manifest names every role's groups, valid against core's schema, with no change in core.
- Good: the local personas and their test (`api/idp/local.json`, `api/tests/test_personas.py`) keep the groups ADR-0002 names.
- Bad: the groups are prose in a description, so no schema or test checks their names. A typo is caught only by the review of the change (Confirmation).
- Bad: if core's schema gains a field for groups, the manifest moves to it in a later change.

### Confirmation
No automated check reads the groups in the descriptions. `api/tests/test_personas.py` checks that
each business persona holds the roles ADR-0002 maps to its group, and that every one of those roles
is declared in `contracts/idp.yaml`. It does not read the descriptions. A change to
`contracts/idp.yaml` is confirmed by its review: the spec axis of `af-code-review` checks a change
against the ADRs it cites, so the change cites ADR-0002 and ADR-0003, and the reviewer compares each
role's "Directory groups" with ADR-0002's table.

## Pros and Cons of the Options

### 1. Groups in the role's description
- Good: valid against core's schema now; no change in core; IT reads the groups beside the role.
- Bad: free text, not machine-checked.

### 2. A `groups` property through core's schema
- Good: machine-readable and checkable.
- Bad: needs a change request to ai-factory-core and a product sync. That leaves ADR-0002 unmet until then, for a field only this product needs today.

### 3. Groups only in ADR-0002
- Good: nothing to keep in step in the manifest.
- Bad: IT configuring the identity provider would have to read an ADR. It breaks ADR-0002's "`contracts/idp.yaml` records the groups as the members of each role" in more than its form.

## More Information
- Refines ADR-0002 (Decision Outcome: where the manifest records the directory groups).
- Related: FR-20, ADR-0002, T-11 (#81, `specs/081-fastapi-stack/`), #87 R2-1.
