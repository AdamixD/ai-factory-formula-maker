# Feature Specification: The backend's deferred review findings before P5

**Feature Branch**: `refactor/98-api-review-findings`

**Created**: 2026-12-12

**Status**: Draft

**Input**: "Close the deferred review findings that block the P4 → P5 stage move (gate `deferred-findings`, core ADR-0054): in the backend (`api/`), #98 R2-4, R2-5 and R2-6 (US-12's review) and #87 R2-2 (T-11's review). No behaviour, contract or data model changes."

## Clarifications

### Technical decisions of this spec

Settled from the findings themselves; none changes what a user may do, what the API answers or what the database holds.

- #98 R2-4: the three status codes read from the database (formula status, version event type, deviation status) are typed by checking them against the canon's codes (a Pydantic `TypeAdapter` per Literal type in `app/formulas/schemas.py`) instead of `cast(Any, …)`. The Literal types keep their inline enums, so the exported OpenAPI does not change (gate 1).
- #98 R2-5: creating a formula reads only the number it tests (`repository.numbers_equal_to`), and the rule `rules.number_taken` keeps deciding on it, so the invariant `formula-number-unique` keeps one rule for the endpoint and the vector registry.
- #98 R2-6: `NamedDecimal` reuses its parent's serialiser, and its JSON-schema hook says why it hands the schema back to Pydantic.
- #87 R2-2: the persona test also checks that the stack personas `viewer` and `service` hold no formula-maker role, as its docstring says.
- #98 R2-1 to R2-3 were fixed by PR #110 (the issue's Resolutions table). #87 R2-1 (a refining ADR) and R2-3 (task order in a merged spec) are resolved outside this change.

## User Scenarios & Testing *(mandatory)*

The readers are the maintainers of the backend; users see no change.

### User Story 1 - The backend's code says what it does (Priority: P1)

A maintainer reads typed status codes, a number check that reads one number, a decimal type that reuses its parent, and a persona test that checks what its docstring promises.

**Why this priority**: the findings block the P5 gate (`deferred-findings`).

**Independent Test**: `uv run mypy`, `uv run pytest`, `uv run python -m scripts.gates all` pass with the change; the exported OpenAPI is unchanged.

**Acceptance Scenarios**:

1. **Given** a formula read from the database, **When** its status, a version event or a deviation goes into the response, **Then** the value is checked against the canon's codes and typed without `cast`.
2. **Given** a new formula, **When** its number is tested, **Then** only rows with that number are read and a taken number is refused with `formula-number-taken` as before.
3. **Given** the local identity provider's personas, **When** the persona test runs, **Then** it fails if `viewer` or `service` gains a formula-maker role.

### Edge Cases

- A status code in the database outside the canon's codes cannot exist (CHECK constraints); the type check would raise instead of answering a value the canon does not allow.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: The formula, version event and deviation status codes MUST be typed by validation against the canon's codes, with no `cast(Any, …)` (#98 R2-4).
- **FR-002**: Creating a formula MUST read only the formula numbers equal to the requested one (#98 R2-5).
- **FR-003**: `NamedDecimal` MUST take its serialiser from `DecimalString` and comment its JSON-schema hook (#98 R2-6).
- **FR-004**: The persona test MUST assert that the stack personas hold no formula-maker role (#87 R2-2).
- **FR-005**: The exported OpenAPI, the database schema and every response MUST stay as they are.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: lint, mypy strict, import-linter, the full pytest suite, the database checks and the contract gates pass.
- **SC-002**: #98 and #87 R2-2 have a resolution "fixed" naming this pull request.

## Assumptions

- The findings' wording is the scope; nothing else in `api/` changes.

## Sources *(mandatory)*

| Source | Used for |
|---|---|
| #98 (deferred review findings of #97, US-12), R2-4–R2-6 | the backend findings |
| #87 (deferred review findings of #81, T-11), R2-2 | the persona test |
| specs/097-formula-composition-backend/review.md round 2; specs/081-fastapi-stack/review.md round 2 | where the findings were raised |
| core ADR-0054 (deferred findings before the next stage move) | why now |
| docs/roadmap.md stage gate P5 | the gate `deferred-findings` |
