# Feature Specification: Invariant vectors with x-invariants in the contract

**Feature Branch**: `feat/82-invariant-vectors`

**Created**: 2026-12-09

**Status**: Draft

**Input**: User description: "T-09 (#82): invariant vectors in tests/vectors/ (core FR-29) with x-invariants in contracts/openapi.yaml (0.3.1 → 0.3.2). Grounded input from the feature grilling with the product owner 2026-12-09 (Q1–Q5)."

## Clarifications

### Session 2026-12-09 (grounded input)

T-09 feature grilling with the product owner through the coordinator session, answers of 2026-12-09 ("(a) for all five", Q5 confirmed after the core check), logged in the product owner's decision log. Earlier decisions: #60 G1 (the vectors left T-07 for E4), the E4 epic grilling #79 P2 (T-09 after T-10, alongside T-11; each story makes its vectors pass when it builds the operation).

- Q: Which business rules get an invariant vector, and with which error codes? → A: Eleven invariants, each with the codes listed in FR-001: `share` (BR-03), `formula-total` (BR-01), `line-share` and `qs-line` (BR-02), `phase-letters` (BR-13), `raw-material-once-per-phase` (BR-24), `formula-number-unique` (BR-12), `batch-size` (BR-17), `limit-form` and `verification-date` (FR-28), `decision-comment` (FR-15). The last three go beyond the candidates of #82 because each refuses a form that is otherwise well formed, and the backend's behaviour gate accepts such a refusal only for an invariant the request names (PO 2026-12-09, Q1).
- Q: Do BR-05 (the effective limit is the lower of the legal and the internal limit) and BR-21 (at most one legal and one internal limit per product type) get vectors? → A: No. BR-05 is a computed value, not a verdict on an input; BR-21 is guaranteed by the address of the operation that saves a limit (one limit per kind and product type in the path). `limit-form` takes their place among the limit rules (PO 2026-12-09, Q2).
- Q: One error code for a total that is not 100 %, or one per kind of deviation? → A: Three codes that follow the status of the total the contract already shows: `total-missing` (below 100 %), `total-excess` (above 100 %) and `total-overflow` (the lines other than q.s. exceed 100 %), so the technologist sees "something is missing" apart from "too much" (PO 2026-12-09, Q3).
- Q: Does T-09 also add the prototype's invariant registry in `web/`? → A: No, it moves to T-08. The prototype still holds shares as numbers, phase letters in capitals and the field names before contract 0.3.0; its registry would wrap them in adapters that T-08 rewrites when it aligns the prototype's domain with the contract (core expects fixed-precision decimals in the prototype's domain as strings). T-09 delivers the vectors and the contract's `x-invariants`; the roadmap rows of T-09 and T-08 say so (PO 2026-12-09, Q4).
- Q: How does the API refuse a request that breaks an invariant? → A: A rule that depends on what is already stored (the total at submission, a taken formula number, a second q.s. line, a raw material twice in a phase, a sixth phase) refuses with 409 Conflict and the vector's error code in the problem's `code`. A rule of the request alone (`share`, `line-share`, `batch-size`, `limit-form`, `verification-date`, `decision-comment`) refuses with 422 and the vector's error code as `errors[].code` of the invalid field. Core v0.3.4's behaviour gate accepts any declared 409 without reading its code, so each story's own API tests (the vector runner and the endpoint tests) check the 409 codes; core gets the candidate "gate 3: tie a 409 problem `code` to the request's `x-invariants` vectors" (PO 2026-12-09, Q5, on the condition checked in core: `api/tests/contract/test_canon.py`, schemathesis 4.35.0 expects 409 for valid data; `api/tests/contract/conftest.py` ties only a 422 to the vectors, core #403).

### Technical decisions of this spec

Settled from core v0.3.4 (`docs/tech.md` "Invariant vectors", `af-derive-model` step 7, the contract rules "Invariants" and "Errors", the `fastapi` stack's runner); none changes what a user may do.

- A request rule is named on the schema or property that enforces it (core's contract rules). A rule over stored state is named on the operations that refuse it, because no request schema enforces it: naming it on a request body would let the behaviour gate accept a 422 where the contract says 409 (core #403 reads `x-invariants` only under the request body). `submitFormulaVersion` has no request body at all.
- The API's registry `api/app/invariants.py` gets no entry: every operation that reaches an invariant is still planned (`x-planned`), so the `fastapi` runner checks each file's format and reports it as waiting (core #395). The story that builds the first operation reaching an invariant adds its entry and makes its cases pass.
- Adding `x-invariants` and describing the codes changes no operation, schema shape or response: the contract moves from 0.3.1 to 0.3.2 (0.x patch), and the pull request says `Not breaking: <reason>`.
- `tests/vectors/README.md` is core's common template file of v0.3.4, added unchanged: the product was made before core shipped it.

## User Scenarios & Testing *(mandatory)*

The readers of this change are the backend team of E4 (the stories US-10 to US-14), the team that aligns the prototype with the contract (T-08) and the product owner, who wants the same rules checked the same way everywhere. The people who use the prototype see no change.

### User Story 1 - Each backend story knows which rules its operations must enforce and how they answer (Priority: P1)

When a story builds an operation, it reads in the contract which invariants that operation enforces and finds, for each, a file of cases with the expected verdict and error code. It implements the rule once and proves it against those cases.

**Why this priority**: US-10 to US-14 depend on it (US-10's row names T-09 in After); without the vectors each story would invent its own cases and codes, and the client could not map codes to messages.

**Independent Test**: for every invariant, the contract names it at the schema, property or operation that enforces it, and its vector file lists valid and invalid cases with error codes; the contract and vector checks pass.

**Acceptance Scenarios**:

1. **Given** the eleven vector files and the contract, **When** the vector check runs, **Then** every file is valid against core's format, every name in `x-invariants` has its file and every file is named in the contract.
2. **Given** an operation that enforces a rule of the request alone (for example adding a formula line), **When** a story builds it, **Then** the contract names the invariant on the request schema or property and says that the refusal is 422 with the vector's code in `errors[].code`.
3. **Given** an operation that enforces a rule over stored state (for example submitting a version), **When** a story builds it, **Then** the contract names the invariant on the operation and says that the refusal is 409 with the vector's code in the problem's `code`.
4. **Given** the backend's tests, **When** they run before any operation is built, **Then** every vector file is checked for its format and reported as waiting for its operation, and no test fails.

---

### User Story 2 - The technologist gets the same verdict and message from the prototype and the backend (Priority: P2)

A technologist who enters a share with four decimals, adds a second q.s. line or submits a version at 99.5 % must get the same refusal whether the prototype or the backend checks it; the screen maps the stable error code to its message ("brakuje" for a missing total, "za dużo" for an excess).

**Why this priority**: the prototype keeps its own checks until T-08 adds its registry; the codes must exist first so T-08 and the stories share them.

**Independent Test**: each invalid case breaks exactly one condition and names one code; the codes for the total follow the contract's total status.

**Acceptance Scenarios**:

1. **Given** the `formula-total` vector, **When** a case totals 99.98 %, **Then** it is invalid with `total-missing`; at 100.02 % with `total-excess`; with the lines other than q.s. above 100 % with `total-overflow`; at 100.01 % and 99.99 % it is valid.
2. **Given** any invalid case of any vector, **When** it is read, **Then** it breaks one condition only, so the expected code never depends on the order of the checks.

---

### Edge Cases

- A share of exactly 100 and of 0.001 is valid; 0 is not positive; 100.001 is above one hundred; four decimals is a format error.
- The total at exactly 100.01 % and 99.99 % is within the tolerance (BR-01: ±0.01 %).
- A version whose only lines are a q.s. water line and lines totalling at most 100 % has a total of 100 % (the q.s. line takes the rest, FR-09).
- A batch of exactly 1 g and exactly 1 000 kg is valid; a size with two decimals in grams is a format error.
- A verification date equal to today is valid; tomorrow is in the future. The vector's input carries "today", so its cases never depend on the day they run.
- A formula number taken by a discarded formula stays taken (BR-12, BR-26).
- A raw material may appear in several phases of one version, never twice in one phase (BR-24).
- Phases may have gaps after a removal (A and C); a sixth phase is refused once A to E are taken (BR-13, the prototype's behaviour).
- An accepted deviation needs no comment; a rejection with an empty or blank comment is refused (FR-15).

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The product MUST have one vector file per invariant in `tests/vectors/`, in core's format, with at least one valid and one invalid case each, every invalid case breaking one condition and naming its error code, and fixed-precision decimals as strings:

  | Invariant | Rules | Refusal | Error codes |
  |---|---|---|---|
  | `share` | BR-03 | 422 | `share-format`, `share-not-positive`, `share-above-hundred` |
  | `line-share` | BR-02, FR-09 | 422 | `line-share-missing`, `qs-line-share-given` |
  | `batch-size` | BR-17 | 422 | `batch-size-format`, `batch-size-below-minimum`, `batch-size-above-maximum` |
  | `limit-form` | FR-28 | 422 | `limit-value-missing`, `limit-condition-missing`, `limit-value-not-allowed`, `limit-condition-not-allowed` |
  | `verification-date` | FR-28 | 422 | `verification-date-in-future` |
  | `decision-comment` | FR-15 | 422 | `decision-comment-missing` |
  | `formula-total` | BR-01, FR-12 | 409 | `total-missing`, `total-excess`, `total-overflow` |
  | `qs-line` | BR-02, FR-09 | 409 | `qs-line-second`, `qs-line-not-water` |
  | `phase-letters` | BR-13, FR-07 | 409 | `phase-limit-reached` |
  | `raw-material-once-per-phase` | BR-24, FR-08 | 409 | `raw-material-twice-in-phase` |
  | `formula-number-unique` | BR-12, FR-06 | 409 | `formula-number-taken` |

- **FR-002**: The contract MUST name each request invariant in `x-invariants` on the schema or property that enforces it: `share` on the positive share, `line-share` on the formula line input, `batch-size` on the batch size, `limit-form` on the limit form, `verification-date` on the limit input's verification date, `decision-comment` on the deviation decision input.
- **FR-003**: The contract MUST name each state invariant in `x-invariants` on the operations that refuse it: `formula-total` on submitting a version; `qs-line` and `raw-material-once-per-phase` on adding and changing a formula line; `phase-letters` on adding a phase; `formula-number-unique` on creating a formula and copying a version into a new formula.
- **FR-004**: The contract MUST say how an invariant's refusal answers: 422 with one `errors[]` entry per invalid field whose `code` is the vector's error code for a request invariant; 409 with the vector's error code in the problem's `code` for a state invariant.
- **FR-005**: The contract MUST move to version 0.3.2 with a "Changes from 0.3.1" note that lists the invariants and states that no operation, schema shape or response changes.
- **FR-006**: The vector check of the product's CI (`Contract`) MUST pass, and the backend's test suite MUST pass with every vector reported as waiting for its planned operation.
- **FR-007**: The spec MUST record, for the stories US-10 to US-14, that each story adds the registry entry of every invariant its operations reach, makes its cases pass, and tests in its endpoint tests that a refusal carries the vector's code (`errors[].code` for 422, the problem's `code` for 409), because the behaviour gate does not check 409 codes.
- **FR-008**: The product MUST carry `tests/vectors/README.md`, core's description of the vector format and its life cycle, unchanged from core v0.3.4.
- **FR-009**: The roadmap MUST record T-11 as done and T-09 in progress, and move the prototype's registry and vector runner to T-08 (after T-09).

### Key Entities

- **Invariant**: a business rule that maps an input to valid or invalid, named in kebab-case; cites the BR or FR it implements.
- **Vector file**: one invariant's cases (`name`, `input`, `valid`, `errorCode`), the shared memory of the rule for the prototype and the backend.
- **Error code**: a stable kebab-case code of one broken condition, never a message; the client maps it to the text a user reads.
- **x-invariants**: the contract's list of the invariants a schema, property or operation enforces.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 11 of 11 agreed invariants have a vector file, and 11 of 11 are named in the contract; the vector check reports no mismatch.
- **SC-002**: Every error code of FR-001 (22 codes) appears in at least one invalid case, and every invalid case names one of them.
- **SC-003**: Each of the 5 backend stories can find, for every operation it builds, the invariants it enforces and the expected answer (status and code) in the contract alone, without asking the product owner.
- **SC-004**: All product CI jobs pass on the pull request, with no failing backend test.

## Assumptions

- Water is the raw material whose ingredient's INCI name is "Aqua" (BR-02, BR-15; the prototype's `isWater`, compared without case and surrounding spaces).
- The total compares in thousandths of a percent; ±0.01 % is ±10 thousandths (the prototype's `TOLERANCE`).
- A phase is added at the first free letter up to E, and only an empty phase that is not the last may be removed (the prototype's behaviour, BR-13); only the refusal of a sixth phase is an invariant here.
- The input of a state invariant is the part of the stored state the rule reads plus the request (for example the version's lines and the new line), so a vector needs no database.
- Out of scope: the prototype's registry and runner (T-08), building operations and API registry entries (US-10 to US-14), Bug #41 and the deferred findings of #87.

## Sources *(mandatory)*

| Source | Reference | Used for |
|---|---|---|
| #82 | issue body, 2026-12-09 | scope, candidate rules, acceptance |
| #79 | E4 epic grilling P2 | T-09 after T-10; each story passes its vectors |
| #60 | G1 | vectors moved from T-07 to E4 |
| T-09 | `docs/roadmap.md` (E4) | the roadmap item; T-08's new scope |
| BR-01, BR-02, BR-03, BR-12, BR-13, BR-17, BR-24 | `docs/domain-model.md` | the rules of the vectors |
| BR-05, BR-21, BR-26 | `docs/domain-model.md` | why BR-05 and BR-21 get none; a discarded number stays taken |
| FR-06, FR-07, FR-08, FR-09, FR-12, FR-15, FR-17, FR-28 | `docs/requirements/requirements.md` | the requirements the vectors implement |
| FR-29 (core) | core v0.3.4 `docs/requirements/requirements.md`, `docs/tech.md` "Invariant vectors" | the vector format, the runners, `x-invariants` |
| core #395, core #403 | core v0.3.4 `stacks/fastapi` (`api/tests/vectors.py`, `api/tests/contract/conftest.py`) | planned vectors wait; gate 3 accepts a 422 only for a body's invariant |
| `contracts/openapi.yaml` | 0.3.1 | the schemas and operations that enforce each rule |
| `web/src/domain/` | `composition.ts`, `batch.ts`, `ingredient.ts`, `approval.ts`, `formula.ts` at `eafdb89` | the prototype's checks the cases follow |
