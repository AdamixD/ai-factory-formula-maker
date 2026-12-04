# Research: Version approval

Decisions of the plan for US-05 (#20). Product decisions are in the spec's Clarifications; these
are the technical ones made within them.

## R1 – The rules as pure domain functions

- **Decision**: `domain/approval.ts` exports `submissionRefusal(total)` (BR-01),
  `mayAuthor(user, version)`, `mayReview(user, version)` and `mayDecideDeviation(user, version)`
  (rights plus four eyes, BR-09), `deviationState(deviation, total)` (pending, accepted, lapsed,
  rejected), `approvalBlocks(checks, deviations)` (legal excess, internal excess without a valid
  deviation) and `warningsToAcknowledge(checks)`. The mock refuses with them and the screens hide
  or disable actions with them.
- **Rationale**: the same rule must decide in the mock and on the screen; the boundaries
  (99,990 % / 99,989 %, lapse up but not down) are unit-tested once.
- **Alternatives considered**: rules only in the mock (screens would offer refused actions);
  only in the screens (the mock would accept what the rules forbid).

## R2 – A deviation is held per ingredient with the accepted total

- **Decision**: a version holds `deviations: Deviation[]`, one per INCI key, each with its last
  request (by, at, total in thousandths, justification) and its decision (accepted or rejected,
  by, at, comment). On acceptance its total becomes the ingredient's total at that moment, which
  the accepted deviation covers (spec Clarifications 2; the author may change a draft while the
  request waits). A new request after a rejection or a lapse replaces the entry; the history
  keeps every request and decision. "Lapsed" is computed: accepted and the ingredient's current
  total above the accepted total.
- **Rationale**: approval needs only the latest state per ingredient; the history is the record
  (NFR-02); a computed lapse cannot go stale when the composition changes.
- **Alternatives considered**: storing "lapsed" on each change (one more write in every line
  handler, and a lowered total would have to un-lapse it).

## R3 – Totals and limits in thousandths, as in US-04

- **Decision**: the checks come from `checkLimits` (US-04), which sums each ingredient over all
  lines of the version; a deviation's total is the check's `total` at the time of the request,
  then at the time of its acceptance (R2).
- **Rationale**: one sum everywhere (product owner: per INCI over the whole version); integer
  thousandths compare exactly.

## R4 – The version carries its record; the list carries one flag

- **Decision**: `FormulaVersion` gains `editors: PersonRef[]`, `deviations: Deviation[]`,
  `history: ApprovalEvent[]` and `acknowledgements: Acknowledgement[]`; `FormulaSummary` gains
  `deviationPending: boolean`. The mock gives marketing only approved and superseded versions
  with their approval event, without deviations, editors or other events. `deviationAccepted`
  stays as the mark of a version approved with an accepted deviation (US-04).
- **Rationale**: the page already loads the formula with its versions; the list needs only the
  badge and its filter.
- **Alternatives considered**: a separate history endpoint (one more load for a few events).

## R5 – Two new rights

- **Decision**: `formulas.review` for senior technologist and head of R&D; `deviations.decide`
  for head of R&D (FR-20 of the register).
- **Rationale**: the existing rights model (US-01) decides what each role may do; four eyes is
  checked on top of it.

## R6 – Endpoints answer the formula and guard the state

- **Decision**: `POST …/versions/:version/submit`, `/withdraw`, `/approve` (`{ state,
  acknowledged: inci[] }`), `/return` (`{ state, comment }`), `/deviations` (`{ inci,
  justification }`), `/deviations/:inci/decision` (`{ accept, comment }`). Each body carries the
  state the screen showed; a different current state answers 409 "Wersja zmieniła się – odśwież
  stronę." (spec FR-014). Each answers the whole formula with flags, like the product type
  change of US-04.
- **Rationale**: one answer refreshes the section, the version table and the history.

## R7 – Reconstructed sample history

- **Decision**: seed history in `mocks/data/formulas.ts`: an approval event for every approved
  and superseded version at its approval date; KR-15 v1 a deviation for Phenoxyethanol 0,950 %
  requested by its author and accepted by dr Piotr Nowicki before the approval; ŻM-04 v2
  submitted by Kamil Duda on 28.11.2026; ML-09 v2 submitted by Magdalena Sowa on 25.11.2026 and
  returned by Anna Kowal on 26.11.2026 with a comment. Seeded approvals record no warning
  acknowledgements (none were recorded before the tool). Each entry is marked in the file as
  reconstructed for the prototype.
- **Rationale**: the product owner's decision 8; every state is visible after sign-in; dates
  agree with `createdAt` and `changedAt`.

## R8 – The list's filter "Odstępstwo do decyzji"

- **Decision**: the formula list's filter "W toku" gets the value "Odstępstwo do decyzji" for a
  formula whose open version has a pending deviation request; its cell shows the version, its
  state and the badge. A version waiting for that decision is found under this value, not under
  "Szkic" or "Przesłana", which it cannot leave until the head of R&D decides (it cannot be
  approved meanwhile).
- **Rationale**: the data table filters a column by one value per row, and the list has no room
  for another column at 1280 px (review R1-2); the head of R&D still finds what waits with one
  filter (spec Clarifications 6).
- **Alternatives considered**: a column "Odstępstwo" (cut the list off at 1280 px); a filter
  without a column (the data table offers none).
