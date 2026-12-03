# Data model: Formula editor

Prototype schemas in `web/src/domain/` (Zod). Terms from `docs/GLOSSARY.md`. Not a contract:
the logical model comes at P3 (`af-derive-model`). Formula and formula version are unchanged
from `specs/006-walking-skeleton/data-model.md`; this story adds their creation and the
composition.

## Formula input (`domain/formula.ts`)

| Field | Type | Rule |
|---|---|---|
| number | string | trimmed and in capitals, then `^\p{Lu}{1,4}-\d{1,4}$` (FormulaNumberSchema); unique among formulas (409 otherwise, BR-12) |
| name | string, 1–120, trimmed | |
| productType | `leave-on` \| `rinse-off` | |

Creating answers the new formula: one version `{ version: 1, state: "draft", author: the
creator, createdAt: today, changedAt: today, approver: null, approvedAt: null, … }` and the
composition below with three empty phases.

## Formula composition (`domain/composition.ts`)

The glossary's "formula composition" (the phases and lines of one version); `Composition` in the
code is short for it and never means a raw material's composition.

| Field | Type | Rule |
|---|---|---|
| number | FormulaNumber | |
| version | integer ≥ 1 | |
| phases | Phase[] | 1–5, letters unique, ordered A→E (BR-13) |

## Phase

| Field | Type | Rule |
|---|---|---|
| letter | `A` \| `B` \| `C` \| `D` \| `E` | never changes; adding takes the first free letter |
| description | string, 0–60, trimmed | new A, B, C: "wodna", "olejowa", "chłodzenia (cool-down)"; a later phase starts empty |
| lines | Line[] | ordered by the author (BR-24); a raw material at most once per phase |

## Line

| Field | Type | Rule |
|---|---|---|
| id | `^l-\d+$` | given by the mock, never reused |
| rawMaterial | `{ code, tradeName, inci, function, active }` | read from the catalogue at every answer (a later change of the trade name or state shows at once) |
| share | number \| null | 0 < share ≤ 100, at most 3 decimals (BR-03); null exactly when `qs` |
| qs | boolean | only when the raw material is water (inci Aqua); at most one per composition (BR-02) |

**Line input** (`POST …/lines`, `PUT …/lines/:id`): `{ phase, rawMaterialCode, share, qs }` with
`share` required unless `qs`; the raw material must exist and, for a new line or a changed raw
material, be active (FR-04).

**Phase input**: `PATCH …/phases/:letter` `{ description }`.

## Total (`totalOf`, research R1–R2)

| Field | Type | Meaning |
|---|---|---|
| total | integer, thousandths of % | sum of all shares, the q.s. share included; with `overflow` the sum of the others |
| qs | `{ lineId, share: thousandths \| null }` \| null | the computed q.s. share; null share with `overflow` |
| status | `within` \| `missing` \| `excess` \| `overflow` | `within`: \|total − 100 000\| ≤ 10 (BR-01) |
| difference | integer, thousandths | \|total − 100 000\| (the excess of the others with `overflow`) |

## Rules the mock enforces (409 unless noted)

- Only a person with `formulas.edit` creates a formula (403); a duplicate number is refused
  (field `number`).
- Only the author of a draft version changes its composition (403 for others; 409 "Wersja nie
  jest robocza" for a submitted, approved or superseded version).
- Adding a phase when A–E exist; removing a phase with lines or the last phase.
- A raw material already in the target phase (field `rawMaterialCode`, BR-24).
- An inactive raw material for a new line or as a changed raw material (field
  `rawMaterialCode`, FR-04); an existing line of an inactive raw material may change its share
  or phase, or be removed.
- `qs` for a raw material that is not water (400, field `qs`); a second q.s. line (field `qs`).
- Moving the first line up or the last line down.
- Every accepted change sets the version's `changedAt` to today.

## Catalogue derived from the lines (research R4)

`usedIn` of a raw material (number, name, version numbers) and its delete rule come from the
lines of every version (replacing `mocks/data/usage.ts`).
