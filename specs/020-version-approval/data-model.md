# Data model: Version approval

The prototype's shapes for US-05 (#20); the conceptual model is `docs/domain-model.md`. Totals
are thousandths of a percent (BR-03); dates are ISO dates.

## Formula version (extended)

| Field | Meaning | Rule |
|---|---|---|
| `editors` | people who changed the composition or the product type, the author first | FR-011; grows on every change by a new person |
| `deviations` | the latest deviation per ingredient | R2 |
| `history` | approval events, oldest first | FR-012; never changed, only appended |
| `acknowledgements` | warning acknowledgements of the approval | empty until approved |
| `deviationAccepted` | approved with an accepted deviation (US-04) | set on approval |

## Deviation

| Field | Meaning |
|---|---|
| `inci` | the ingredient |
| `total` | the ingredient's total when requested, replaced by its total when accepted (thousandths) |
| `lapsed` | the accepted deviation lapsed: the ingredient's total rose above `total`; it stays lapsed |
| `justification` | the author's reason |
| `requestedBy`, `requestedAt` | the author and the date |
| `decision` | null, or `{ accepted, by, at, comment }`; a comment is required when not accepted |

State (computed by `deviationState`): `pending` (no decision), `rejected`, `accepted`, `lapsed`
(accepted and either `lapsed` or the current total above `total`). The mock sets `lapsed` when a
change of the composition raises the total above `total`, so a later fall does not restore it.

## Approval event

`{ type, by, at }` with, per type: `submitted`; `withdrawn`; `returned` + `comment`;
`deviation-requested` + `inci`, `total`, `justification`; `deviation-accepted` + `inci`, `total`;
`deviation-rejected` + `inci`, `comment`; `approved` + `acknowledged` (INCI names).

## Acknowledgement

`{ inci, by, at }` – one per ingredient with a warning at approval (FR-29, BR-08).

## Formula summary (extended)

`deviationPending`: the open version has a pending deviation request; always false for marketing.

## Rules the mock enforces

| Action | Who | Refused when |
|---|---|---|
| submit | the author (`formulas.edit`) | not a draft; total outside 100,00 % ±0,01 % |
| withdraw | the author | not submitted |
| approve | `formulas.review`, not an editor | not submitted; a legal excess; an internal excess without an accepted, not lapsed deviation; a warning not acknowledged |
| return | `formulas.review`, not an editor | not submitted; no comment |
| request deviation | the author | not draft or submitted; the ingredient not over its internal limit, or over its legal limit; a pending request exists |
| decide deviation | `deviations.decide`, not an editor | no pending request; rejection without a comment |
| any of the above | – | the state sent differs from the current one (409) |

On approval: state `approved`, approver and date, applied limits = each ingredient's effective
limit now (BR-16), acknowledgements, `deviationAccepted` when an accepted deviation was needed;
the previous approved version becomes `superseded` (FR-32).
