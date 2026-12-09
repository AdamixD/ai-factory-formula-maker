# Research: Contract 0.3.0 in core's contract rules

## R1 – Version in the paths, no `servers`

- **Decision**: Every path starts with `/v1/`; `servers` is removed.
- **Rationale**: core v0.3.4's `fastapi` stack mounts every router under `API_PREFIX = "/v1"`
  (`app/core/auth.py`), and gate 1 compares the canon's paths with the exported schema while it
  leaves `servers` out. A server URL `/api` would describe a deployment detail that no gate checks;
  report-service's contract 0.2.0 has `/v1/...` paths and no `servers`.
- **Alternatives considered**: `servers: [{url: /v1}]` with unprefixed paths – gate 1 would see
  every path differ from the stack's; keeping `/api` as a server prefix – a reverse proxy concern,
  not the API's.

## R2 – The `oauth2` scheme and its token URL

- **Decision**: `components.securitySchemes.oauth2`, `type: oauth2`, one `clientCredentials` flow
  with `tokenUrl: https://identity-provider.invalid/token` and the nine scopes of ADR-0002, each
  with a one-sentence description of the operations it opens. The scheme's description says the
  token URL is a placeholder until the identity provider is chosen at P5 and that users sign in
  through it from T-12 (core v0.4.0).
- **Rationale**: core's contract rules (Security) and GR-AUTH-004; the stack declares the same flow
  (`OAuthFlowClientCredentials(tokenUrl=f"{PROVIDER}/token")`), and gate 1 takes the canon's token
  URL and scope descriptions once the scopes equal the roles. `.invalid` is reserved (RFC 2606),
  so the placeholder can never reach a real host; report-service uses the same one.
- **Alternatives considered**: an authorization code flow for users – core's stack declares client
  credentials and user sign-in arrives with core v0.4.0 (T-12); keeping `companySignOn` next to
  `oauth2` – the rule allows no other scheme.

## R3 – One role per operation, no root `security`

- **Decision**: Each of the 41 operations declares `security: [{oauth2: [<Role>]}]` with the role
  of ADR-0002's table ([data-model.md](data-model.md)); the root `security` is removed.
- **Rationale**: The rule names the role on every operation, and the stack's `require_role` adds
  exactly one scope per operation; a root default would hide a missing declaration from review.
- **Alternatives considered**: root `security` with `Formula.Viewer` and overrides – an operation
  that forgot its override would silently be open to marketing.

## R4 – Core's `Problem` and `ProblemError`

- **Decision**: Replace 0.2.0's `Problem` (with inline `errors[].field`/`message`) by core's two
  schemas, verbatim from the contract rules; the five shared responses (`ValidationFailed`,
  `Unauthorized`, `Forbidden`, `NotFound`, `Conflict`) keep their names and point at it.
- **Rationale**: The rule says "unchanged"; the stack's `Problem` and `ProblemError` Pydantic
  models export exactly these, and gate 1 compares the schemas the operations reach.
- **Alternatives considered**: keeping `format: uri-reference` and the status bounds – they would
  differ from the exported schema in gate 1.

## R5 – 422 for an invalid request

- **Decision**: `ValidationFailed` is the 422 response; every operation that takes a body, a query
  parameter or a path parameter lists `"422"`, and no operation lists `"400"`. The status of a
  malformed body stays core's default (422), so no `MALFORMED_BODY_STATUS` change is needed in T-11.
- **Rationale**: The stack answers request validation with 422 (`_validation_error` in
  `app/core/problems.py`), including a path identifier that is not a UUID; gate 1 compares every
  declared status, so a 400 in the canon would never match. report-service lists 422 on its
  operations with a path parameter too.
- **Alternatives considered**: keeping 400 and setting `MALFORMED_BODY_STATUS = 400` – that covers
  only malformed JSON, not schema validation, which stays 422 in the stack.

## R6 – 401 and 403 on every operation

- **Decision**: `getCurrentUser`, `listFormulas` and `getFormula` gain `"403"`; every other
  operation already lists 401 and 403.
- **Rationale**: Every operation now requires a role; a token without it is refused with 403 by
  the stack's `require_role`.

## R7 – What `GET /v1/me` returns as roles

- **Decision**: Option A (product owner, 2026-12-09): `roles[]` holds the user's application
  roles (the schema `Role` becomes the nine role names); the prototype decides what to show from
  them in T-08, and the account menu drops the business role label.
- **Alternatives considered**: (B) also the business roles (directory groups) for the account
  menu's label, which needs a groups claim in the token; (C) only the business roles, against
  ADR-0002.
- **Rationale**: ADR-0002: the token carries the application roles of every group the user is in;
  the backend knows no business role unless the token also carries the groups.

## R8 – Descriptions and docs

- **Decision**: Every description that names "marketing viewers" as the condition of an answer
  names "a caller without `Formula.Reader` (a marketing viewer)"; `approveFormulaVersion` names
  the who-acted rule (BR-09) and `Forbidden` both causes of a 403: a missing application role and
  the who-acted rule; summaries drop the business role in parentheses, since `security` names the
  role. `docs/tech.md`'s Contract row
  describes 0.3.0; `docs/GLOSSARY.md` gains "application role". `docs/product.md` cites ADR-0002 for
  sign-in and roles once the maintainer accepts it. ADR-0001 keeps its text (only its status
  becomes superseded), and `docs/data-model.md` and `docs/domain-model.md` keep theirs: what they
  say (company sign-in, roles in the directory, `user_account`) still holds, restated by ADR-0002.
- **Rationale**: FR-009, FR-012; ADR-0001 is never rewritten (ADR-0002 supersedes it once
  accepted).
