# Research: Formulas, versions and variants with the draft composition, on the backend

Decisions of the plan that the spec leaves to the implementation. Each: decision, rationale,
alternatives considered.

## R1. Two slices: `formulas` and `compositions`

- **Decision**: `api/app/formulas/` builds the formula operations of the canon's tag `formulas`
  (`listFormulas`, `createFormula`, `getFormula`, `startVariant`, `updateFormulaVersion`);
  `api/app/compositions/` builds the tag `compositions` (`getComposition`, the phases and the
  lines). Each has router, service, repository and schemas (core `af-fastapi`, the layers
  contract of `api/pyproject.toml`). The models of every table stay in `app/formulas/models.py`
  (US-10). The rules without a database (total, q.s., limit check, next letter, next phase, the
  invariants of T-09) live in `app/compositions/rules.py` and `app/formulas/rules.py`, which the
  services and the invariant registry both call.
- **Rationale**: one slice per tag keeps each service at one concern; the registry may import
  only schemas and rules (`app.invariants` contract).
- **Alternatives**: one slice `formulas` with every operation (a service of thirteen operations).

## R2. The total, the q.s. share and the ingredient totals

- **Decision**: shares are `Decimal`s with three places; the total is computed exactly (no
  floats): the sum of the lines other than q.s.; with a q.s. line, within (100 %) and the q.s.
  share 100 % minus the others, or overflow (q.s. share none, difference = others − 100) when the
  others exceed 100 %; without one, within when |sum − 100| ≤ 0.010, else missing or excess, the
  difference |sum − 100| (prototype `totalOf`, BR-01, BR-02). Ingredient totals reuse US-10's
  `app.compliance.rules.ingredient_totals` (each line weighted by the raw material's composition
  share, q.s. with its computed share, 0 on overflow, rounded to thousandths), so the limit check
  and the compliance flag sum the same way.
- **Rationale**: one rule for the check and the flag; the prototype's thousandths are exact
  decimals here.
- **Alternatives**: a second total rule in `compositions` (two sums that could drift).

## R3. The limit check

- **Decision**: per ingredient of the lines: the current limits of the version's product type,
  `effective_limit` of US-10 (`app/ingredients/limits.py`); exceeded = the legal numeric limit
  when the total is above it, otherwise the effective numeric limit when above it (kind of that
  limit), with the excess; warning `missing` when the effective state is missing, `text` when the
  product type has a text condition (even with a number, FR-29), none when only not restricted.
  Order: legal excess, internal excess, warning, the rest, then total descending, then INCI name
  (case-insensitive) (prototype `checkLimits`, `severityOf`).
- **Rationale**: equal to the accepted prototype (SC-003).

## R4. Water

- **Decision**: a raw material is water when its composition is one ingredient whose INCI name,
  trimmed and lower-cased, is `aqua` (BR-02, BR-15; prototype `isWater`). The rule
  `qs_refusal(lines)` over (INCI name, q.s.) pairs gives `qs-line-not-water` for a q.s. line that
  is not water and `qs-line-second` for a second q.s. line, checked in that order; the service
  runs it over the version's lines as they would be after the change.
- **Rationale**: one rule for the vector and the endpoint; checking the lines after the change
  covers add, change and a move between phases alike.

## R5. Who changes a draft, and in which order the checks run

- **Decision**: `app/authz.py` gets its first rule: the action `change-draft` on a
  `DraftAuthor(subject)` is allowed only when the principal's subject is the author's
  (Q1, BR-09). A change runs: 404 (unknown or discarded resource) → 403 (not the author) → 409
  `version-not-draft` → the change's own refusals. A version of another state than draft is
  checked after the author, so nobody but the author learns more than 403.
- **Rationale**: per-object rules belong in `authz.py` (core ADR-0045); the order mirrors the
  canon's responses (who first, then state).
