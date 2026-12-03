# Research: Live limit check, product type of a version and the compliance flag

Decisions of the plan for US-04 (#17). Product decisions are in the spec's Clarifications; these
are the technical ones made within them.

## R1 – The limit check as a pure domain function

- **Decision**: `domain/limit-check.ts` exports `checkLimits(phases, ingredients, productType)`.
  It sums the lines per ingredient in integer thousandths (as `totalOf`, US-03 research R1), a
  q.s. line with its computed share (none on overflow), and returns one row per ingredient:
  `{ inci, total, limit, exceeded, warning }`. `limit` is the dictionary's effective limit
  (`effectiveLimit`, BR-05); `exceeded` is `{ kind, value, excess }` – the legal number when the
  total is above it (spec Clarifications 1a), otherwise the effective number when the total is
  above it; `warning` is the missing limit or the text conditions (BR-08). Rows are ordered
  legal exceeded, internal exceeded, warning, the rest, then by decreasing total and INCI name.
- **Rationale**: one rule for the page (recomputed with every change), the mock (the flag, R4)
  and approval in US-05 (FR-14); unit tests pin the boundaries (equal is within, both limits
  exceeded, number with a text condition, q.s. overflow).
- **Alternatives considered**: computing the rows in the mock (a product type change and every
  line change would need a round trip for a value the client can compute; the total already
  runs in the client).

## R2 – Limits travel with the composition

- **Decision**: the composition answer gains `ingredients` – for each INCI of its lines the
  dictionary's limits of both product types (`{ id, inci, limits: [{ kind, productType, form }]
  }`) – and `appliedLimits` (`[{ inci, limit }]` for approved and superseded versions, otherwise
  null). The page computes the check for the chosen version's product type.
- **Rationale**: a product type change recomputes at once without reading the composition again;
  a limit changed by regulatory shows at the next read (spec edge cases); one answer keeps the
  composition, its check and the flag message consistent.
- **Alternatives considered**: a separate `…/limits` resource (two requests that can disagree);
  limits of one product type only (a type change would need a new read).

## R3 – The product type moves to the version

- **Decision**: `FormulaVersion.productType` replaces `Formula.productType`. The list's
  `FormulaSummary.productType` is the version in force's, otherwise the open version's. A
  draft's author changes it with `PATCH /api/formulas/:number/versions/:version`
  `{ productType }`, which answers the formula; 403 for anyone else, 409 for other states; the
  same type changes nothing; a change sets the version's `changedAt` to today. A new formula's v1
  takes the chosen type; sample versions take their formula's type.
- **Rationale**: FR-27 and BR-11 make the type a property of the version; the page holds the
  formula, so answering it updates the version history and "Skład" together.
- **Alternatives considered**: answering the composition (the history would keep the old type);
  keeping a formula-level type as well (two sources of one fact).

## R4 – Applied limits stored, the flag computed on read

- **Decision**: the mock store holds `appliedLimits` per approved or superseded version
  (`${number}/${version}` → `[{ inci, limit: EffectiveLimit }]`), seeded from the dictionary's
  effective limits for the version's product type, except BL-05 v1 with Xanthan Gum `{ number
  2.000, internal }` (invented history). `complianceIssues(rows, applied)` returns the flagged
  ingredients of BR-16: the total exceeds the current numeric effective limit and that limit is
  lower than the applied number, or the applied limit was not a number (an ingredient without an
  applied limit counts as missing). The mock sets `notCompliant` of the approved version on every
  read of the list and of a formula; nothing stores it.
- **Rationale**: FR-25 and the clarification "computed on every read"; one function decides the
  list, the version history, the message and the impact (R5).
- **Alternatives considered**: storing the flag and updating it with each limit change (a second
  state to keep in step, against the domain model: "computed on request").

## R5 – The impact of a lower limit

- **Decision**: `POST /api/ingredients/:id/limits/:kind/:productType/impact` `{ form }` answers
  `[{ number, version }]`: the approved current versions of that product type that would carry
  the flag for that ingredient with the new limit in place, those already flagged included
  (Clarifications 4a). `LimitForm` asks it before the confirmation of a lower number and names
  them ("BL-05 v1 i KN-07 v2"), says when there is none, and says when they could not be read.
- **Rationale**: a read without side effects a real API can keep; the dictionary page learns
  only numbers and versions, never compositions.
- **Alternatives considered**: computing the impact in the browser (would need every approved
  composition on the dictionary page).

## R6 – One set of limit terms for both features

- **Decision**: the limit terms and their rendering (`KIND`, `MISSING`, `NOT_RESTRICTED`,
  `WITH_CONDITION`, `PRODUCT_TYPE`, `percentText`, `EffectiveLimitText`) move from
  `features/ingredients/` to `lib/limit-terms.ts` and `lib/limit-text.tsx`; the dictionary and the formula page import them.
  The limit table writes a kind in full ("prawny", "wewnętrzny"); the dictionary's dense columns
  keep "wewn.".
- **Rationale**: "one term per concept in the whole application" (Clarifications); features do
  not import each other (`docs/structure.md`).

## R7 – How the check is shown

- **Decision**: "Limity składników" is a `Table` under the total (a short computed list, never
  searched or paged, like the composition, US-03 research R7) with the columns Składnik, Suma %
  w/w, Limit and Stan. A state is a `StatusBadge` (never colour alone, UX-TABLE-04):
  destructive for the legal excess and the flag, warning for the internal excess and a warning,
  success for "W limicie", neutral for "Bez ograniczeń"; a hint is muted text under it. A line
  over a limit carries a badge "Przekroczony limit prawny" or "Przekroczony limit wewnętrzny".
  The flag message is a destructive `Alert` above the composition of the chosen approved
  version. The product type is shown under "Wersja" with "Zmień typ produktu" (a
  `ConfirmDialog`) for the author of a draft; the version history shows each version's type
  under its number; the page header no longer names a type.
- **Rationale**: the catalogue's blocks as in US-03; marketing sees no composition but each
  version's type in the history.
