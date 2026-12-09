# Feature Specification: Contract 0.3.0 in core's contract rules

**Feature Branch**: `feat/80-contract-core-rules`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "T-10 (#80): contract 0.3.0 aligned with core's contract rules. Grounded input from #80 and ADR-0002 (T-10 feature grilling Q1–Q4 done)."

## Clarifications

### Session 2026-12-09 (grounded input)

E4 epic grilling (#79, P2 and P3) and T-10 feature grilling with the product owner through the coordinator session, maintainer's decision 2026-12-09 ("Tak, Q1–Q4 A"), recorded in #80 and ADR-0002 (proposed, supersedes ADR-0001).

- Q: Which application roles does the contract know? → A: The nine of ADR-0002, which mirror the rights of the accepted prototype (`web/src/domain/user.ts`, FR-20), with the same groups (Q1).
- Q: Who exports the formula sheet? → A: `Formula.Reader`; there is no `FormulaSheet.Exporter` (Q2).
- Q: Which role do the reads shared with marketing take (the signed-in user, the formula list, a formula, the INCI list)? → A: `Formula.Viewer`; a caller without `Formula.Reader` gets the marketing view (BR-19) (Q3).
- Q: Where do the rules about who acted live? → A: In the backend's logic, not in the roles: only the author edits, withdraws and discards a draft; nobody who edited a version approves it or decides its deviations (BR-09) (Q4).
- Q: Which token URL does the scheme name? → A: A placeholder until the identity provider is chosen at P5 (technical, no remark from the product owner).
- Q: Is 0.3.0 breaking for anyone? → A: Not for a consumer: none follows the canon yet; the prototype follows it in T-08. The pull request says `Not breaking: no consumer of the canon yet (the prototype follows it in T-08)` (technical, no remark from the product owner).
- Q: What does `GET /v1/me` return as the user's roles, now that the token carries application roles and not the five business roles? → A: Option A (product owner, 2026-12-09): `roles[]` holds the caller's application roles from the token, the nine of ADR-0002 that the backend checks; the contract carries no business groups. The account menu shows the user's full name without a business role label: a deliberate departure from the accepted prototype, whose label ("Technolog") was informational, not a requirement (FR-20 is about rights). T-08 derives what to show or hide from the application roles.

### Technical decisions of this spec

Settled from core's contract rules (`.claude/skills/af-derive-model/references/contract-rules.md`) and core v0.3.4's `fastapi` stack, which formula-maker adopts in T-11; none changes what a user may do.

- The paths carry the version (`/v1/...`) and the document has no `servers`: the stack serves every operation under `/v1` and its gate 1 leaves `servers` out of the comparison, as in report-service's contract.
- An invalid request (a body, a query or a path parameter that does not fit its schema, or a body that is not well-formed JSON) answers 422, the stack's status for request validation; 0.2.0 said 400. Every operation that takes a body or a parameter lists 422; an operation lists 413 and 500 only where the canon names them (the stack's defaults).
- Every operation lists 401 and 403, since every operation now requires a role.
- Four property descriptions of 0.2.0 written in a flow mapping without quotes were split by a comma into a stray schema key (`FormulaSummary.author`, `FormulaSummary.current.notCompliantFlag`, `FormulaVersion.notCompliantFlag`, `FormulaSheet.versionSeqNum`); 0.3.0 quotes them, so each property has its whole description and no stray key (found while implementing; the changes table lists it).

## User Scenarios & Testing *(mandatory)*

The readers of this change are the backend team of E4 (T-11 and the backend stories US-10 to US-14), the company's IT, who assign the application roles to the directory groups, and the prototype team of T-08. The people who use the prototype see no change.

### User Story 1 - The backend team builds every operation against one role and one error shape (Priority: P1)

The backend team adds core's `fastapi` stack in T-11. Its contract gate compares every operation with the canon: the path under `/v1`, the one application role the operation requires and the error responses in core's shape. Today the canon has no version in its paths, one OpenID Connect scheme without roles and errors in its own shape, so the gate would fail on every operation.

