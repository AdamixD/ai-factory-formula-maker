# Research: Submit, withdraw, approve and return a version with deviations; take over, discard and copy, on the backend

The decisions of this plan. The spec's Clarifications hold the product owner's answers; these
are the technical decisions that build on them. They take their precedents from US-10
(`specs/090-…`), US-11 (`specs/094-…`) and US-12 (`specs/097-…`), and from core v0.4.1:
`af-fastapi`, and `af-derive-model`'s contract rules on `x-preconditions` (core #486).

## R1 – One slice for the canon tag `approval`

- **Decision**: a new slice `api/app/approvals/` holds all nine operations of the tag
  `approval`: copy as well as the approval steps. Its parts:
  - `rules.py`: the decisions without a database;
  - `repository.py`;
  - `service.py`;
  - `schemas.py`;
  - `router.py`.

  The router is included in `app/routes.py`. The answers reuse US-12's readers:
  `FormulaService.versions_of` gives `VersionChanged` and the request's 201, and
  `FormulaService.formula_of` gives discard and copy, so a version reads the same in every answer.
- **Rationale**: one slice per canon tag is US-12's R1. The models stay in
  `app/formulas/models.py` (US-10).
- **Alternatives**:
  - put the steps into `app/formulas/` – rejected: the service would grow past 1 000 lines and
    mix two tags;
  - one slice per step group – rejected: the steps share the state machine and the four-eyes
    rule.

## R2 – Order of the checks

- **Decision**: every step does the same things in this order:
  1. ensures the caller's account (`AccountService.ensure`);
  2. locks the rows it changes (R6);
  3. checks, in US-12's order (its R5): 404 (the object), 403 (the per-object rule of
     `app/authz.py`), 409 (the state, then the step's own preconditions in the order the spec
     lists them).

  Per step:
  - **submit, withdraw**: 403 when the caller is not the author. Then 409:
    - `version-not-draft` or `version-not-submitted`;
    - for submit, the vector `formula-total`'s code from US-12's `total_of`.
  - **return, approve**: 403 when the caller is among the editors (four eyes). Then 409:
    - `version-not-submitted`;
    - for approve, `limit-exceeded`, then `warning-not-acknowledged`, then `acknowledgement-unknown`
      for an id that is not a warning (T7, R5).
  - **requestDeviation**: 403 when the caller is not the author. Then 409, in this order:
    - `version-not-open`;
    - `ingredient-not-in-version`;
    - `deviation-legal-limit`;
    - `deviation-not-needed`;
    - `deviation-pending`.
  - **decideDeviation**: 404 when the deviation is unknown. 403 when the caller is among the
    version's editors. Then 409:
    - `version-not-open`;
    - `deviation-not-requested`.
  - **takeOver**: 409 `version-not-draft`, then `version-own`. It has no per-object 403.
  - **discard**: 403 when the caller is not the author, then 409 `version-not-draft`.
  - **copy**: 409 `version-discarded`, then `formula-number-taken`.
- **Rationale**: a caller learns about the object's state only if they may act on it. This is the
  order US-12 already uses for the composition.
- **Alternatives**: the prototype's mock checks the state before the author for discard. That
  difference is only visible to someone who may not discard anyway, and the backend keeps one
  order.

## R3 – Per-object rules in `app/authz.py`

- **Decision**: `app/authz.py` gets two actions next to US-12's `change-draft`:
  - `author-step` on `DraftAuthor`, for submit, withdraw, requestDeviation and discard. Only the
    version's current author may take it.
  - `four-eyes` on a new `VersionEditors(subjects: frozenset[str])`, for approve, return and
    decideDeviation. The caller's subject must not be among the editors (BR-09).

  Each action gets unit tests in `tests/test_authz.py`.
- **Rationale**: the template's single `authorize()` decides per object, deny by default
  (ADR-0045).
- **Alternatives**: reuse `change-draft` for the author steps – rejected: its name and docstring
  are about changing the composition, and the actions are counted separately in the review.

## R4 – Editors and four eyes

- **Decision**: the version's editors are the rows of `formula_version_editor` (US-12 writes the
  author's row). A take-over adds the taker; the previous author keeps their row. The four-eyes
  check compares the caller's account with these rows: a reviewer or decider whose account is
  among them gets 403, whatever roles they hold.
- **Rationale**: BR-09 and spec Assumptions. The table exists since US-10.

## R5 – Approval

