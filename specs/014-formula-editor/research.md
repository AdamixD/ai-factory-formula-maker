# Research: Formula editor – create a formula, phases, lines, live total and water q.s.

Decisions of the plan for US-03 (#14). Product decisions are in the spec's Clarifications; these
are the technical ones made within them.

## R1 – Shares in thousandths of a percent

- **Decision**: a share is a number in % w/w with at most 3 decimals at the API; every sum and
  difference is computed in integer thousandths (`Math.round(share * 1000)`), so 72.23 + 5.00 …
  gives exactly 99.980 and the tolerance check (±0.01 % = ±10 thousandths) never suffers from
  floating-point error. `domain/composition.ts` exports `toThousandths`, `fromThousandths` and
  `totalOf`.
- **Rationale**: FR-09 and BR-01 compare a total with 100.00 % ±0.01 %; 0.1 + 0.2 in floating
  point would mislead the tolerance at the boundary (spec US-1 scenario 8: 100.008 and 99.991
  are within, 100.011 is not).
- **Alternatives considered**: strings with a decimal library (a new dependency for one sum);
  floats with an epsilon (boundary cases unclear).

## R2 – The total as a pure domain function

- **Decision**: `totalOf(composition)` returns `{ total, qs, status, difference }`: the q.s.
  line's share is 100 000 minus the other lines (null when they exceed 100 %); `status` is
  `within` (|total − 100 000| ≤ 10), `missing`, `excess` or `overflow` (q.s. with the others over
  100 %); `difference` is the absolute gap in thousandths. The page and the mock both use it
  (the mock to answer the q.s. share of a read composition is not needed: the client computes).
- **Rationale**: the same rule feeds submission in US-05 (FR-12) and batch scaling in US-07;
  unit tests pin the boundaries now.

## R3 – The composition as its own resource

- **Decision**: `GET /api/formulas/:number/versions/:version/composition` returns
  `{ number, version, phases: [{ letter, description, lines: [{ id, rawMaterial: { code,
  tradeName, inci, function, active }, share, qs }] }] }` with `share: null` for the q.s. line.
  Changes are sub-resources of the same path and each answers with the whole composition:
  `POST …/phases` (adds the first free letter), `PATCH …/phases/:letter` (description),
  `DELETE …/phases/:letter`, `POST …/lines`, `PUT …/lines/:id`, `DELETE …/lines/:id`,
  `POST …/lines/:id/move` (`{ direction: "up" | "down" }`). `POST /api/formulas` creates a
  formula. Errors as in US-02: 401, 403 `{ message }`, 404, 400 `{ field, message }`, 409
  `{ field?, message }`.
- **Rationale**: the formula list and the version history stay light (FR-05); marketing gets
  403 on the composition (FR-21 is US-08's view); one answer shape keeps the page in sync after
  every change (saved at once, spec Clarifications). The P3 derivation sees phase and line as
  their own entities (domain model).
- **Alternatives considered**: phases and lines inside `GET /api/formulas/:number` (every list
  and history read would carry all lines, and marketing would need stripping); PATCH of the
  whole composition (loses the meaning of each change and its refusal).

## R4 – One in-memory store for formulas and the catalogue

- **Decision**: `mocks/store.ts` holds the formulas, their compositions, the raw materials and
  the ingredients, with `resetStore()`; `handlers/formulas.ts` and `handlers/catalogue.ts` read
  and change it. The catalogue's "Używany w recepturach" and the delete rule are derived from the
  compositions (lines), and `mocks/data/usage.ts` is removed. The test setup calls
  `resetStore()` after each test.
- **Rationale**: a line needs the raw material's data and state, and the catalogue needs the
  lines (FR-04, BR-14, BR-22); two modules importing each other's state would be circular.
- **Alternatives considered**: keeping `usage.ts` next to the lines (two truths that drift).

## R5 – Water and q.s.

- **Decision**: a raw material is water when its single ingredient is Aqua (BR-15); in the
  catalogue that is S-001. The mock refuses `qs: true` for another raw material (400, field
  `qs`) and for a second line (409, field `qs`, "Tylko jedna linia może być q.s."); a q.s. line
  stores no share. Unmarking q.s. sends the share the form shows (spec Clarifications).
- **Rationale**: BR-02; checking the INCI instead of the code keeps a second water raw material
  (another supplier) working.

## R6 – Order and identity of lines

- **Decision**: a line has an id `l-<n>` given by the mock (never reused) and its position is
  its index in the phase's `lines` array. Adding, or changing the phase of a line, puts it at
  the end of the target phase; `move` swaps it with its neighbour; moving the first line up or
  the last down is refused (409). A raw material already in the target phase is refused (409,
  field `rawMaterialCode`, BR-24).
- **Rationale**: the order is the lab's order of adding (spec Clarifications); ids keep a line
  addressable while its position changes.

## R7 – Screens and blocks

- **Decision**:
  - "Nowa receptura": a route `/formulas/new` with `FormPage` (number `FormInput` with the hint
    "Np. KN-08", name `FormInput`, product type `FormRadioGroup`), cancel to the list; on
    success navigate to `/formulas/$number` and a toast. `PageHeader` of the list gets the
    primary action `ButtonLink` "Nowa receptura" and the empty state the same action, for
    `formulas.edit` only.
  - "Skład": a `PageSection` of `FormulaPage` before "Wersje", with a version `Select` kept in
    the address (`?version=`; default: the open version, otherwise the version in force); one
    `Table` with one `TableBody` per phase (a header row naming the phase and its description,
    with "Dodaj surowiec" and a phase `DropdownMenu`: "Zmień opis", "Usuń fazę"), line rows with
    "Surowiec" (code and trade name, the function as a muted second line, "Nieaktywny" badge),
    "INCI", "Udział % w/w" (right-aligned, 3 decimals, "q.s." badge) and a row `DropdownMenu`
    ("Zmień", "Przesuń w górę", "Przesuń w dół", "Usuń"); under the table the total with a
    `StatusBadge` (success "W tolerancji", warning "Brakuje …"/"Nadmiar …", destructive with the
    error) and "Dodaj fazę". An `Alert` above the table warns of inactive raw materials.
  - Line and phase changes open a `Dialog` with fields built from `Field`, `Input`,
    `RadioGroup`, `Select` and `Checkbox` (the form block is a page; it has no dialog form): the
    raw material is picked from a search `InputGroup` over a `RadioGroup` of the matching active
    raw materials in a `ScrollArea` (skeletons while it loads; "Lista surowców jest niedostępna."
    and a retry when it fails). Validation on submit with the domain's Zod schema, every error at
    its field with "Błąd:" and in a "Wystąpił problem" summary that takes the focus, as the form
    block does (UX-FORM-01, UX-FORM-02, UX-FORM-03); refusals of the mock (409) at their field. A
    dialog with changes asks "Odrzucić wpisane zmiany?" before closing, ignores a click outside
    it, asks the same question before a link or the browser's Back leaves the page, and makes the
    browser ask before the tab is closed or reloaded (the navigation block's `useLeaveGuard`,
    UX-FORM-10).
  - Removing a line or an empty phase needs no confirmation (spec Clarifications) and reports by
    toast what was removed (UX-FEED-01). Moves that are impossible are not offered.
- **Rationale**: the composition is a small grouped document (≤ about 30 lines, never searched,
  filtered or paged), not a list of records, so the data table (UX-TABLE-01) does not fit its
  phase groups and total; the US-01 history already uses `Table` (finding #9 R4-1).
- **Gaps reported to core** (notes `core-observations.md`): a grouped, editable table block for
  documents such as a composition; a dialog form (FormDialog) with the form block's validation
  and error summary; a combobox (already reported in US-02).

## R8 – Sample compositions

- **Decision** (shares in % w/w; "q.s." marks the water line; phases A "wodna", B "olejowa",
  C "chłodzenia (cool-down)" unless named):

  | Formula, version | A | B | C |
  |---|---|---|---|
  | KN-07 v3 (draft, SRC-06@v1 rows 3–16) | S-001 72.230, S-002 5.000, S-004 4.000, S-005 0.200, S-015 0.300 | S-006 8.000, S-007 3.000, S-008 2.500, S-009 3.000, S-010 0.500 | S-011 0.900, S-012 0.100, S-014 0.200, S-016 0.050 |
  | KN-07 v1 (reconstructed) | as v3, S-001 q.s. (72.250) | as v3 | as v3 |
  | KN-07 v2 (reconstructed) | as v3, S-001 q.s. (72.350) | as v3 | as v3 with S-011 0.800 |
  | SR-11 v1 | S-001 q.s. (90.350), S-002 3.000, S-004 4.950, S-005 0.500, S-015 0.200 | – (removed) | S-011 0.700, S-012 0.300 |
  | KR-15 v1 | S-001 q.s. (71.950), S-002 4.000, S-015 0.300 | S-006 10.000, S-007 4.000, S-008 3.000, S-009 5.000, S-010 0.800 | S-011 0.950 |
  | BL-05 v1 | S-001 q.s. (81.400), S-002 3.000, S-003 2.000, S-015 1.800 | S-006 6.000, S-007 2.500, S-008 2.000 | S-011 0.700, S-012 0.300, S-014 0.300 |
  | SZ-02 v1 | S-001 q.s. (95.850), S-016 0.100, S-002 2.000, S-015 0.500 | – (removed) | S-011 0.900, S-014 0.500, S-016 0.150 |
  | ŻM-04 v1 | S-001 q.s. (93.800), S-013 1.500, S-002 3.000, S-015 0.800 | – (removed) | C "zimna – konserwant": S-011 0.800, S-016 0.100 |
  | ŻM-04 v2 (submitted) | as v1 with S-013 2.000 (q.s. 93.300) | – | as v1 |
  | ML-09 v1 | S-001 q.s. (83.800), S-002 3.000 | S-006 12.000 | S-011 0.800, S-012 0.200, S-014 0.200 |
  | ML-09 v2 (draft) | S-001 q.s. (81.800), S-002 3.000 | S-006 14.000 | as v1 |
  | TN-03 v1 (draft) | S-001 q.s. (92.900), S-013 1.500, S-004 2.000, S-002 3.000 | empty | S-011 0.600 |

  Every approved and submitted version totals 100 % (q.s.); KN-07 v3 totals 99.980 %. The notes
  of `mocks/data/formulas.ts` hold: KR-15 Phenoxyethanol 0.950 (deviation), BL-05 Xanthan Gum
  1.800 above the internal 1.500 and Glycerin from S-002 and S-003, SR-11 Niacinamide 4.950,
  SZ-02 citric acid in A and C and Parfum; ŻM-04 and TN-03 hold Salicylic Acid within its
  limits. The raw materials used per version are the same as the removed `usage.ts`, so the
  catalogue's "Używany w recepturach" does not change. The sample-data file says that KN-07 v1
  and v2 are reconstructed for the prototype (spec Clarifications).
- **Rationale**: FR-012 of the spec; TN-03's empty phase B shows the removal of an empty phase,
  SR-11, SZ-02 and ŻM-04 show phases that skip a letter and a renamed phase C.

## R9 – Rights

- **Decision**: a new right `formulas.edit` for technologist and senior technologist (FR-20
  "formulas"); creating needs it, and changing a composition needs it and being the author of a
  draft version. The page shows the actions only then; the mock checks the same.
- **Rationale**: head of R&D, regulatory and marketing never create or edit formulas (FR-20).
