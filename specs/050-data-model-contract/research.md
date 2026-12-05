# Research: The P3 logical data model, its DDL and the API contract 0.x

Decisions of the derivation (af-derive-model, Derive steps 1–8). Product decisions are the spec's
Clarifications; these are the developer's decisions that follow from them, the format rules of
core and the accepted prototype.

## R1 – People: a user account, roles from the directory

- **Decision**: a table `user_account` (concept user) with the directory's identifier and the
  latest name; every record names a person by a foreign key to it. Roles are not stored: the
  sign-in token carries them and `GET /me` returns them as a list.
- **Rationale**: Clarification 1 – names outlive the person's account, roles belong to IT. A
  foreign key keeps one name per person instead of a copy in every record. The table cannot be
  called `user`: it is a PostgreSQL reserved word, so the glossary gets the term "user account".
- **Alternatives**: a name copy beside each person column (about twenty columns, names drift);
  references to the directory only (names lost when an account is removed); a role table (IT
  owns roles, Clarification 1).

## R2 – Limit table name

- **Decision**: `ingredient_limit` (concept limit).
- **Rationale**: `limit` is a PostgreSQL reserved word; the generator refuses it.

## R3 – Every version has a letter

- **Decision**: `formula_version.letter` is required (`^[A-Z]$`); the unique key is
  `(formula_id, version_number, letter)`. The API returns the letter to every role but marketing
  (null, BR-19); the client names an approved version without it (BR-10).
- **Rationale**: FR-06 and FR-32 create every version as a lettered variant (the prototype's
  handlers give "A"); the sample data's approved versions without a letter are a prototype
  artefact (specs/029-parallel-variants research R2).

## R4 – Deviations: one row per request

- **Decision**: a `deviation` row per request with a status of its lifecycle (requested,
  accepted, rejected, lapsed, expired); the API lists them, latest first.
- **Rationale**: a lifecycle becomes a status column (data model format); after a rejection or a
  lapse the author may request again (BR-07), and the earlier request stays as evidence. The
  prototype keeps only the latest per ingredient with its history in events.

## R5 – History: version events, limit changes, the catalogue's last change

- **Decision**: a `version_event` table (new glossary term "version event") for the steps of a
  version; a `limit_change` table (new term "limit change", BR-27, FR-39) with the limit before
  and after every save, verification or removal, read through `GET /ingredients/{id}/limit-changes`;
  `changed_by_user_account_id` and `changed_at` on raw materials, ingredients and limits.
- **Rationale**: NFR-02 and Clarification 5; the prototype's `history` and `changed`. A limit
  applies from the moment it is saved until its next change, so the change's `changed_at` is the
  date it applies from (Clarification 6); the limit check keeps using the current limits.
- **Alternatives**: a temporal limit table with valid-from and valid-to (the same data, but every
  read of the current limit filters by date); future-dated limits (declined, Clarification 6).

## R6 – Computed, not stored

- **Decision**: the compliance flag, the limit check, the batch, the formula sheet and the INCI
  list are computed values; the API computes the flag, the check, the sheet and the INCI list.
  The batch scaling of "Partia" (FR-17) and the variant comparison (FR-36) stay computed in the
  web client from a composition, as in the prototype; they get no operation.
- **Rationale**: the domain model stores none of them; the API must compute what it enforces
  (the limit check blocks approval, FR-14) or hands on (the sheet to report-service).

## R7 – Sign-in

- **Decision**: OpenID Connect security scheme `companySignOn`; no operations for the prototype's
  stand-in sign-in (`/api/users`, `/api/session`).
- **Rationale**: Clarification 1 – the company account; P4 settles the provider (spec
  Assumptions). An ADR records the choice (af-adr, proposed).

## R8 – Prototype versus contract (af-derive-model step 8)

Every prototype schema in `web/src/domain/` (at `prototype-v1` with T-03) was compared with its
contract schema. The contract follows the accepted prototype in content: the same fields, limits
and enumerations, except below. Each difference is the contract's way of writing the same data by
core's contract rules, except D6, which the product owner decided (Clarification 2).

