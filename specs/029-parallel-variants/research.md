# Research: Parallel variants and the comparison of two variants

Decisions of the design, each with its reason and the alternatives considered. The product
decisions are in [spec.md](spec.md) › Clarifications.

## R1 – A version key: number and letter

- **Decision**: a version has `letter: "A"…"Z" | null`; its key is the number and the letter
  ("3B"), or the number alone ("2") for a version without a letter. The key replaces the number in
  the page address (`?version=3B`), in the mock's paths (`/versions/3B/...`) and in the store's keys
  (`KN-07/3B`).
- **Rationale**: one string identifies a version in every place a number did; the versions approved
  before variants keep their paths and the earlier applied limits (`BL-05/1`) unchanged.
- **Alternatives**: a separate `?variant=` parameter (two parameters to keep in step everywhere); a
  synthetic id (opaque in the address and in tests).

## R2 – Letters only from US-06 on

- **Decision**: the sample versions approved or superseded before US-06 have no letter; every open
  version has one (refinement of `FormulaVersionSchema`); a new formula starts at "1A".
- **Rationale**: Clarification 2 gives the existing drafts the letter A and says nothing of approved
  versions; inventing letters for them would show "wariant A" in "Wersje" for versions made when
  variants did not exist.
- **Alternatives**: letter A for every version (noise in "Wersje" and "Historia").

## R3 – Names, states and events

- **Decision**: `versionName(v)` is "v3" for an approved or superseded version and "v3 A" for any
  other; "Wersje" and "Historia" add "wariant B" to an approved or superseded version with a letter.
  The state `not_selected` (label "Niewybrany", neutral) is final. Three events join the history:
  `created` (from: the source's key), `not-selected` (by the approver, with the approved version's
  key), `deviation-expired` (by the approver, with the ingredient); both keys are named on screen
  from the key ("v2", "v1 A", "v3 (wariant B)").
- **Rationale**: Clarifications 1, 2 and 5; the not-selected event lets the variant's page say which
  variant was approved and by whom without another lookup; NFR-02 asks every step in the history.
- **Alternatives**: a field `selected` on the version (duplicates the history).

## R4 – Starting a variant

- **Decision**: `POST /api/formulas/:number/variants` with `{ from: key }` (right `formulas.edit`).
  `nextVariant(formula)` gives the number (the open variants' number, otherwise the version in force
  + 1, otherwise 1) and the next letter after the highest letter of that number (letters never
  reused), or the refusal "Wersja ma już warianty A–Z.". `variantSources(formula)` is the version in
  force when there is one, otherwise the open variants. The copy has the source's phases (new line
  ids), lines and product type; the starter is author and only editor; no deviations,
  acknowledgements or approval; history `[created]`.
- **Rationale**: FR-32 and Clarification 2; one rule shared by the dialog and the mock.
- **Alternatives**: a copy on the client and a create call (two requests, no atomic refusal).

## R5 – Approval closes the other variants

- **Decision**: `closedByApproval(formula, version)` lists the other open variants of the same
  number; the approval dialog shows them ("v3 A (szkic)", "(przesłany)"); the mock makes them
  `not_selected`, appends `not-selected` and, for each pending deviation request, `deviation-expired`;
  the request is kept with `decision: null` and marked `expired`, so it no longer counts as
  pending (glossary: expired deviation request; not the BR-07 lapse).
- **Rationale**: Clarification 5; BR-25.
- **Alternatives**: a separate "close" endpoint (two requests for one decision).

## R6 – The list's "W toku" with several variants

- **Decision**: `FormulaSummary.inProgress` becomes `{ version, letter, count, state, states }`:
  `letter` only for one variant, `state` the furthest of draft/submitted, `states` every work value
  of the variants (draft, submitted, deviation). The row's `work` is the furthest value
  (deviation > submitted > draft) and the column's filter matches when any of `states` is chosen.
  "Autor" joins the variants' authors without repeats, newest change first. "Ostatnia zmiana" is
  the latest change of any variant.
- **Rationale**: Clarification 6; the catalogue's status filter compares one value, so the product
  column overrides its filter function (Complexity Tracking).
- **Alternatives**: one row per variant (the list is a list of formulas, FR-05).

## R7 – The version the page opens with

- **Decision**: `defaultVersion(formula, userId)`: the viewer's open variant with the latest
  `changedAt` (then the highest letter), otherwise any open variant the same way, otherwise the
  version in force, otherwise the newest. The address's `version` (a key, empty by default) wins
  when the formula has it.
- **Rationale**: Clarification 7.

## R8 – Comparison

- **Decision**: a screen at `/formulas/$number/compare?left=3A&right=3B` (right
  `formulas.viewWork`, so not marketing) loading both compositions. `compareCompositions(left,
  right)` matches lines by raw material code: first in the same phase, then the remaining ones of
  the same code in another phase ("inna faza"); the rest are "tylko w …". A q.s. line is compared
  by its computed share. Rows follow the left side's phases and lines, then the right-only rows in
  the right side's order. A share difference is right minus left in thousandths, shown "+0,300" /
  "−0,300"; equal shares in other phases show only "inna faza". "Brak różnic" when no row has a
  marker. "Zamień strony" swaps the parameters.
- **Rationale**: Clarification 4 and the defaults; the address keeps the choice.
- **Alternatives**: a dialog over "Wersje" (no address to share); two side-by-side tables (rows do
  not line up).

## R9 – Version names elsewhere

- **Decision**: the raw material page's "Używany w recepturach" lists version names ("v3 A, v3 B,
  v2"); the limit-lowering impact of the ingredient dictionary lists versions in force only (no
  change). "Skład" and "Partia" choose among keys with labels "v3 A · Szkic · Tomasz Wróbel".
- **Rationale**: one name per version everywhere (Clarification 1).

## R10 – Sample data and the e2e clock

- **Decision**: KN-07 v3 A, ML-09 v2 A, ŻM-04 v2 A, TN-03 v1 A get the letter A (their stored
  compositions move to keys "3A", "2A", "1A"); KN-07 v3 B (Kamil Duda, created 01.12.2026 from v2,
  submitted 02.12.2026) holds v3 A's lines with water 72,250 %, Phenoxyethanol 0,600 % and Sensiva
  SC 50 0,400 % (total 100,000 %), marked INVENTED in the data file. `signedInAs` in `e2e/session.ts`
  fixes the page clock at 2026-12-15T09:00:00Z, after the last sample event, with a comment (#27
  R3-7; `e2e/state.ts` is core-managed, ai-factory-core#146).
- **Rationale**: Clarification 8 and the product owner's sample decision; actions in tests are
  dated after the sample history, so histories read in order.
- **Alternatives**: moving the sample dates (some come from sources or US-03).
