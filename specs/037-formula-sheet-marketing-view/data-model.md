# Data model: Formula sheet preview and marketing view

Nothing new is stored; the sample data do not change (FR-013). Two computed views and one mock
endpoint.

## Formula sheet (computed, `domain/sheet.ts`)

| Field | Meaning |
|---|---|
| `number`, `name` | the formula's |
| `version` | the version number ("v2"), never a letter |
| `productType` | the version's product type (Polish label on screen) |
| `batch` | `{ size, unit }` in decigrams, as `batchOf` |
| `supersededBy` | `{ version, approvedAt }` for a superseded version, otherwise null (R3) |
| `phases[]` | `{ letter, description, lines[] }`, in the composition's order |
| `phases[].lines[]` | `{ id, inci, share (thousandths, q.s. computed), qs, mass (decigrams) }` |
| `total` | `{ share, mass }`: the total share and the sum of the masses |
| `deviations[]` | accepted deviations: `{ inci, total, by, at }` |
| `approval` | `{ by, at }`: the approver and the approval date |

Rules: `mayHaveSheet(version)` ⇔ state `approved` or `superseded` (BR-20). Masses equal those of
"Partia" for the same size (FR-004).

## INCI list (computed, `domain/inci.ts`)

- `inciTotals(phases)`: one entry per INCI key (case and spaces ignored) with the sum of its
  shares in thousandths; a q.s. line counts with the computed water share.
- `inciListOf(phases)`: the names of `inciTotals`, by total descending, equal totals by name
  (`localeCompare` "pl").

## Mock endpoint

`GET /api/formulas/:number/versions/:version/inci` → `200 { inci: string[] }`

- any role with `formulas.view`; 401 without a session;
- 404 when the formula or version does not exist, or the version is not approved or superseded
  (marketing never learns of other versions).