| # | Prototype | Contract | Decision |
|---|---|---|---|
| D1 | Natural keys in paths: formula number, version key "3B", raw material code, ingredient slug, line `l-N`, user `u-…` | `id` UUIDs in paths and references; the number, letter and code stay fields | contract (core rule Identifiers); the client switches at P4 |
| D2 | Totals and shares in integer thousandths of %, masses and batch sizes in decigrams | % w/w numbers with three decimals, grams with one decimal (`multipleOf` on inputs) | contract (rule Decimals); the client's integer arithmetic stays internal |
| D3 | Dates of versions, events and decisions as `date` | `date-time` for every moment (timestamps in the model); the verification day stays `date` (`verifiedOn`) | contract; the screens keep showing dates |
| D4 | User with one `role` and `initials`; `/api/users`, `/api/session` | `CurrentUser` with `roles[]`; no initials (the client derives them from the name); no sign-in operations | contract (Clarification 1, R7) |
| D5 | Errors `{field, message}` with 400/403/404/409 | RFC 9457 Problem Details with `errors[]` for fields | contract (rule Errors) |
| D6 | Sheet line with `inci` only | Sheet line with `rawMaterialCode`, `tradeName`, `inciNames[]`, share, q.s., mass | product owner (CR-007, FR-38); prototype follow-up with T-04 |
| D7 | Latest deviation per ingredient with `decision`, `lapsed`, `expired` | One `Deviation` per request with `status` and `decidedBy`, `decidedAt`, `decisionComment` | contract (R4) |
| D8 | `letter` null for old approved versions | `letter` required, null only for marketing | contract (R3) |
| D9 | Event payloads `from` (version key), `formula`/`version`, `selected`, `from` (person) | `relatedVersion {id, formulaNumber, versionName}`, `previousAuthor` | contract (R5) |
| D10 | Limit form as a union `{type, value \| text}`; `verifiedAt` | `{form, value, condition}`; `verifiedOn` | contract: one shape per table column; `_on` for a day |
| D11 | Raw material `active: boolean`, `PUT …/active` | `status: active \| inactive`, `PUT …/status` | contract: a lifecycle is a status (data model format) |
| D12 | Effective limit as a union with `withCondition` | One object: `state`, `value`, `kind`, `conditions[]` | contract: same data, `conditions` replaces the flag |
| D13 | Composition with raw `ingredients` and limits; the client computes total and check | Composition with computed `total` and `checks` | contract (R6): the server enforces the check |
| D14 | Phases by letter and lines under the version path | `/phases/{phaseId}`, `/formula-lines/{lineId}` | contract (rule Resources) |
| D15 | Summary fields `current.version`, `inProgress.state`, `inProgress.states` | `versionNumber`, `status`, `workStates` | contract: "status" for lifecycle values, "version number" for the number |
| D16 | A reserved number refused with a message; no formula status | `Formula.status` (in_use, discarded), `copiedFrom`; a reserved number refused with 409 and its `detail` | contract (formula lifecycle, BR-12, BR-26) |
| D17 | No event when a version is superseded; the screens derive it from the next approved version | Event type `superseded` with the reviewer whose approval caused it and the superseding version | contract: NFR-02 records every state change of a version with who and when (review round 1 R1-15) |

Follow-ups: D6 goes to T-04 (the sheet preview's raw material column, before P5); D1–D5 and
D7–D17 change the web client when it moves from mocks to the API at P4 (E4).

## R9 – Contract version and scope

- **Decision**: `info.version` 0.1.0; 41 operations, only those prototype v1 uses or FR-38 needs;
  lists return arrays (no FR names volumes).
- **Rationale**: core's contract rules (0.x until the backend is accepted; pagination only when
  a FR mentions volume).

## R10 – Enumeration values as in prototype v1

- **Decision**: enumeration values keep the prototype's spelling: version states with an
  underscore (`not_selected`; the formula's `in_use` follows them), event types, limit forms and
  effective-limit states with a hyphen (`not-selected`, `taken-over`, `not-restricted`).
- **Rationale**: the contract follows the accepted prototype unless a rule says otherwise
  (af-derive-model step 8); renaming them would change every screen and mock without a gain.
- **Alternatives**: one spelling everywhere (a breaking rename for the web client at P4).
