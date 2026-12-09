# Research: Invariant vectors with x-invariants in the contract

Facts from core v0.3.4 (the lock's tag) and the product at `eafdb89`. Every product decision is in
the spec's Clarifications; these are the technical ones.

## R1 – Where a state invariant is named

- **Decision**: a request invariant is named on the schema or property that enforces it; a state
  invariant (`formula-total`, `qs-line`, `phase-letters`, `raw-material-once-per-phase`,
  `formula-number-unique`) on each operation that refuses it, next to its `x-fr`.
- **Rationale**: core's contract rules name "the schema or property that enforces an invariant",
  but no request schema enforces a rule over stored state, and `submitFormulaVersion` has no request
  body. Core #403 (`api/tests/contract/conftest.py`, `declared_invariants`) reads `x-invariants`
  only under the operation's request body: naming a state rule there would let gate 3 accept a 422
  where the contract promises 409. On the operation, `check_vectors.py` still finds the name (it
  reads every `x-invariants` line), the `fastapi` runner still sees the invariant as reached only
  through planned operations (`api/tests/vectors.py`, `planned_invariants` walks whole operations),
  and gate 1 ignores it as it ignores `x-fr`.
- **Alternatives**: on the request body schema (`FormulaLineInput`, `FormulaInput`, `PhaseInput`) –
  rejected: widens gate 3 to a 422 and `PhaseInput` holds only a description; on the response
  schema `Total` for `formula-total` – rejected: a response does not refuse anything, and the
  other four have no such schema; on the shared `Conflict` response – rejected: one response for
  every 409 of the contract.

## R2 – How a 409 carries its code

- **Decision**: the problem's top-level `code` (already in core's `Problem`, `string | null`) holds
  the vector's error code; `errors` stays empty or null, `detail` says why in words. The contract's
  description and the `Conflict` response say so.
- **Rationale**: a state refusal has no invalid field to point at, so it has no `errors[]` entry;
  core's `Problem` has `code` for exactly this. Core v0.3.4's gate 3 accepts a declared 409 for valid
  data without reading it (schemathesis 4.35.0, `positive_data_acceptance` expects `409` and
  classifies it as a conflict), so each story's endpoint tests check the code (spec FR-007); the
  core candidate "gate 3: tie a 409 problem `code` to the request's `x-invariants` vectors" goes into
  the handoff.
- **Alternatives**: one `errors[]` entry with pointer `""` – rejected: core reserves that form for a
  body that is not JSON (`json_invalid`).

## R3 – Input shapes

- **Decision**: a field rule takes the field's value (`share`, `batch-size`: the decimal string); a
  rule across fields of one request takes the whole request body in the contract's names
  (`line-share`: `FormulaLineInput`; `limit-form`: `LimitForm`; `decision-comment`:
  `DeviationDecisionInput`), as core's golden `large-share-note` takes `ItemCreate`; a state rule
  takes the stored facts it reads plus the change, in the contract's property names
  (`formula-total`: the version's lines; `qs-line`, `raw-material-once-per-phase`: the version's
  lines after the change; `phase-letters`: the letters of the version's phases;
  `formula-number-unique`: the number and the formulas that hold numbers). `verification-date`
  takes the date and `today`, so no case depends on the day it runs.
- **Rationale**: the registry entry of each story then wraps the type or function the API itself
  uses with no adapter (`pydantic_check(TypeAdapter(FormulaLineInput), …)`, or a service function
  over plain values); T-08's prototype registry wraps its aligned Zod schemas the same way. Phase
  letters are lower case (`PhaseLetter` of the contract).
- **Alternatives**: the prototype's shapes (`share` as a number, `rawMaterial.code`, capital
  letters) – rejected: T-08 replaces them, and the backend never sees them.

## R4 – Classifying a share and a batch size

- **Decision**: `share`: a value that is not a decimal string with at most three decimals (four
  decimals, letters, a sign, a JSON number) is `share-format`; a well-formed value equal to 0 is
  `share-not-positive`; above 100 is `share-above-hundred`. `batch-size` the same with one decimal:
  `batch-size-format`, below 1 g `batch-size-below-minimum`, above 1 000 000 g
  `batch-size-above-maximum`.
- **Rationale**: one condition per invalid case (core format): "100.5" is well formed and only too
  large. The contract's patterns (`PositiveSharePercent`, `BatchSize`) encode all three conditions
  in one regular expression, so a schema-level 422 is already correct; the codes tell the client
  which message to show. Core's golden `share.json` uses `share-type` for a JSON number; the product
  owner agreed three codes (Q1), so a JSON number is a format error here.
- **Alternatives**: a fourth code `share-type` – rejected: not agreed, and the user never types a
  JSON number.

## R5 – The total

- **Decision**: in thousandths of a percent; without a q.s. line the total is the sum of the lines,
  valid within 100 000 ± 10, below `total-missing`, above `total-excess`; with a q.s. line the
  lines other than q.s. up to 100 % give a total of exactly 100 % (valid, the q.s. share may be 0),
  above 100 % `total-overflow`.
- **Rationale**: the prototype's `totalOf` and `submissionRefusal` (`web/src/domain/composition.ts`,
  `approval.ts`) and the contract's `Total.status` (`within`, `missing`, `excess`, `overflow`);
  BR-01's ±0.01 %, FR-09's q.s. line.

## R6 – Water, blank texts, taken numbers

- **Decision**: water is a line whose ingredient's INCI name is `Aqua`, compared without case and
  surrounding spaces (the prototype's `isWater`; BR-02, BR-15). A condition or a rejection comment
  of spaces only counts as missing (`limit-condition-missing`, `decision-comment-missing`): the
  schema's `minLength: 1` lets it through, so the invariant decides. A number is taken when any
  formula holds it, a discarded one included (BR-12, BR-26).
- **Rationale**: the prototype trims these texts (`ingredient.ts`, `approval.ts`), and a blank
  comment explains nothing to the author (FR-15).

## R7 – The API registry, the README and the living docs

- **Decision**: no entry in `api/app/invariants.py`; `tests/vectors/README.md` from core v0.3.4's
  common template, unchanged; `docs/structure.md` names `tests/vectors/` in the product tree. The
  stack sections of `docs/tech.md` and `docs/structure.md` already describe the runner, planned
  vectors and gate 3 (core v0.3.4) and stay.
- **Rationale**: every operation is planned (T-11), so the runner reports the eleven files as
  waiting (core #395); an entry now would have no API type to wrap. The product was made before core
  shipped the README.
