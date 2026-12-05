# Research: The product owner's fixes of prototype v1 before P3

## R1 – The different-total marker (FR-36, CR-005)

- **Decision**: `compareCompositions` returns `totals.difference` – right minus left in thousandths
  when the totals differ, otherwise null – and `identical` also needs equal totals. The comparison
  page shows the catalogue's `StatusBadge` "inna suma +0,020" (tone `info`, the same look and sign
  rule as "inny udział", the minus sign U+2212) in the column "Różnice" of the row "Suma % w/w";
  equal totals leave the cell empty, as before. The signed text is one helper for both markers.
- **Rationale**: the product owner's wording ("inna suma +0,020", right minus left, as "inny
  udział"); thousandths as for shares (BR-03), so a difference below the total's tolerance (±0,01)
  is still marked.
- **Alternatives considered**: a "–" in the cell for equal totals like a row without differences
  (changes every comparison capture for no information; the footer is a total, not a line);
  a separate notice above the table (not what CR-005 says).

## R2 – The line dialog overflow (#15 R7-1, #17 R3-1)

- **Measured** (dev server, 1280 × 1080, the second q.s. error in "Dodaj surowiec do fazy C"):
  the dialog is 512 px wide; its form is 526 px (`scrollWidth`), 14.4 px past the card; the
  summary's item stays on one line ("Tylko jedna linia może być q.s. Najpierw odznacz q.s. w
  drugiej linii wody.") and cuts off "Dodaj surowiec".
- **Cause**: the summary item is the catalogue's `Button` (variant `link`), whose base classes
  carry `whitespace-nowrap` and `shrink-0`; the grid of the form takes the item's one-line width.
- **Decision**: in the product's `FieldMessage.tsx`, the item's classes add `whitespace-normal`,
  `text-left`, `justify-start` and `shrink`. After the fix the form is 512 px, 0 px past the card,
  and the message wraps into two lines; the item still moves the focus to its field.
- **Test**: formula-editor US2 asserts that the form's right edge is within the dialog card
  (red before the fix: 910.4 > 896 px; green after) and captures the form, as the file's other
  dialog states do. A capture of the whole dialog (#17 R3-1) differed between two renders in the
  pinned container (dark, 780 pixels up to 30 levels): its rounded corners and right edge show the
  page behind the dialog, which scrolls by a varying amount when a dialog opens. Since the form no
  longer overflows, its capture holds no strip of the page behind it.
- **Alternatives considered**: changing the catalogue's button (core-owned, every button would
  wrap); widening the dialog (the PO asked for the content to fit; a longer message would overflow
  again); a plain link-styled `<a>` (loses the button semantics the summary relies on).

## R3 – A pending deviation request and the "W toku" filter (#27 R3-3)

- **Cause**: a variant had one work value – "deviation" while a request waited, otherwise its
  state – so a draft or submitted variant with a pending request matched only "Odstępstwo do
  decyzji", although its cell shows "Szkic"/"Przesłana" beside it.
- **Decision**: `workStatesOf(variant)` returns "deviation" (while a request waits) and the
  variant's state; a formula's `states` are every value of its open variants in the order
  deviation > submitted > draft, so the column's value and sort (the furthest one) do not change.
  The old single-value `workStateOf` had no other caller and is replaced.
- **Check**: unit test with KN-07 (v3 A draft with a request, v3 B submitted): `states` is
  `["deviation", "submitted", "draft"]`, failing before the fix (`["deviation", "submitted"]`);
  a second unit test with ŻM-04 (a request on its only, submitted variant): `states` is
  `["deviation", "submitted"]`; e2e formula-approval US3 filters "Szkic" after the request, finds
  KN-07 and captures that list.

## R4 – The unstable capture "TN-03 without phase B" (#43)

- **Known** (specs/038-unstable-limits-e2e research R4, #43): the capture failed because the page
  was scrolled 0 or ~890 px; the test clicked the phase menu while sections above "Skład" were
  still loading, so the click scrolled the page when the button was below the fold. Waiting until
  no section is loading made the scroll 0 in 10 of 10 runs in the container. A capture of the
  section "Skład" instead alternated on its bottom row (a sub-pixel edge) in the emulated
  container.
- **Decision**: the test waits until no `status` named "Wczytywanie …"/"Sprawdzanie …" is on the
  page before the phase menu, and keeps the page capture: once every section has loaded, the page
  reaches the same position at every run and shows "Skład" with phase B gone, "Dodaj fazę B" and
  the notice.
- **CI evidence** (native runner, run 47493974556 of `react.yml` on this branch): the capture
  matched the existing baseline on the first attempt in both colour modes (the baseline is the
  scrolled position, so the earlier failures were the runs that clicked before the sections had
  loaded); the baseline does not change. The pull request's own runs confirm it.
- **Not changed**: `e2e/state.ts` (core); if CI still showed a sub-pixel difference, rounding the
  capture rectangle would be a request to ai-factory-core (PO folder `core-observations.md`).
- **Rule kept**: `docs/tech.md` "End-to-end" – wait until no section is loading before a page
  capture or a click below the fold.

## R5 – Baselines

- Region baselines rendered locally in the pinned container (`npm run e2e:update`), checked with a
  second identical pass: "second q.s. refused" (light, dark; the form, R2), the new "list filtered
  by drafts with a deviation to decide" (R3) and the comparison tables "comparison
  of v3 A and v3 B" and "comparison with swapped sides" (the new badge).
- Page baselines from one CI run (`npm run e2e:accept -- 47493974556`): "comparison page" (light,
  dark; the footer row with "inna suma +0,020" is inside the viewport). No other page capture
  changed; "TN-03 without phase B" kept its baseline (R4).
