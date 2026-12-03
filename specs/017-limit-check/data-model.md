# Data model: Live limit check, product type of a version and the compliance flag

Prototype schemas in `web/src/domain/` (Zod). Terms from `docs/GLOSSARY.md`. Not a contract:
the logical model comes at P3 (`af-derive-model`). Builds on
`specs/006-walking-skeleton/data-model.md`, `specs/011-raw-material-catalogue/data-model.md`
and `specs/014-formula-editor/data-model.md`.

## Formula and formula version (`domain/formula.ts`)

| Change | Rule |
|---|---|
| `Formula.productType` removed | the type belongs to the version (FR-27, research R3) |
| `FormulaVersion.productType`: `leave-on` \| `rinse-off` | set at creation (v1 takes the type of "Nowa receptura"); changed only on a draft by its author |
| `FormulaVersion.notCompliant` | computed by the API on every read for the approved version (R4); false otherwise |
| `FormulaSummary.productType` | the version in force's, otherwise the open version's |

**Product type input** (`PATCH /api/formulas/:number/versions/:version`): `{ productType }`;
answers the formula with the versions the person may see. 403 unless the author of the version;
409 "Wersja nie jest robocza, więc jej typu produktu nie można zmienić." for a submitted,
approved or superseded version; the same type answers unchanged; a change sets `changedAt` to
today.

## Formula composition (`domain/composition.ts`)

| Field | Type | Rule |
|---|---|---|
| ingredients | `{ id, inci, limits: { kind, productType, form }[] }[]` | one per INCI of the lines, with the dictionary's limits of both product types as they are now (R2) |
| appliedLimits | `{ inci, limit: EffectiveLimit }[]` \| null | the applied limits of an approved or superseded version; null otherwise |

Phases and lines are unchanged.

## Applied limit (mock store)

| Field | Type | Rule |
|---|---|---|
| key | `${number}/${version}` | approved and superseded versions only |
| inci | string | each ingredient of the version |
| limit | EffectiveLimit | `missing`, `not-restricted`, `number` (value, kind, withCondition) or `text` (texts) as it applied at approval (BR-16) |

Seed: the dictionary's effective limits for the version's product type; BL-05 v1 Xanthan Gum is
`{ state: "number", value: 2, kind: "internal", withCondition: false }` (invented history).

## Ingredient check (`domain/limit-check.ts`, computed)

| Field | Type | Meaning |
|---|---|---|
| inci | string | the ingredient's INCI name |
| total | integer, thousandths of % | the sum of its lines, a q.s. line with its computed share (none on overflow) |
| limit | EffectiveLimit | the limit that applies for the product type (BR-05) |
| exceeded | `{ kind, value, excess }` \| null | `legal` when the total is above the legal number, else the effective number's kind when above it; `value` and `excess` in thousandths |
| warning | `{ kind: "missing" }` \| `{ kind: "text", texts }` \| null | a missing limit or the text conditions (BR-08); never for "not restricted" alone |

Order: legal exceeded, internal exceeded, warning, the rest; then decreasing total, then INCI.
A comparison is `total > value` in thousandths (equal is within).

## Compliance issue (`complianceIssues`, computed)

| Field | Type | Meaning |
|---|---|---|
| inci | string | the flagged ingredient |
| total | thousandths | its total |
| applied | EffectiveLimit | the applied limit (`missing` when none was recorded) |
| current | `{ value, kind }` | the current numeric effective limit |

An ingredient is an issue when `total > current.value` and (`applied` is not a number or
`current.value < applied.value`). A version is flagged when it is the approved one and has at
least one issue.

## Impact of a lower limit

`POST /api/ingredients/:id/limits/:kind/:productType/impact` `{ form: LimitForm }` →
`{ number, version }[]`: the approved versions of that product type that would have an issue for
the ingredient with `form` in place of the current limit, ordered by number. 403 unless
`ingredients.edit`; 404 for an unknown ingredient.

## Rules the mock enforces

- Only the author of a draft changes its product type (403 / 409 as above).
- `notCompliant` is never stored; every read of `/api/formulas` and `/api/formulas/:number`
  computes it.
- Marketing gets no composition (unchanged), so neither the check nor the applied limits.
