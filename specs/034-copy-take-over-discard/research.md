# Research: Copy a formula, take over and discard a draft

Decisions of the design (US-09, #34). Product decisions are in the spec's Clarifications.

## R1 – A discarded variant is a version in the state `discarded`

- **Decision**: `VERSION_STATES` gains `discarded`. A discarded version keeps its number, letter,
  product type, author, editors, dates and history (with a new event `discarded`, by and at), and
  loses its composition (removed from the store) and its deviation requests and acknowledgements
  (emptied). It is not open (`isOpen` stays draft or submitted), so the refinements of BR-10 and
  every summary of open variants ignore it; its letter stays in `formula.versions`, so
  `nextVariant` never gives it again (FR-005).
- **Rationale**: "Wersje" shows the row from the same list as every other version; the letter rule
  of US-06 holds without a separate counter; the audit trail (NFR-02) keeps who and when.
- **Alternatives**: deleting the version and keeping a highest-letter counter per version number
  (rejected: the trace in "Wersje" needs the record anyway); a separate list of discarded
  variants on the formula (rejected: two lists for one table).

## R2 – A discarded formula leaves only its reserved number

- **Decision**: when the discarded variant was the last version of a formula that is not
  discarded, and the formula has no approved or superseded version (only drafts can be
  discarded, and a not-selected variant exists only beside an approved one), the mock removes the
  formula with all its compositions from `formulas` and records `reservedNumbers: Map<number,
  {by, at, formula}>` in the store, the formula kept as the record of the discard (BR-26, NFR-02). `POST /api/formulas` and the copy refuse a number in use or reserved;
  the reserved refusal names the date and the person (FR-006, FR-007). The answer of the discard
  is `{ formula: null }`, and the screen opens the formula list with a message.
- **Rationale**: the product owner chose a reserved number without a list of discarded formulas
  (Clarifications 3, 6); nothing else needs the discarded formula.
- **Alternatives**: keeping the formula with only discarded versions and filtering it everywhere
  (rejected: every read path would need the filter).

## R3 – New history events

- **Decision**: `ApprovalEventSchema` gains `taken-over` (`from`: the previous author),
  `discarded` and `copied` (`formula`: the source's number, `version`: the source's name at the
  time of the copy, such as "v3 B"). `created` keeps the key of its source; when that source is
  discarded, its name shows "(odrzucony)" (FR-005).
- **Rationale**: the copy's source lives in another formula and may later be approved under
  another name ("v3"); the record keeps what was copied, as the grilling put it ("Skopiowana z
  KN-07 v3 B").
- **Alternatives**: a key and a lookup in the source formula (rejected: one more read for a
  history cell, and the source formula may itself be discarded).

## R4 – Polish texts without declined names

- **Decision**: a person's name is data in the nominative and is never declined; texts put it
  after a colon or in its own column: "Historia" shows the event "Przejęty" with the taker in
  "Osoba" and "poprzedni autor: Tomasz Wróbel" in "Szczegóły"; "Wersje" shows under the
  "Odrzucony" badge "odrzucenie: Tomasz Wróbel, 15 gru 2026"; the reserved number reads "Numer
  TN-03 należał do receptury odrzuconej 15 gru 2026 (odrzucenie: Kamil Duda). Podaj inny numer."
- **Rationale**: the prototype has no declension of names and no grammatical gender of people;
  "Przejęty od Tomasza Wróbla" and "przez Kamila Dudę" need both (NFR-01 asks for correct
  Polish). The grilling's wording is kept apart from the case of the name.
- **Alternatives**: a declension table for the sample people (rejected: wrong for real names
  later, out of scope for a prototype).

## R5 – Mock endpoints

- **Decision**: three version actions next to those of US-05, all with the expected state (and,
  for the take-over, the expected author) to refuse a stale page:
  - `POST /api/formulas/:number/versions/:version/take-over` `{ state, author }` → the formula;
  - `POST /api/formulas/:number/versions/:version/discard` `{ state }` → `{ formula: Formula | null }`;
  - `POST /api/formulas/:number/versions/:version/copy` `{ number, name }` → 201 the new formula.
  The rules (`mayTakeOver`, `mayDiscard`, `mayCopy`, `discardsFormula`) live in
  `domain/draft.ts`, used by the mock and the screens (as `domain/variant.ts` in US-06).
- **Rationale**: the same shape as submit and withdraw; the copy belongs to its source version.
- **Alternatives**: `DELETE` on the version path (rejected: the version is not deleted, it becomes
  a record).

## R6 – Discarded versions on the screens

- **Decision**: "Wersje" shows a discarded row with its name as plain text (no link), no tick box,
  the badge "Odrzucony" (neutral) with the line of R4, and "–" in "Zatwierdzenie". The version a
  page opens with, the address `?version=`, the choice in "Skład", "Porównanie" and the sources
  of "Nowy wariant" skip discarded versions (an address naming one behaves as an unknown
  version). Marketing never receives them (only approved versions).
- **Rationale**: FR-009; a discarded version has no composition to show.

## R7 – Where the actions sit

- **Decision**: "Przejmij wariant" and "Odrzuć wariant" (outline buttons; the discard's confirm
  button is destructive) join the action row of "Zatwierdzanie" (`Approval.tsx`,
  `useApproval.tsx`), as the grilling's defaults say. "Kopiuj recepturę" joins "Porównaj" and
  "Nowy wariant" above the "Wersje" table and copies the version shown (named in its dialog):
  both start a new composition from an existing one, and the page header stays without actions.
  Each action opens a dialog of the catalogue; the copy dialog reuses the number and name rules
  and messages of "Nowa receptura" (`FormulaInputSchema`).
- **Rationale**: the defaults of the grilling; one place for "start from this version".
- **Alternatives**: the page header (rejected: it would change every page-level screenshot of a
  formula page for a technologist, and the header has no actions elsewhere in the product).

## R8 – Tests and screenshots

- **Decision**: unit tests of `domain/draft.ts`; mock tests of the three endpoints and of the
  reserved number on create; feature tests of the actions, dialogs, the discarded row and the
  history entries; one end-to-end file `formula-drafts.spec.ts` with `checkState` region captures
  of the take-over dialog, the history after a take-over, the discard dialogs (a variant and a
  whole formula), the discarded row in "Wersje", the reserved number refusal and the copy dialog
  with the copied formula's history; rendered locally in the CI Playwright image, two identical
  runs. A dialog is captured as a fragment (the question of a confirmation, the header of the
  copy): its translucent edge showed the page behind and its fields sat half a pixel apart between
  runs (CI run 47371801298). Sample data do not change; page baselines that show "Zatwierdzanie" of one's own draft
  (new "Odrzuć wariant") or the "Wersje" actions of a technologist (new "Kopiuj recepturę") change
  and are taken from one CI run (`npm run e2e:accept`), all diffs reviewed at once.
- **Rationale**: Clarification 7; the screenshot rules of the handoff.
