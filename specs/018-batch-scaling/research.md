# Research: Batch scaling and batch cost

Decisions of the plan for US-07 (#18). Product decisions are in the spec's Clarifications; these
are the technical ones made within them.

## R1 – Masses and costs in integers

- **Decision**: a batch size is held in decigrams (0,1 g); a share in thousandths of a percent
  (US-03 research R1); a line's exact mass in decigrams is `share × size / 100 000`, rounded half
  up with integer arithmetic to 1 dg (batches up to 10 kg) or 10 dg (above). A price is held in
  grosze per kg; a line's cost in grosze is `mass (dg) × price (gr/kg) / 10 000`, rounded half
  up. Every product stays below 2^53, so the division and the remainder are exact.
- **Rationale**: rounding "half up" on floating-point numbers fails at the boundary (125,0 g ×
  21,00 zł/kg = 2,625 zł must become 2,63 zł); the total already uses thousandths.
- **Alternatives considered**: floats with `toFixed` (2,625 rounds to 2,62); a decimal library
  (a new dependency for a handful of products).

## R2 – The batch as a pure domain function

- **Decision**: `domain/batch.ts` exports `parseBatchSize(text, unit)` (the field's rules),
  `batchOf(phases, size)` (per line: mass and cost or null for a q.s. line without a share; the
  total of masses, its difference from the size, the batch cost, the cost of 1 kg, whether the
  cost is complete, the oldest price date) and the display unit (`g` up to 10 kg, `kg` above).
- **Rationale**: the rules of FR-17 and FR-18 are unit-tested at their boundaries (10 kg and
  10,001 kg, half up, overflow); US-08's formula sheet reuses the masses.

## R3 – Prices travel with the lines

- **Decision**: a composition line's `rawMaterial` gains `price` (PLN/kg) and `priceDate`, read
  from the catalogue at every answer, like its trade name and state (US-03 data model). No new
  resource.
- **Rationale**: the batch is computed from the composition the page already holds; a price
  changed in the catalogue shows at the next read (spec US-2/3); marketing never receives a
  composition, so never a price.
- **Alternatives considered**: reading the raw material list on the formula page (a second
  request, and it would expose prices to the page even without a composition).

## R4 – The size in the address

- **Decision**: the formula page's search gains `batch`, written as `<number><unit>` such as
  `5kg`, `250kg` or `1500g`; `5kg` is the default and is left out of the address; an invalid
  value falls back to it. The field keeps its own text while it is invalid and shows the
  problem; the table keeps the last valid size.
- **Rationale**: the product owner wants a link that opens the same batch (Clarifications); the
  version is already in the address (US-03).

## R5 – How the batch is shown

- **Decision**: "Partia" is a section of the formula page after "Skład" (`PageSection`), shown
  where "Skład" is. A number `Input` with a unit `Select` (g, kg) and two outline buttons "5 kg"
  and "250 kg"; then a `Table` grouped by phase like the composition (US-03 research R7) with
  columns Surowiec, % w/w, Masa, Cena PLN/kg, Koszt; then a summary (total of masses, difference,
  batch cost, cost of 1 kg) and the note "Ceny z katalogu, najstarsza z dnia …". The amber note
  for a total outside the tolerance is an `Alert`; the q.s. overflow error repeats the total's
  wording in a destructive `Alert`.
- **Rationale**: the catalogue's blocks as in US-03 and US-04.
