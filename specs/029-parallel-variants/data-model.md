# Data model: Parallel variants and the comparison of two variants

The prototype's schemas in `web/src/domain/`; the logical model follows at P3 (`af-derive-model`).
Terms as in `docs/GLOSSARY.md` (variant, not selected, variant comparison).

## Formula version (changed)

| Field | Type | Rule |
|---|---|---|
| version | integer ≥ 1 | the version number |
| letter | "A"…"Z" or null | every draft, submitted and not-selected version has one; null only for versions approved before variants (sample data) (R2) |
| state | draft, submitted, approved, superseded, **not_selected** | not_selected is final and read-only (BR-25) |
| history | approval events | gains `created`, `not-selected`, `deviation-expired` (R3) |

Derived: **key** = number + letter ("3B", "2"); **name** = "v3" when approved or superseded, else
"v3 A"; **variant note** = "wariant B" for an approved or superseded version with a letter.

### Rules (formula level)

- Open variants (draft, submitted) all have one version number: the one after the latest approved
  or superseded number, or 1 without one (BR-10).
- Keys are unique within a formula; at most one version is approved.
- A version number with an approved variant has no open variants (BR-25).

### History events (new)

| Type | Fields | Label |
|---|---|---|
| created | by, at, from (the source's key, e.g. "2", "1A") | "Utworzony z v2" |
| not-selected | by (approver), at, selected (the approved key) | "Wariant niewybrany" – "zatwierdzono v3 (wariant B)" |
| deviation-expired | by (approver), at, inci | "Prośba o odstępstwo wygasła" – "Phenoxyethanol – wariant niewybrany" |

### Deviation (changed)

`expired`: true for a request that was still waiting when its variant became not selected; it is
no longer pending and is shown as "Prośba wygasła" (glossary: expired deviation request; BR-25).

## State transitions (added to US-05)

```text
(start variant) → draft            source: version in force, else a chosen open variant
draft     → not_selected            another variant of the number is approved
submitted → not_selected            another variant of the number is approved
```

## Formula summary (changed)

`inProgress`: `{ version, letter (one variant only, else null), count, state (furthest of draft
and submitted), states (draft | submitted | deviation, one per variant, distinct) }` or null;
`author`: the open variants' authors, comma-separated, without repeats; `changedAt`: the latest
change of any open variant; `deviationPending`: any open variant has a pending request.

## Variant comparison (computed)

| Field | Type | Rule |
|---|---|---|
| left, right | version keys | two different versions of one formula |
| rows | list | one per matched line or unmatched line |
| row.code, tradeName | raw material | matched by code (R8) |
| row.left / row.right | { phase, share, qs } or null | null when the line is on the other side only |
| row.markers | only-left, only-right, share, phase | none for an unchanged row |
| row.difference | thousandths or null | right − left when both sides have the line and the shares differ |
| identical | boolean | no row has a marker ("Brak różnic") |

## Usage of a raw material (changed)

`versions`: version names ("v3 A", "v3 B", "v2") instead of numbers.
