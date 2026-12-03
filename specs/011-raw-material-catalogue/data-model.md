# Data model: Raw material catalogue and ingredient dictionary with limits

Prototype schemas in `web/src/domain/` (Zod). Terms from `docs/GLOSSARY.md`. Not a contract:
the logical model comes at P3 (`af-derive-model`).

## Change (who and when, NFR-02)

| Field | Type | Rule |
|---|---|---|
| by | PersonRef \| null | null = initial load ("Wczytanie początkowe") |
| at | ISO date-time | |

## Ingredient (`domain/ingredient.ts`)

| Field | Type | Rule |
|---|---|---|
| id | slug `^[a-z0-9-]+$` | from the INCI name at creation; never changes (a rename keeps it) |
| inci | string, 1–120 chars, trimmed | unique ignoring case and surrounding spaces (FR-011) |
| limits | Limit[] | at most one per (kind, productType) (BR-21); missing = absent |
| changed | Change | |

## Limit

| Field | Type | Rule |
|---|---|---|
| kind | `legal` \| `internal` | |
| productType | `leave-on` \| `rinse-off` | `ProductTypeSchema` of `domain/formula.ts` |
| form | `{ type: "number", value }` \| `{ type: "text", text }` \| `{ type: "not-restricted" }` | value: 0 < v ≤ 100, at most 3 decimals (BR-03 precision); text: 1–200 chars |
| source | string, 1–200 chars | |
| verifiedAt | ISO date \| null | not in the future when set by a person; null = not verified |
| changed | Change | |

**Effective limit** (per product type, `effectiveLimit`): `missing` | `not-restricted` |
`{ number, value, kind, withCondition }` | `{ text, texts: [{ kind, text }] }` (research R2).

**IngredientSummary** (list): id, inci, `leaveOn` and `rinseOff` effective limits, `verifiedAt`
(oldest, null when any limit lacks one or there is none), `toVerify`, `rawMaterialCount`.

**IngredientDetails**: the ingredient plus `rawMaterials: [{ code, tradeName, active }]`.

## Raw material (`domain/raw-material.ts`)

| Field | Type | Rule |
|---|---|---|
| code | `^S-\d{3,}$` | assigned by the system, never reused (R6) |
| tradeName | string, 1–120 | |
| function | string, 1–80 | |
| supplier | string, 1–120 | |
| price | number, > 0, ≤ 2 decimals | PLN/kg |
| priceDate | ISO date | set to today when the price changes |
| active | boolean | FR-04 |
| composition | `[{ ingredientId, inci, share: 100 }]`, exactly one item | BR-15 |
| changed | Change | |

**RawMaterialSummary** (list): code, tradeName, inci, function, supplier, price, priceDate,
active, inUse.

**RawMaterialDetails**: the raw material plus `usedIn: [{ number, name, versions: number[] }]`
(R1); `inUse = usedIn.length > 0`.

**Inputs**: `RawMaterialInput` { tradeName, function, supplier, price, ingredientId };
`IngredientInput` { inci }; `LimitInput` { form, source, verifiedAt } (missing = DELETE).

## Rules enforced by the mock

| Rule | Response |
|---|---|
| no session / no right | 401 / 403 |
| invalid input | 400 `{ field, message }` |
| delete or change the ingredient of a used raw material (BR-14, BR-22) | 409 `{ message }` |
| rename or delete an ingredient a raw material consists of (BR-23) | 409 `{ message }` |
| an ingredient name that exists | 409 `{ field: "inci", message }` |

## State of a raw material

active ⇄ inactive (senior technologist); deleted only when `usedIn` is empty
(docs/domain-model.md, raw material lifecycle).
