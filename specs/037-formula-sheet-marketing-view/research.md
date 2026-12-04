# Research: Formula sheet preview and marketing view

Decisions of the design (US-08, #37). Product decisions are in the spec's Clarifications.

## R1 – The sheet is a page of its own, outside the application's shell

- **Decision**: a route `/formulas/$number/sheet` with the search `version` and `batch` of the
  formula page (`formulaSearch`). `Frame` in `src/app/routes.tsx` renders it in a document frame:
  the session check of `ProductFrame`, then the page alone, without `ProductShell` (no sidebar,
  no breadcrumbs). The page sets the document title itself ("Karta receptury KN-07 v2 · 250 kg ·
  …"), which the browser also offers as the file name when the print is saved as PDF. Its toolbar
  (back to the formula, "Wielkość partii", "Drukuj") and the note "Podgląd…" carry `print:hidden`;
  the sheet itself is an `article` that looks like an A4 page on screen and fills the page in print.
  The frame wraps the page in the catalogue's `ThemeProvider` (the shell holds it elsewhere), so
  the page follows the light or dark mode on screen; the print is always light: the page removes
  the class `dark` from `<html>` on `beforeprint` and restores it on `afterprint` (a dark page
  would print light text on white paper).
- **Rationale**: the print must hold only the sheet (FR-008), and the catalogue's `AppShell` is
  core-managed with no print rule; hiding it from the product would need CSS in a managed file or
  selectors on its internals. A document frame needs neither and keeps every catalogue file as it
  is. The page is a print preview, so a page without the menu is the expected form.
- **Alternatives**: the sheet inside the shell with a product stylesheet hiding the sidebar on
  print (rejected: CSS outside the catalogue reaching into a managed block); a dialog over the
  formula page (rejected: the dialog's page behind it prints too, and the sheet's address could
  not be reloaded or shared).

## R2 – The sheet is computed in the browser from the formula and the composition

- **Decision**: the page loads the formula (`getFormula`) and the composition of the version
  (`getComposition`, as "Partia" does), and `domain/sheet.ts` composes the sheet: `sheetOf(formula,
  version, composition, size)` → header (number, name, version, product type, batch,
  `supersededBy`), phases with lines (INCI, share, mass from `batchOf`), totals, accepted
  deviations and the approval. `mayHaveSheet(version)` is true for `approved` and `superseded`.
  No new endpoint.
- **Rationale**: FR-004 asks for exactly the masses of "Partia", so both use `batchOf`; the
  payload for report-service is a P3 question (E3), so no endpoint should fix its shape now.
- **Alternatives**: a mock `GET …/sheet` returning the payload (rejected: it would pretend to
  answer the E3 question).

## R3 – Which version replaced a superseded one

- **Decision**: `supersededBy(formula, version)` is the approved or superseded version with the
  smallest number above it, with its approval date: KN-07 v1 → v2, 10 lip 2026. The header reads
  "Wersja nieobowiązująca – zastąpiona przez v2 10 lip 2026".
- **Rationale**: approved versions are numbered in the order of approval (US-06: one approved
  version per number, the next approval supersedes the previous one).

## R4 – The INCI list is computed by the mock, without shares

- **Decision**: `domain/inci.ts` holds `inciTotals(phases)` (the sum per INCI key, water q.s.
  with its computed share; used by `checkLimits` too) and `inciListOf(phases)` (names ordered by
  total, highest first, equal totals by `localeCompare(…, "pl")`, the name as in the first line
  that has it). A new mock endpoint `GET /api/formulas/:number/versions/:version/inci` answers
  `{ inci: string[] }` to every role that views formulas, only for an approved or superseded
  version (otherwise 404). The marketing section loads it with `getInciList`.
- **Rationale**: marketing must never receive shares (BR-19), so the composition endpoint stays
  closed to it and the list is computed where the data are, as a real API would.
- **Alternatives**: opening the composition endpoint to marketing and computing the list on the
  screen (rejected: shares would reach marketing's browser).

## R5 – "Skład INCI" for marketing

- **Decision**: `features/formulas/InciList.tsx`, the first section of `FormulaPage` when the user
  lacks `formulas.viewWork`: the chosen version (by default the one in force, `chosenVersion`), the
  list as one paragraph joined with ", ", "Wersja nieobowiązująca" (a `StatusBadge`) for a
  superseded version, and "Kopiuj" (`navigator.clipboard.writeText`) with a toast "Skopiowano skład
  INCI" or, on failure, "Nie udało się skopiować składu INCI". Loading and failure use the
  catalogue states.
- **Rationale**: Clarifications 5–6; the same chosen-version rule as the rest of the page.

## R6 – "Karta receptury" in "Partia"

- **Decision**: `Batch` receives the chosen version's sheet state: for an approved or superseded
  version a link-styled button "Karta receptury" (`Link` with `buttonVariants`, variant outline)
  to `/formulas/$number/sheet?version=…&batch=…`; otherwise the muted note "Kartę receptury można
  przygotować tylko dla zatwierdzonej wersji". The size field and its quick choices move from
  `Batch.tsx` to `BatchSize.tsx` (`SizeField`, `massText`), shared by "Partia" and the sheet page.
- **Rationale**: a sheet is for a batch size (Clarification 2); a real link keeps the address.

## R7 – Names and dates

- **Decision**: "Zatwierdzenie: Anna Kowal, 10 lip 2026" and "Zaakceptowane odstępstwo:
  Phenoxyethanol 0,95 % (dr Piotr Nowicki, 18 wrz 2026)"; dates with `format.date(…, "medium")`,
  shares with `shareText`, masses with `massText`.
- **Rationale**: names are never declined and nobody is addressed with gendered verbs (US-09
  research R4).

## R8 – Tests and screenshots

- **Decision**: unit tests for `domain/sheet.ts` and `domain/inci.ts`; mock tests for the INCI
  endpoint (roles, states); feature tests for the sheet page, "Partia" and "Skład INCI";
  `e2e/formula-sheet.spec.ts` with `checkState` region captures of the new states (the sheet of
  KN-07 v2 at 250 kg, KN-07 v1 superseded, KR-15 with its deviation, the note in "Partia", the
  sheet refused for a draft, marketing's "Skład INCI" of v2 and of v1), the print checked with
  `page.emulateMedia({ media: "print" })` (toolbar and note hidden). The existing captures that
  change: the "Partia" region captures of `formula-batch.spec.ts` (the action or the note) and the
  marketing page `KN-07 details, marketing` (the new section); the exact list comes from a full
  run in the container before the CI wave.
- **Rationale**: the screenshot rules of this product (region captures locally, page baselines
  from one CI run).