- **Alternatives**: a check inside the service (the template's `authorize` would stay unused).

## R6. Concurrency

- **Decision**: every change of a draft locks its `formula_version` row (`FOR UPDATE`) before it
  reads the lines; `startVariant` locks the `formula` row, so two variants of one formula get two
  letters; `createFormula` relies on the alternate key `ak1_formula` (unique violation →
  409 `formula-number-taken`). A raw material deleted meanwhile fails the line's foreign key
  `fk_raw_material_formula_line` (pg8000 raises SQLSTATE 23503 as `ProgrammingError`, US-11 handoff)
  → 409 `raw-material-unknown`; the raw material's row is read `FOR KEY SHARE` before its status is
  checked, so a concurrent status change waits (US-11 R5).
- **Rationale**: drafts are edited by one author, but two tabs or a retry must not lose a line
  or break BR-24 by a race.

## R7. Line positions

- **Decision**: `position_seq_num` orders the lines of a phase; a new or moved-in line gets the
  phase's highest position + 1; a move swaps the positions of the line and its neighbour; a
  removal leaves a gap (the order is unchanged). Moving past an end changes nothing and records
  nothing (Q6).
- **Rationale**: no renumbering on removal; the model has no key on the position.

## R8. Versions, letters and events

- **Decision**: a new formula's version is 1 A. A variant's number is the open variants' number,
  otherwise the highest approved or superseded number + 1, otherwise 1; its letter the one after
  the highest letter ever used for that number (any state, discarded included), refusing after Z
  (prototype `nextVariant`, BR-10). The author is the version's first editor
  (`formula_version_editor`, `first_edit_ts` = creation). History: `created` performed by the
  author at creation, `related_formula_version_key` = the source for a variant. Every change of
  a draft sets `last_change_ts` to the transaction's time; the version's audit columns record who
  (core audit session).
- **Rationale**: the prototype's rules (FR-32) and the history of the canon's `VersionEvent`.

## R9. The reads and the marketing view

- **Decision**: `listFormulas` reads every formula with status `in_use`, its versions, editors,
  pending deviations and the compliance flags of the versions in force (US-10's
  `ComplianceService.flags`), in a fixed number of queries; summaries follow prototype
  `summaryOf` (product type of the version in force, else of the open variant changed last, else of
  the newest version; `lastChangeTs` of the open variant changed last, else the approval).
  `getFormula` builds every version with its editors, deviations, acknowledgements and history,
  newest first (number descending, then letter descending). A caller without `Formula.Reader`
  (read from the principal's roles) gets `visibleVersions` of the prototype: only approved and
  superseded versions, letter null, editors, deviations and acknowledgements empty, the history
  only the approval without acknowledged names, discard data and the source of a variant null; summaries with `inProgress`,
  `author` null and `deviationPending` false; formulas without such a version are not listed and
  answer 404.
- **Rationale**: Q9 and its note; the test asserts the whole answer of a marketing caller.

## R10. Named components in the canon

- **Decision**: the objects the canon nests inline in schemas the backend emits become named
  components of the same shape, as US-10 (R13) and US-11 did: `FormulaSummary.current` →
  `FormulaInForce`, `FormulaSummary.inProgress` → `FormulaInProgress`, `Formula.copiedFrom` →
  `FormulaCopySource`, `VersionEvent.relatedFormulaVersion` → `RelatedFormulaVersion`,
  `IngredientCheck.exceeded` → `ExceededLimit`. Contract 0.3.5 lists them in "Changes from
  0.3.4".
- **Rationale**: Pydantic emits each nested model as a component and gate 1 compares components by
  name; the shape is unchanged.

## R11. Invariants

- **Decision**: registry entries (`app/invariants.py`): `formula-number-unique` (a rule over the
  vector's number and formulas; the service applies it to the formulas holding the number),
  `formula-name` (new: `FormulaName` type, `formula-name-blank`), `phase-letters` (next free
  letter of the letters), `line-share` (`FormulaLineInput` with a model validator, the error at
  `lineSharePct`), `qs-line` (R4), `raw-material-once-per-phase` (the lines' (phase, raw material)
  pairs). Vector `formula-name.json` is new, its cases at least: a name, a name with outer spaces,
  a blank name.
- **Rationale**: core FR-29: the registry wraps what the API uses.

## R12. Refusal codes (409 unless said)

`formula-number-taken`, `version-not-draft`, `raw-material-inactive`, `raw-material-unknown`,
`qs-line-not-water`, `qs-line-second`, `phase-limit-reached`, `phase-not-empty`, `phase-last`,
`phase-unknown`, `raw-material-twice-in-phase`, `variant-source-invalid`, `variant-letters-used`;
403 `forbidden` for the author rule; 404 `formula-not-found`, `formula-version-not-found`,
`phase-not-found`, `formula-line-not-found`; 422 `formula-name-blank`, `line-share-missing`,
`qs-line-share-given` at their fields.
