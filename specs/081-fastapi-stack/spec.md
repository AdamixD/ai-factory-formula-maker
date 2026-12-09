# Feature Specification: The fastapi stack with the identity provider manifest and planned operations

**Feature Branch**: `feat/81-fastapi-stack`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "T-11 (#81): add core's `fastapi` stack to formula-maker with the baseline migration, `contracts/idp.yaml` and `x-planned` on every operation. Grounded input from the T-11 feature grilling with the product owner (2026-12-09)."

## Clarifications

### Session 2026-12-09 (grounded input)

E4 epic grilling (#79, P2 and P3) and T-11 feature grilling with the product owner through the coordinator session, answers of 2026-12-09 ("P1 A, P2 A, P3 A; roadmap rows in the T-11 PR – yes"), logged in the product owner's decision log.

- Q: Who signs the changes that no person makes, in the audit trail (NFR-02)? → A: A technical user "System" (the first row of the user accounts, subject `system`) signs automatic changes and the initial load of the catalogue and limits (FR-03, US-11). Later limit changes are always made by a person and recorded as such (FR-39), never by "System" (P1 A).
- Q: Does another system call formula-maker on its own? → A: No. The application roles are held by people only; a system is added when one needs it. formula-maker's own call to report-service gets its configuration (the service's client and its upstream) in US-14, which builds that call (P2 A).
- Q: Which test people does local development have? → A: Five, one per business role (technologist, senior technologist, head of R&D, regulatory, marketing viewer), each with the application roles of its directory group in ADR-0002. A second technologist comes with the story that needs it (take-over, FR-23) (P3 A).
- Q: The stack's audit trail creates a user's account at their first action from the sign-in identifier alone, and its baseline refuses the current user account (no `subject_id`; the name and the last sign-in required)? → A: A model change after P3 of the kind "our model" (`af-derive-model`, core ADR-0039), accepted by the product owner: the identifier column takes core's name `subject_id` (still AK1), and the full name and the last sign-in may be empty until US-10 fills them from the sign-in. The contract does not change.
- Q: Which roadmap item builds each operation? → A: The split of the E4 notes (#79), agreed by the product owner: US-10 the signed-in user, the ingredients and their limits (11 operations); US-11 the raw materials (6); US-12 the formulas, the versions (read, composition, product type), the phases and the lines (13); US-13 submit, withdraw, approve, return, the deviations, take-over, discard and copy (9); US-14 the formula sheet and the INCI list (2).
- Q: Where does the roadmap record that T-10 is done? → A: In this pull request: T-10 done, E4 and T-11 in progress, T-09 ready; T-08 stays planned (it has no issue yet).

### Technical decisions of this spec

Settled from core v0.3.4's `fastapi` stack (`docs/tech.md`, "Stack fastapi", after the add) and report-service, which runs the same stack; none changes what a user may do.

- The identity provider manifest names the application `formula-maker` with the audience `api://formula-maker`; its redirect URIs stay empty until user sign-in in the browser (T-12, core v0.4.0), and it declares no client of its own until US-14.
- The application exposes no `/v1` operation yet: each story of US-10 to US-14 builds its operations and removes their `x-planned` markers in the same pull request (core T-29).
- The baseline migration is not committed here: core's `af-fastapi` ("From the contract to the backend") has the first P4 story that touches the database (US-10) write it together with a model of every table, because the database checks compare the models with the migrations and fail on a migration without models. T-11 makes the data model fit the baseline script and proves it on a scratch database (found while implementing; issue #81 listed the baseline in its scope).
- The manifest records ADR-0002's directory groups of each role in the role's `description`; its `members` stays `[users]`, because core's manifest schema (`.factory/schemas/idp.schema.json`) allows only `users` and `applications` there and names who holds a role by kind, not by group. ADR-0002's "records the groups as the members of each role" is met in the one place the schema leaves for it; no other decision of ADR-0002 changes (review R1-6).
- An account the API shows always has a name, as the contract's `UserRef.userName` and `CurrentUser.userName` require: the name is empty only within the request that creates the account, which fills it from the sign-in, and the System user is named `System`; US-10 builds both (review R1-3). The contract does not change.
- The pull request says `Not breaking: <reason>`: the contract is unchanged, and no database holds data yet.

## User Scenarios & Testing *(mandatory)*

The readers of this change are the backend team of E4 (the stories US-10 to US-14), the company's IT, who configure the identity provider, and the maintainer, who watches the P5 gate. The people who use the prototype see no change.

### User Story 1 - The backend team starts each story from a working, checked service (Priority: P1)

The backend team builds the 41 operations of the contract in five stories. Each story needs a service that already runs, has the database of the data model, checks its code and its contract in CI, and knows which story owns each operation.

**Why this priority**: every backend story of E4 waits for it (#79 P2).

**Independent Test**: on the branch, the service starts locally with its database and local identity provider, its health and readiness answer, and every check of the stack passes locally and in CI.

**Acceptance Scenarios**:

1. **Given** the branch, **When** CI runs, **Then** the jobs `API lint`, `API test`, `API database`, `API image` and `Contract` pass.
2. **Given** an empty database, **When** the database checks run, **Then** they pass with the notice that the data model runs ahead of the code (no migration and no model table yet: US-10 writes the baseline migration and the models), and the stack's baseline script accepts the data model (User Story 2).
3. **Given** the contract, **When** the contract gates run, **Then** every operation is waiting for the story named on it and none fails.

---

### User Story 2 - Every change has an author, also the ones no person makes (Priority: P1)

The audit trail (NFR-02) names who changed an ingredient, a limit, a raw material or a version. A user's account appears at their first action; changes that no person makes, such as the initial load of the catalogue and limits (FR-03), are signed by "System".

**Why this priority**: without it, US-10 cannot write the baseline migration, the first write of any story fails, and the initial load (US-11) has no author.

**Independent Test**: the stack's baseline script accepts the data model and writes the schema with the "System" row; on a scratch database that schema and row give exactly one user account, "System", with the subject `system`. US-10 commits the migration with the models.

**Acceptance Scenarios**:

1. **Given** the changed data model, **When** the stack's baseline script runs, **Then** it writes the frozen schema and the "System" row instead of refusing the user account.
2. **Given** an empty database with that schema and row, **When** the user accounts are read, **Then** they hold one row with the subject `system`, which is its own creator, its name and last sign-in empty.
3. **Given** a caller never seen before (from US-10 on), **When** the caller makes their first change, **Then** the stack creates an account from the caller's subject alone, which the model now allows.

---

### User Story 3 - IT configures the identity provider from one file (Priority: P2)

IT keeps granting the five business roles as directory groups. To configure formula-maker in the identity provider they need the application, its audience, the nine application roles with what each opens and which directory groups hold it (ADR-0002), all held by people.

**Why this priority**: the stories can be built and tested with the local identity provider; IT needs the file before the first deployment (P5).

**Independent Test**: the manifest validates against core's schema and names every role the contract declares; the five local test people sign in with the roles of their groups.

**Acceptance Scenarios**:

1. **Given** the manifest, **When** the stack's manifest test runs, **Then** it passes.
2. **Given** the manifest and ADR-0002, **When** a reader compares them, **Then** each of the nine roles has a description naming its directory groups, and every role is held by users only.
3. **Given** the local identity provider, **When** a developer asks for a token of one of the five test people, **Then** the token carries the application roles of that person's group.

### Edge Cases

- A token whose subject is `system` is refused: that subject belongs to "System" only (the stack's audit rule).
- An operation built before its story removes its `x-planned` marker fails the contract gate; so does any marker left at P5.
- A user who signs in for the first time with a change, before `GET /v1/me` was ever called, has an account without a name until US-10 fills it.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST list the `fastapi` stack in its profile and hold the stack's files as core v0.3.4 writes them, with no local change to a file core manages.
- **FR-002**: The user account of the data model MUST be identified by the subject of the sign-in (`subject_id`, unique), and its full name and last sign-in MUST be allowed to be empty; the generated schema and model package MUST follow, and the contract MUST stay unchanged.
- **FR-003**: The stack's baseline script MUST accept the changed data model and write the "System" user's row, and a test MUST keep it so until US-10 commits the migration; the database checks MUST pass (no migration and no model table yet, as core's sequence has it), and `api/app/core/db.py` MUST name the user table `user_account`.
- **FR-004**: `contracts/idp.yaml` MUST declare the application `formula-maker`, its audience, and the nine application roles of ADR-0002, each held by users, each described with what it opens and its directory groups; it MUST declare no client and no redirect URI.
- **FR-005**: The local identity provider MUST have five test people, one per business role, each with exactly the application roles of that role's directory group in ADR-0002, in both of its issuers, checked by a test.
- **FR-006**: Every operation of `contracts/openapi.yaml` MUST carry `x-planned` naming the roadmap item that builds it, per the split in Clarifications; the contract MUST otherwise stay unchanged, its version moving from 0.3.0 to 0.3.1 (a change that is not breaking, contract rules "Version").
- **FR-007**: The product documents (`docs/tech.md`, `docs/structure.md`, the local development runbook) MUST describe the stack as core writes them, and the domain model, glossary and ADR-0002 MUST not contradict the changed user account.
- **FR-008**: The roadmap MUST show T-10 done, E4 and T-11 in progress and T-09 ready.

### Key Entities

- **User account**: the record of a person (or of "System") who acted; identified by the subject of their sign-in; holds the latest full name and last sign-in once known.
- **Application role**: one of the nine permissions of ADR-0002, required by an operation and held by people through their directory groups.
- **Planned operation**: an operation of the contract that a named roadmap item will build.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: All 41 operations of the contract name the story that builds them; 0 operations are unowned.
- **SC-002**: The required checks of the pull request pass on its head, among them the four API jobs and `Contract`.
- **SC-003**: The nine application roles appear in the manifest, and each of the five test people receives exactly the roles of their group (5 of 5).
- **SC-004**: A scratch database with the schema and seed the baseline script writes holds exactly 1 user account, "System".

## Assumptions

- Core v0.3.4 is the release in `.factory/factory.lock`; the stack is added from a core checkout at that tag (core runbook `product-sync.md` §6).
- The local identity provider of the stack stands in for the company's provider until P5 (ADR-0002).
- No database holds formula-maker's data yet, so the baseline migration (US-10) follows the changed model.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #81 | issue body, 2026-12-09 | scope and acceptance of T-11 |
| #79 | E4 epic grilling P2, P3 | the stack after T-10; the operations owned through `x-planned` |
| E4 | `docs/roadmap.md`, Notes of US-10 to US-14 | the split of the operations over the stories |
| ADR-0002 | accepted 2026-12-09 | the nine application roles and their directory groups; the user account kept by formula-maker |
| FR-20 | accepted | the rights of the five business roles |
| NFR-02 | accepted | the audit trail that names who changed what |
| FR-03 | accepted | the initial load signed by "System" |
| FR-39 | accepted | later limit changes are made by a person |
| FR-23 | accepted | the second technologist comes with the take-over story |
| https://github.com/AdamixD/ai-factory-core/blob/v0.3.4/docs/runbooks/product-sync.md | §6, v0.3.4 | how a stack is added to a product |
| https://github.com/AdamixD/ai-factory-core/blob/v0.3.4/stacks/fastapi/sections/tech.md | v0.3.4 | the stack's rules: baseline migration, audit, identity provider manifest, contract gates |
