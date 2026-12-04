# Data model: Copy a formula, take over and discard a draft

The prototype's data on mocks (stage P1; no `contracts/` before P3). Builds on
`specs/029-parallel-variants/data-model.md`.

## Formula version (`web/src/domain/formula.ts`)

| Field | Change | Rule |
|---|---|---|
| `state` | gains `discarded` | only from `draft`, by the author (BR-26; research R1) |
| `letter` | unchanged | a discarded variant keeps it; never given again (BR-10) |
| `author` | changes on a take-over | the taker (FR-23) |
| `editors` | the taker is added on a take-over | the previous author stays (BR-09) |
| `deviations`, `acknowledgements` | emptied on a discard | – |
| `history` | new events below | oldest first (NFR-02) |

Refinements: a `discarded` version has a letter, no approver and no approval date; it is not open,
so the open-variant rules of BR-10 ignore it. A formula keeps at least one version that is not
discarded (otherwise it is itself discarded, below).

## History events (`web/src/domain/approval.ts`, `ApprovalEventSchema`)

| Type | Fields (besides `by`, `at`) | Shown as (Zdarzenie · Szczegóły) |
|---|---|---|
| `taken-over` | `from`: the previous author (person) | "Przejęty" · "poprzedni autor: Tomasz Wróbel" |
| `discarded` | – | "Odrzucony" · "–" (kept on the record; the row in "Wersje" shows it) |
| `copied` | `formula`: source number, `version`: source name at copy time ("v3 B") | "Skopiowana" · "z KN-07 v3 B" |

`created` (US-06) shows its source as "z v3 C (odrzucony)" when that source is discarded.

## Mock store (`web/src/mocks/store.ts`)

| Field | Meaning |
|---|---|
| `reservedNumbers: Map<string, { by: PersonRef; at: date; formula: Formula }>` | numbers of discarded formulas with who and when and the formula's record (versions and history, without compositions); never used again (BR-12, BR-26; research R2) |

A discarded version's composition is removed from `compositions`; a discarded formula is removed
from `formulas` with all its compositions and kept as the record of its reserved number.

## Rules (`web/src/domain/draft.ts`, new)

- `mayTakeOver(user, version)`: the user may edit formulas, the version is a draft, and its
  author is someone else.
- `mayDiscard(user, version)`: the user is the author, may edit formulas, and the version is a
  draft.
- `mayCopy(user, version)`: the user may edit formulas and the version is not discarded.
- `discardsFormula(formula, version)`: no approved or superseded version, and every other version
  is discarded.
- `reservedRefusal(number, reserved)`: "Numer TN-03 należał do receptury odrzuconej
  15 gru 2026 (odrzucenie: Kamil Duda). Podaj inny numer." (research R4; the date in the
  product's medium format).

## Mock endpoints (research R5)

| Method and path | Body | Answer | Refusals (409 / 422 with a Polish message) |
|---|---|---|---|
| `POST /api/formulas/:number/versions/:version/take-over` | `{ state, author }` | the formula | not a draft any more ("Wariant nie jest już szkicem."), another author than shown ("Wariant ma już innego autora."), one's own, no right |
| `POST /api/formulas/:number/versions/:version/discard` | `{ state, author }` | `{ formula: Formula \| null }` | not a draft any more, another author than shown, not the author, no right |
| `POST /api/formulas/:number/versions/:version/copy` | `{ number, name }` | 201 the new formula | discarded source, number in use or reserved (field `number`), invalid fields |
| `POST /api/formulas` (US-03) | unchanged | unchanged | also a reserved number (field `number`) |