**Why this priority**: T-11, T-09 and every backend story of E4 wait for it (#79 P2).

**Independent Test**: The canon validates as OpenAPI 3.1; every path starts with `/v1/`; the only security scheme is `oauth2`, and every operation names exactly one of its scopes; every 4xx and 5xx response uses core's `Problem`.

**Acceptance Scenarios**:

1. **Given** contract 0.3.0, **When** a reader lists its paths, **Then** each starts with `/v1/` and the document has no `servers`.
2. **Given** contract 0.3.0, **When** a reader lists its operations, **Then** each has `security` with exactly one `oauth2` scope, and that scope is declared in the scheme.
3. **Given** contract 0.3.0, **When** a reader lists its error responses, **Then** each is `application/problem+json` with core's `Problem`, whose `errors[]` items are core's `ProblemError` (`pointer`, `code`, `detail`).
4. **Given** contract 0.3.0, **When** CI `Contract` runs, **Then** it passes.

---

### User Story 2 - IT maps the five business roles to the application roles (Priority: P1)

IT keeps granting the five business roles as directory groups. To configure the identity provider they need the application roles with a description each, and which operations each one opens; ADR-0002 gives the mapping of the groups.

**Why this priority**: Without the names and their descriptions in the canon, the identity provider cannot be configured, and the contract would not reflect FR-20.

**Independent Test**: The scheme declares the nine roles of ADR-0002 with a description each; the operations of each role are those of ADR-0002's table.

**Acceptance Scenarios**:

1. **Given** the scheme's scopes, **When** they are compared with ADR-0002, **Then** they are the same nine names, no more and no fewer.
2. **Given** each operation's role, **When** it is compared with ADR-0002's table and FR-20, **Then** every operation has the role the table gives its kind of work, and every business role reaches through its groups exactly the operations its rights allowed in the accepted prototype.

---

### User Story 3 - The prototype team finds every changed name in one place (Priority: P2)

In T-08 the prototype's domain schemas and mocks move to the canon. The team needs every difference from 0.2.0 (and the earlier one from 0.1.0) written in the canon itself.

**Why this priority**: T-08 depends on it, but it follows T-10 and does not block the backend.

**Independent Test**: `info.description` holds a table of the changes from 0.2.0 to 0.3.0 next to the existing one from 0.1.0 to 0.2.0.

**Acceptance Scenarios**:

1. **Given** the description of 0.3.0, **When** a reader looks for any change of a path, a status, a security declaration or a schema since 0.2.0, **Then** the table names it.

---

### Edge Cases

- A caller has `Formula.Viewer` but not `Formula.Reader` (a marketing viewer): the shared reads answer with the marketing view (BR-19); the composition and the formula sheet answer 403.
- A caller has the operation's role but a rule about who acted refuses the step (an author approving their own version, a non-author editing a draft): the answer is 403 with core's `Problem`, as the descriptions say (BR-09); the role alone does not decide it.
- A caller with several groups holds the application roles of each; the contract has no operation that needs two roles at once.
- The signed-in user's operation (`/v1/me`) also requires a role (`Formula.Viewer`), which every group has; a token without it gets 403.
- An operation with a path parameter receives an identifier that is not a UUID: 422 with core's `Problem`.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The canon MUST be version 0.3.0 of `contracts/openapi.yaml`, OpenAPI 3.1, and pass CI `Contract`.
- **FR-002**: Every path MUST start with `/v1/`; the document MUST NOT declare `servers`.
- **FR-003**: The document MUST declare exactly one security scheme, `oauth2`, of type `oauth2` with a client credentials flow whose token URL is a placeholder until the identity provider is chosen (P5), and whose scopes are the nine application roles of ADR-0002 with a description each.
- **FR-004**: Every operation MUST declare `security: [{oauth2: [<Role>]}]` with exactly one role, the one ADR-0002 gives its kind of work; the document MUST NOT declare a root-level `security`.
- **FR-005**: `companySignOn` MUST be removed from the canon.
- **FR-006**: The canon MUST hold core's `Problem` and `ProblemError` schemas exactly as core's contract rules give them, and every 4xx and 5xx response MUST be `application/problem+json` with `Problem`.
- **FR-007**: An invalid request MUST be described as 422 (`errors[]` naming each invalid field); every operation that takes a body or a parameter MUST list 422; no operation lists 400.
- **FR-008**: Every operation MUST list 401 and 403.
- **FR-009**: The descriptions that name a business role as the condition of an answer MUST name the application role instead (for example "a caller without `Formula.Reader`" for the marketing view, BR-19), and the rules about who acted MUST stay in the descriptions (BR-09).
- **FR-010**: `GET /v1/me` MUST return the signed-in user's application roles (the nine of ADR-0002) as `roles[]`, and no business role or directory group.
- **FR-011**: `info.description` MUST hold the changes from 0.2.0 to 0.3.0 as a table, keep the table of changes from 0.1.0 to 0.2.0, and describe sign-in and roles by ADR-0002.
- **FR-012**: Every text in `docs/` that describes the contract's sign-in scheme or cites the decision on sign-in and roles for it MUST describe 0.3.0 and cite ADR-0002; ADR-0001's text MUST stay unchanged: on the maintainer's acceptance of ADR-0002 only its status changes to superseded (`af-adr`). `docs/data-model.md` keeps its citations of ADR-0001 for `user_account`, whose decision ADR-0002 restates unchanged.
- **FR-013**: Nothing else in the canon changes beyond the repaired descriptions of the technical decisions above: no resource, property, constraint or operation is added or removed, and `contracts/idp.yaml`, `x-planned`, `x-invariants` and `web/` stay out of scope (T-11, T-09, T-08).

### Key Entities

- **Application role**: a right to one kind of operation, named `<Object>.<Role>` (`Formula.Viewer`), carried in the user's token; IT assigns each directory group the roles of its business role (ADR-0002).
- **Problem**: the RFC 9457 error every 4xx and 5xx answer carries, with core's fields `type`, `title`, `status`, `detail`, `code`, `errors[]` and `trace_id`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100 % of the paths start with `/v1/`, and 100 % of the operations name exactly one scope of the one `oauth2` scheme.
- **SC-002**: The nine scopes equal the nine roles of ADR-0002; each of the 41 operations has the role of ADR-0002's table.
- **SC-003**: 100 % of the 4xx and 5xx responses use core's `Problem`; no response lists 400.
- **SC-004**: Every change from 0.2.0 is in the description's table, so T-08 needs no other source to follow the canon.
- **SC-005**: CI `Contract` and every other check of the pull request pass.

## Assumptions

- ADR-0002 was proposed when this spec was written; the maintainer accepted it on 2026-12-09 during review round 1 (R1-1), so ADR-0001 is superseded.
- No consumer follows the canon yet; the prototype stays on its own schemas and mocks until T-08.
- The stack's request validation answers 422, as core v0.3.4's `app/core/problems.py` does; formula-maker keeps the default status for a malformed body (422).
- The marketing view is decided by `Formula.Reader` in the backend's logic; it is not a separate operation.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #80 | issue body, 2026-12-09 | scope, decisions Q1–Q4, acceptance |
| #79 | E4 epic grilling P2, P3, P7 | T-10 before the stack; application roles as permissions; web on mocks |
| ADR-0002 | proposed and accepted 2026-12-09 | the nine application roles, each operation's role, the groups |
| ADR-0001 | accepted 2026-12-05, superseded by ADR-0002 2026-12-09 | what ADR-0002 keeps: company sign-in, `user_account`, no role table |
| FR-20 | `docs/requirements/requirements.md` | the rights of each business role |
| BR-09, BR-19 | `docs/domain-model.md` | who acted; the marketing view |
| T-10, T-11, T-09, T-08 | `docs/roadmap.md` (E4) | scope and what is left out |
| core contract rules | `.claude/skills/af-derive-model/references/contract-rules.md` (core v0.3.4) | Errors, Security, the `Problem` and `ProblemError` schemas |
| core `fastapi` stack | ai-factory-core v0.3.4 `stacks/fastapi/managed/api/app/core/auth.py`, `stacks/fastapi/template/app/core/problems.py`, `stacks/fastapi/managed/api/scripts/gates.py` | `/v1` prefix, 422 for validation, what gate 1 compares |
| core ADR-0045, GR-AUTH-004 | ai-factory-core v0.3.4 | one `oauth2` scheme, one role per operation |
| report-service contract 0.2.0 | `AdamixD/ai-factory-report-service` `develop`, `contracts/openapi.yaml` | the placeholder token URL and the `/v1` paths without `servers` |
