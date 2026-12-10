# Feature Specification: The prototype's domain and mocks on the contract, with the invariant registry

**Feature Branch**: `feat/102-prototype-contract`

**Created**: 2026-12-10

**Status**: Draft

**Input**: User description: "T-08 (#102, E4 #79): align the prototype's domain schemas and mocks (`web/src/domain`) with the current contract (`contracts/openapi.yaml`, 0.3.5 after US-12) and add the prototype's invariant registry `web/src/domain/invariants.ts` (an entry for every vector of T-09) and the vector runner of core's react template. The prototype stays on mocks; it uses the contract's mapping of the earlier names; it fixes the deferred review findings #15 R2-2, #21 R2-3, #32 R3-3, #35 R3-2 and R3-4 in the files it rewrites."

## Clarifications

### Session 2026-12-10 (feature grilling)

Feature grilling with the product owner through the coordinator session (questions Q1–Q6 of 2026-12-10, answered "all A" on 2026-12-10 under the maintainer's delegation of 2026-12-09; Q5 as corrected before the answer). Earlier decisions: #60 Q3 (the prototype left T-07 for E4), the E4 epic grilling #79 P7 (T-08 aligns the prototype's domain and mocks with the contract and stays on mocks; the switch to the backend waits for core v0.4.0, T-12), the T-09 grilling Q4 (the prototype's registry moves to T-08), #71 (the five deferred findings).

- Q1: How far does the alignment reach? → A: The domain, the mocks (`/v1` paths, the contract's field names, public ids, decimals as strings, problem documents), the API client and the screens all move to the contract's shapes; the screens look and behave as today – the end-to-end screenshots unchanged are the acceptance guard, save the states FR-010 names. Not an adapter in `api/` that keeps the old shapes for the screens: T-12 connects the generated client, which has the contract's shapes.
- Q2: How are pages addressed? → A: By the contract's ids (`/formulas/<id>?version=<id>`); the screens do not change, only the address bar. The contract has no read by formula number or raw material code.
- Q3: Which roles does the session carry? → A: The mocked "who am I" (`/v1/me`) answers the application roles of ADR-0002 and the screens' rights follow them. The prototype's stand-in sign-in (`/api/users`, `/api/session`, outside the contract until T-12) keeps its sample people, each a member of one directory group, and shows their business role ("Technolog") as before.
- Q4: How do refusals reach the screens? → A: As the contract has them: 422 with `errors[]` (`pointer`, `code`), 409 with the problem's `code` – the vector's error code or the code an operation names. The screens word each code in their own Polish, as before. The approval steps no longer send the state the page showed; a stale page is refused by the 409 of the step (for example `version-not-draft`) with the same words as before.
- Q5: Where do the formula sheet and the INCI list come from? → A: "Karta receptury" reads the mocked `getFormulaSheet` (with `batchSizeGramQty`) and the INCI list `getInciList`, as the contract has them; "Partia" keeps scaling in the browser, because it also scales drafts and the contract has no operation for that.
- Q6: How does the screen word a taken formula number? → A: One text for the code `formula-number-taken`, in "Nowa receptura" and in copying: "Numer TN-03 jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer." The contract's 409 carries no date or person of the discard; no contract change for it. The two screenshots of these refusals change, and the pull request says so.

- Q7: What does a formula's or raw material's page show while it loads or fails when opened straight from its address, which now holds only an id? → A: The header reads "Receptura" / "Surowiec" until the record arrives; no extra list request to learn the number earlier. The pull request lists every changed end-to-end screenshot with its reason (product owner 2026-12-10).

### Technical decisions of this spec

Settled from the contract, core v0.3.5 and the accepted prototype; none changes what a user may do.

- The registry and its runner are core's react template files of v0.3.5 (`src/domain/invariants.ts`, `src/domain/invariants.test.ts`, `src/test/vectors.ts`, `src/test/vectors.test.ts`), with `ajv` 8.20.0 as in the template; the registry's entries are the product's. Every vector has an entry, also those whose operations are still planned (`x-planned`), because the prototype implements every rule already (T-08 row).
- A rule of the request lives in a domain schema that names the vector's code (`params: { code }` of a refine); a rule over stored state is a domain function the mock calls; the registry only wraps them (core's build rules, "The registry only wraps").
- Decimals are strings in every schema (`PositiveSharePercent`, `SharePercent`, `ShareSum`, `GramQuantity`, `BatchSize`); sums and comparisons use integer thousandths of a percent and decigrams, never floats; the screens read a string as a number only to display it.
- The mock computes what the API answers: the composition with its total, the limit check of the version's product type and the applied limits; the formula list's summary; the compliance flag on every read; the formula sheet.
- The 409 codes of the operations still planned for US-13 and US-14 (submit, withdraw, approve, return, deviations, take-over, discard, copy; the INCI list and the formula sheet) that the contract does not name yet are **provisional**: the prototype's proposal for US-13's grilling (research R6), marked so in the mock, never contract codes. The contract decides them in US-13 (core Bug #486 adds `x-preconditions` for such state refusals); T-08 neither changes the contract nor adds the extension (product owner 2026-12-10).
- Sample records get fixed ids (`web/src/mocks/data/ids.ts`), so their addresses stay the same and the tests can open them; records the prototype creates get random ids.

## User Scenarios & Testing *(mandatory)*

The readers of this change are the product owner, who keeps clicking the accepted prototype, and the teams of E4: the backend stories (US-13, US-14) and T-12, which will switch the prototype to the backend.

### User Story 1 - The prototype speaks the contract (Priority: P1)

Every request the prototype's screens make and every answer they read has the shape `contracts/openapi.yaml` gives it: the operations under `/v1`, the field names of the data model convention, public ids, decimals as strings, the application roles of the signed-in user and problem documents with stable codes. T-12 then replaces the mocks with the backend without touching the screens' data.

**Why this priority**: it is the item (E4 #79 P7); without it T-12 would rewrite the prototype together with the switch.

**Independent Test**: the API client parses every answer of the mocks with the domain schemas, which follow the contract's components; the unit and end-to-end tests pass.

**Acceptance Scenarios**:

1. **Given** the mocks, **When** a screen reads a formula, a composition, a raw material or an ingredient, **Then** it calls the contract's operation (`/v1/...`) by the record's id and the answer has the contract's fields.
2. **Given** a refused change (a raw material twice in a phase, a blank INCI name), **When** the mock answers, **Then** it answers 409 with the problem's `code` or 422 with `errors[]` whose `code` is the vector's error code, and the screen shows the same words as before.
3. **Given** a signed-in sample person, **When** the screens decide what to offer, **Then** they read the application roles of the "who am I" answer.

---

### User Story 2 - The prototype passes the same invariant vectors as the backend (Priority: P1)

The prototype's registry maps each of the 15 vector files of `tests/vectors/` to the domain export the screens and mocks use; `npm test` runs every case and fails on a wrong verdict, a wrong code, a file without an entry or an entry without a file.

**Why this priority**: core FR-29; the T-08 row and the T-09 grilling Q4 move the registry here.

**Independent Test**: `npm test` reports the vector test passing for 15 files; core's runner test proves the runner on its fixtures.

**Acceptance Scenarios**:

1. **Given** the 15 vector files, **When** `npm test` runs, **Then** every case gives its verdict and code, and no file waits for an entry.
2. **Given** a domain schema whose message changes, **When** the vectors run, **Then** they still pass, because they compare codes, never messages.

---

### User Story 3 - The screens look and behave as accepted (Priority: P2)

The product owner sees the same screens, texts and flows as in the accepted prototype v1; only the address bar shows ids, and the decisions FR-010 lists change what a screen says.

**Why this priority**: the prototype is accepted (P2, docs/ux/acceptance/prototype-v1.md); T-08 must not reopen it.

**Independent Test**: the end-to-end tests pass with their assertions; the screenshot baselines change only for the states FR-010 names.

**Acceptance Scenarios**:

1. **Given** any screen of prototype v1, **When** it is opened through the menu, **Then** it shows the same content as before.
2. **Given** a formula's page opened directly, **When** it is still loading or fails, **Then** its header reads "Receptura" (the address no longer carries the number).

---

### Edge Cases

- A take-over of a variant that someone else took over meanwhile is refused with "Wariant ma już innego autora." as before: the contract takes a draft over from whoever is its author now, so the page checks the author first (research R7).
- A version discarded meanwhile is not found (404); the page reloads the formula and leaves for the list when the formula was discarded with it, as before.
- Moving the first line up or the last line down changes nothing, as the contract says; the screens never offer it.
- A q.s. line answers its computed share; on an overflow it answers none, and its batch mass is "–" as before.
- A share typed as "2,5" is sent as "2.5"; "abc" is refused at the field before anything is sent.
- The initial load of the catalogue names the System user (contract 0.3.3); the screens show "Wczytanie początkowe" as before.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The domain schemas in `web/src/domain/` MUST follow the components of `contracts/openapi.yaml` that the prototype uses: field names, value lists in lower snake case, public ids, decimals as strings with the contract's patterns, nullability.
- **FR-002**: The mocks MUST answer the contract's operations the screens call, under `/v1`, by the records' ids, with the contract's status codes: 201 for a creation, 200 with the answer the operation names, 204 for a deletion, 401, 403, 404, 409 and 422 problem documents. `listLimitChanges` stays unimplemented (no screen reads it). The stand-in sign-in stays under `/api` (outside the contract until T-12).
- **FR-003**: A mock's refusal MUST carry a stable code: the vector's error code for an invariant (422 at the field's JSON Pointer for a rule of the request, 409 in the problem's `code` for a rule over stored state), the code an operation of the contract names, or for an operation still planned for US-13 or US-14 the provisional code of research R6, marked provisional in the mock.
- **FR-004**: The API client (`web/src/api/`) MUST call the contract's operations and parse every answer with the domain schemas; a refusal reaches a screen as its status, code and invalid fields, never as a message.
- **FR-005**: The screens MUST read the contract's shapes and word every refusal code in Polish (`web/src/lib/refusals.ts` and the step's own words), and their rights MUST follow the application roles of ADR-0002.
- **FR-006**: `web/src/domain/invariants.ts` MUST have an entry for each of the 15 vector files of `tests/vectors/`, each wrapping the domain schema or function the app uses, and `npm test` MUST run them with core's runner (`src/test/vectors.ts`, `src/domain/invariants.test.ts`), proven by core's `src/test/vectors.test.ts`.
- **FR-007**: The rule cases that duplicate a vector MUST leave the unit tests (core: "a rule's cases live only in the vector").
- **FR-008**: Sample records MUST have fixed public ids, and the unit and end-to-end tests MUST open them by those ids.
- **FR-009**: The branch MUST fix the deferred findings #15 R2-2 (one `inciKey`, no second name), #21 R2-3 (the default batch of 5 kg written once), #32 R3-3 (the open-variant check through `isOpen`), #35 R3-2 (no second medium date format in the domain) and #35 R3-4 (test comments cite FR-35 for the discard, not FR-24).
- **FR-010**: The screens MUST keep the texts and flows of prototype v1 except: a formula's or raw material's header reads "Receptura" or "Surowiec" while it loads or fails (the address holds an id); a taken formula number reads the text of Q6; an addressed version is an id.
- **FR-011**: The contract and the backend MUST NOT change.
- **FR-012**: The roadmap MUST mark T-08 done with its issue in the same branch.

### Key Entities

- **Domain schema**: the Zod schema of a contract component the prototype uses, shared by the mocks, the API client and the tests.
- **Invariant registry**: the map from each vector file's invariant to the check that wraps the domain export.
- **Refusal code**: the stable code of a problem document; the screens map it to their words.
- **Sample id**: the fixed public id of a sample record (`web/src/mocks/data/ids.ts`).

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 15 of 15 vector files have a registry entry and pass in `npm test`; core's runner test passes.
- **SC-002**: 100 % of the mocks' answers parse with the domain schemas (the client parses every answer), and no request leaves the contract's `/v1` operations but the stand-in sign-in.
- **SC-003**: `npm run lint`, `npm run typecheck`, `npm test` and `npm run e2e` pass; the screenshot baselines change only for the states FR-010 names.
- **SC-004**: The five deferred findings are fixed.

## Assumptions

- The contract is 0.3.5 on `develop` after US-12 (the row says 0.3.0; the item uses what develop has).
- The prototype keeps its stand-in sign-in and its sample people until T-12 (core US-28 user sign-in).
- A record the prototype creates during a session lives until the page reloads, as before.
- Out of scope: the contract, the backend, the US-13 codes in the contract (US-13's grilling), the T-04 findings (#15 R2-1, R2-3 of #15 and the rest), the generated web client (T-12).

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #102 | issue body, 2026-12-10 | scope and acceptance |
| #79 | E4 epic grilling P7 | stays on mocks; T-12 switches |
| #60 | Q3 | the prototype left T-07 for E4 |
| #82 | T-09 grilling Q4 (`specs/082-invariant-vectors`) | the registry moves to T-08 |
| #71 | resolution of the deferred findings | #15 R2-2, #21 R2-3, #32 R3-3, #35 R3-2, R3-4 |
| T-08 | `docs/roadmap.md` (E4) | the roadmap item |
| `contracts/openapi.yaml` | 0.3.5 (`develop` at `0f6b3f9`) | the shapes, operations and codes; the mapping of earlier names |
| ADR-0002 | `docs/adr/ADR-0002-company-sign-in-with-application-roles-assigned-to-directory-groups.md` | the application roles of each directory group |
| FR-03, FR-04, FR-05…FR-10, FR-12…FR-15, FR-17, FR-20, FR-22, FR-23, FR-27…FR-32, FR-35…FR-39 | `docs/requirements/requirements.md` | the behaviour the screens keep |
| `tests/vectors/` | 15 files (T-09, US-10…US-12) | the registry's entries |
| FR-29 (core) | core v0.3.5 `stacks/react/template/src/{domain,test}/` | the runner and the registry's form |
| prototype v1 | `docs/ux/acceptance/prototype-v1.md` | what the screens keep |
