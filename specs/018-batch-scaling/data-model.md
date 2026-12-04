# Data model: Batch scaling and batch cost

Prototype schemas in `web/src/domain/` (Zod). Terms from `docs/GLOSSARY.md` (batch). Not a
contract: the logical model comes at P3 (`af-derive-model`). Builds on
`specs/014-formula-editor/data-model.md`.

## Composition line (`domain/composition.ts`)

| Change | Rule |
|---|---|
| `rawMaterial.price`: number | the catalogue's price in PLN/kg as it is now (> 0, 2 decimals) |
| `rawMaterial.priceDate`: ISO date | the date of that price |

## Batch size (`domain/batch.ts`)

| Field | Type | Rule |
|---|---|---|
| text | string | a number with a comma or a dot |
| unit | `g` \| `kg` | kg: up to 3 decimals; g: up to 1 decimal |
| size | integer, decigrams | 10 dg (1 g) ≤ size ≤ 10 000 000 dg (1 000 kg) |

Address form (`?batch=`): `<number><unit>` (`5kg`, `250kg`, `1500g`); default `5kg`.

## Batch (`batchOf`, computed, never stored)

| Field | Type | Meaning |
|---|---|---|
| size | decigrams | the batch size |
| unit | `g` \| `kg` | `g` up to 10 kg, `kg` above (display and rounding) |
| lines | `{ lineId, mass, cost }[]` | mass in dg rounded half up to 1 dg (`g`) or 10 dg (`kg`); cost in grosze, half up; both null for a q.s. line without a share |
| total | decigrams | the sum of the masses |
| difference | decigrams | total − size (signed) |
| cost | grosze | the sum of the line costs |
| costPerKg | grosze | cost × 10 000 / size, half up |
| complete | boolean | false when a line has no mass |
| oldestPriceDate | ISO date \| null | the oldest `priceDate` of the lines' raw materials |

Formulas: `mass = share (thousandths of %) × size / 100 000`; `cost = mass (dg) × price (gr/kg) /
10 000`.
