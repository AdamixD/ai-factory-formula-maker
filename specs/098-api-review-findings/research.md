# Research: The backend's deferred review findings before P5

## R1 – Typing the status codes read from the database (#98 R2-4)

- **Decision**: a Pydantic `TypeAdapter` per Literal type (`FORMULA_STATUS`, `DEVIATION_STATUS`, `EVENT_TYPE` in `app/formulas/schemas.py`); the service passes each stored code through `validate_python`.
- **Rationale**: the value is checked against the canon's codes at run time and typed for mypy; the Literal types keep their inline enums, so the exported OpenAPI is unchanged.
- **Alternatives considered**: `StrEnum`s like `VersionStatus` – a named enum could change the exported schema (a component of its own) and the contract; `Mapped[Literal[…]]` on the models – the models mirror `schema.sql` and are compared with the migrations, so they keep `str`.

## R2 – Testing one formula number (#98 R2-5)

- **Decision**: `repository.numbers_equal_to(session, formula_num)` reads the rows with that number; `rules.number_taken` keeps deciding.
- **Rationale**: the invariant `formula-number-unique` keeps one rule for the endpoint and the vector registry (`app/invariants.py`); the unique key `ak1_formula` still guards a race.
- **Alternatives considered**: an `EXISTS` returning a boolean – it would move the decision out of the rule the registry wraps.

## R3 – `NamedDecimal`'s serialiser and JSON-schema hook (#98 R2-6)

- **Decision**: take the serialiser from the parent's core schema (`parent["serialization"]`, failing loudly if absent) and comment why the JSON-schema hook hands the schema back to Pydantic.
- **Rationale**: one serialiser for every decimal string; the comment says the hook undoes the parent's forced bare schema so the name and description survive.
- **Alternatives considered**: a shared serialiser function in `app/core/decimals.py` – a core-managed file.