- **Decision**: approval reads the version's limit check with US-12's
  `compositions.service.checks_of`, the same rule as the read. Then:
  - **Refusal**: it refuses with `limit-exceeded` when a check exceeds a legal limit, or exceeds
    an internal limit without a deviation of status `accepted` whose total is at least the
    current total. Re-checking the total guards a lapse that a path not yet known to this story
    would miss.
  - **Warnings**: the checks with a warning (missing, text) must all be in
    `acknowledgedIngredientIds`. The ids are compared with the ingredients' public identifiers.
    An id that is no warning gives 409 `acknowledgement-unknown` (below).
  - **Writes**, in one transaction:
    - `applied_limit` per check, from the check's effective limit: state, value and kind, and the
      legal and internal conditions;
    - `warning_acknowledgement` per warning;
    - the version `approved` with approver and date;
    - the formula's previous `approved` version `superseded`, with history `superseded` naming
      the new one;
    - every other version of the formula with status draft or submitted `not_selected`, with
      `not_selected` naming the approved one;
    - their `requested` deviations `expired`, with `deviation_expired` and the ingredient and
      total;
    - the `approved` entry.
- **Rationale**: FR-13, FR-14, FR-29, BR-16, BR-25. The prototype writes the same entries
  (`web/src/mocks/handlers/approval.ts`).
- **An unknown acknowledgement is a 409**: the spec's T7 asked for a 422. But core #403 wants
  every 422 for a schema-valid body to carry a vector's code, and whether an id is a warning
  depends on stored state, which no vector over the request can express. The contract rules give
  such a refusal 409 with a code in `x-preconditions`, so it is 409 `acknowledgement-unknown`. The
  spec's FR-005 and Story 2 scenario 6 say so, and the PO proxy accepted the change after review round 1 (spec Clarifications).

## R6 – Locks and concurrency

- **Decision**: approval locks the formula row (`FOR UPDATE`) and then every version of the
  formula, by key. The other steps lock the one version row they change, as US-12 does, and
  discard also locks the formula first.
  - Two approvals of variants of one formula run one after the other. The second finds its
    variant `not_selected` and answers 409 `version-not-submitted` (T6).
  - A composition change waits for an approval of its formula only through the version row. No
    step locks the version before the formula, so there is no cycle.
- **Alternatives**: a serialisable transaction – rejected: retries in every step for a rare race.

## R7 – Lapse of an accepted deviation is stored

- **Decision**: `approvals.repository.lapse(session, version_key, totals | None)` sets accepted
  deviations to `lapsed`:
  - with `totals`, those whose ingredient's total is now above the deviation's total;
  - with `None`, all of them (a product type change).

  Two callers in US-12's code use it:
  - `CompositionService.finish`, with the totals of `compliance.rules.ingredient_totals` after the
    change;
  - `FormulaService.update_version`, when the product type changes.

  A lapse writes no history entry (Q4) and never goes back. A later fall changes nothing.
- **Rationale**: T4, Q2. A repository function keeps the imports one-way:
  `compositions.service → approvals.repository` and `formulas.service → approvals.repository`. The
  approvals service imports the formulas service and the compositions service, and neither of
  them imports it.

## R8 – Deviation request and decision

- **Decision**:
  - **Request**: reads the version's checks (R5). It refuses an ingredient with no check
    (`ingredient-not-in-version`), a legal excess (`deviation-legal-limit`), a check without an
    internal excess (`deviation-not-needed`) and an existing `requested` deviation for it
    (`deviation-pending`). It records the deviation `requested` with the current total, the
    trimmed justification, the requester and now, plus the history entry
    `deviation_requested`.
  - **Acceptance**: stores the ingredient's total at that moment, 0 when the ingredient left the
    version (the prototype's "covers the total at acceptance"), with `deviation_accepted`.
  - **Rejection**: stores the trimmed comment, with `deviation_rejected` and the comment.

  The version's state does not change. The answer is the version (`VersionChanged`; 201 for the
  request).
- **Rationale**: FR-15, BR-07, spec 020 FR-010, prototype `approval.ts`.

## R9 – Take-over, discard, copy

- **Decision**:
  - **Take-over**: the author becomes the caller, the caller joins the editors, the version's
    last change is now, and the history gets `taken_over` with `previous_author`. Pending
    deviations stay.
  - **Discard**: deletes the version's lines, phases and deviations. Its acknowledgements and
    applied limits are none for a draft. It then sets `discarded`, `discarded_by`, `discard_ts`
    and the last change, and records `discarded`. When every other version of the formula is
    `discarded` (prototype `discardsFormula`), the formula becomes `discarded` with a
    `reserved_formula_num` row (who, when). The answer is the formula as `formula_of` reads it,
    with its status, read directly since `getFormula` answers 404 for a discarded formula.
  - **Copy**: checks the number like `createFormula`, through the same function, then creates the
    formula with `source_formula_version_key`. It creates draft v1 A with the body's product type
    (the canon's `FormulaInput` requires it, and the prototype's mock takes it from the body, the
    client proposing the source's type) and copies the source's phases and lines with US-12's
    `repository.copy_composition`. Its history entry is `copied`, naming the source, without a
    `created` entry (as the mock does). A discarded source → `version-discarded`.
- **Rationale**: FR-22, FR-23, FR-35, BR-12, BR-26, the prototype's `drafts.ts`. The spec's FR-013
  and Story 5 say "the source's product type". They are corrected to "the product type of the
  request (the client proposes the source's)", because the canon's body requires it.
- **The last change**: take-over and discard move the version's last change, as the prototype
  does. The spec's Assumption is corrected to say so.

## R10 – The reserved number's detail (Q3)

- **Decision**: one function `number_taken(session, number)` in the formulas service answers the
  409 `formula-number-taken`. Its `detail` names the discard when the formula holding the number
  is discarded: "The number KN-09 is reserved: its formula was discarded on 2026-12-11 by Kamil
  Duda." `createFormula` and `copyFormulaVersion` both use it.
- **Rationale**: Q3. One code; the screen's wording waits for T-12.

## R11 – The contract (0.4.0, `x-preconditions`, invariants)

- **Decision**:
  - Remove `x-planned` from the nine operations.
  - Add `x-preconditions` to each, with the codes of R2 (approve also `acknowledgement-unknown`,
    R5). Name its 409 codes in each description, as US-12 did.
  - Add `x-preconditions` to every operation already built that answers a 409 over stored state
    (#98 R2-1), each with the codes it answers today:
    - `startVariant`: `formula-not-found` is a 404, so only `variant-source-invalid` and
      `variant-letters-used`;
    - `updateFormulaVersion`: `version-not-draft`;
    - `addPhase`: `version-not-draft` (its `phase-limit-reached` is the vector `phase-letters`'s);
    - `updatePhase`, `deleteFormulaLine`, `moveFormulaLine`: `version-not-draft`;
    - `deletePhase`: `version-not-draft`, `phase-not-empty`, `phase-last`;
    - `addFormulaLine`, `updateFormulaLine`: `version-not-draft`, `phase-unknown`,
      `raw-material-unknown`, `raw-material-inactive`;
    - `createRawMaterial`: `ingredient-unknown`;
    - `updateRawMaterial`: `ingredient-unknown`, `raw-material-composition-locked`;
    - `deleteRawMaterial`: `raw-material-in-use`;
    - `createIngredient`: `ingredient-name-taken`;
    - `renameIngredient`: `ingredient-in-use`, `ingredient-name-taken`;
    - `deleteIngredient`: `ingredient-in-use`;
    - and any other 409 code the code base raises on a built operation. The implementation lists
      them from `DomainError` codes and the gate binds them.
  - Add the invariant `approval-text` (R12) on `CommentInput.commentDesc` and
    `DeviationInput.justificationDesc`.
  - `info.version` becomes 0.4.0, with a "Changes from 0.3.5" section in `info.description`.
- **Rationale**: T1, T2, #98 R2-1. The contract rules list a new `x-preconditions` code for a
  refusal the operation did not answer as breaking, and an `x-preconditions` code the operation
  already answered as a patch. The nine operations had no backend, so the pull request carries
  `Not breaking:` (T2).

## R12 – A new invariant `approval-text`

- **Decision**: a return's comment and a deviation's justification are stored without outer
  whitespace. A text of whitespace only is refused with 422 `approval-text-blank` at its field.
  This is the vector `tests/vectors/approval-text.json`, a type `ApprovalText` with US-11's
  `not_blank`, and its registry entry. The rejection comment of `decideDeviation` stays with
  `decision-comment`, whose vector already refuses whitespace. An accepted decision's comment of
  whitespace only is stored as none.
- **Rationale**: the spec's Story 2 scenario 8 ("a return … with spaces only → 422"), the database
  checks (1–500 characters after trimming), and core #403 (a 422 for a schema-valid body carries a
  vector's code). These are the same pattern as US-11's `raw-material-text` and US-12's
  `formula-name`.

## R13 – The registry

- **Decision**: three new entries.
  - `formula-total`: the vector's lines through US-12's `compositions.rules.total_of`, with the
    status mapped to `total-missing`, `total-excess` and `total-overflow`; the submit step uses
    the same mapping.
  - `decision-comment`: `pydantic_check` on `DeviationDecisionInput`, whose field validator
    raises the vector's code at `decisionCommentDesc`.
  - `approval-text`: `pydantic_check` on `ApprovalText`.
- **Rationale**: core FR-29. The runner's "only planned operations" exemption of `formula-total`
  and `decision-comment` ends with this story.

## R14 – Deferred findings of #98

- **Decision**:
  - **R2-1**: R11 adds `x-preconditions`. Gate 3 then binds every 409 of those operations.
  - **R2-2**: tests in `tests/test_formulas_api.py` start a variant from a not-selected and a
    discarded variant, both made through this story's steps. Each answers 409
    `variant-source-invalid`.
  - **R2-3**: `app/formulas/schemas.VersionStatus` is the one set of status values. The constants
    `DRAFT`, `APPROVED`, `OPEN`, `DISCARDED` and `SHOWN_TO_MARKETING` in the formulas and
    compositions services, and the new slice, use it.

  When the pull request is ready, each of the three findings is ticked in #98 with the commit.
- **Rationale**: T3.
