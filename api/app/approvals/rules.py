"""The rules of the approval steps, without a database (US-13 research R5, R7, R8).

They follow prototype v1 (`web/src/domain/approval.ts`): what refuses an approval (FR-14; BR-06,
BR-07), the warnings to acknowledge (FR-29, BR-08), why a deviation cannot be requested (FR-15),
which accepted deviations a change lapses (BR-07) and the code of a total outside 100 % ±0.01 %
(invariant `formula-total`, BR-01). The service and the invariant registry call them.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping, Sequence
from dataclasses import dataclass
from decimal import Decimal
from enum import StrEnum

from app.compositions.rules import Check, Total, TotalStatus
from app.ingredients.limits import LimitKind


class DeviationStatus(StrEnum):
    """The stages of a deviation (table deviation, rule Deviation Status; BR-07, BR-25)."""

    REQUESTED = "requested"
    ACCEPTED = "accepted"
    REJECTED = "rejected"
    LAPSED = "lapsed"
    EXPIRED = "expired"


REQUESTED = DeviationStatus.REQUESTED
ACCEPTED = DeviationStatus.ACCEPTED

TOTAL_CODES = {
    TotalStatus.MISSING: "total-missing",
    TotalStatus.EXCESS: "total-excess",
    TotalStatus.OVERFLOW: "total-overflow",
}


def total_refusal(total: Total) -> str | None:
    """The code of the invariant `formula-total` for a total that cannot be submitted, else None."""
    return TOTAL_CODES.get(total.status)


@dataclass(frozen=True)
class DeviationLike:
    """A deviation as the rules read it: its ingredient, status and the total it covers."""

    key: int
    ingredient_key: int
    status: str
    total: Decimal


def latest_by_ingredient(deviations: Iterable[DeviationLike]) -> dict[int, DeviationLike]:
    """The latest deviation of each ingredient; `deviations` come latest first."""
    found: dict[int, DeviationLike] = {}
    for deviation in deviations:
        found.setdefault(deviation.ingredient_key, deviation)
    return found


def covers(deviation: DeviationLike | None, total: Decimal) -> bool:
    """An accepted deviation covers the total it was accepted at, and any lower (BR-07)."""
    return deviation is not None and deviation.status == ACCEPTED and total <= deviation.total


def approval_refused(checks: Iterable[Check], deviations: Sequence[DeviationLike]) -> bool:
    """A legal excess always refuses; an internal one does without an accepted deviation that still
    covers the ingredient's total (FR-14; BR-06, BR-07; prototype `approvalBlocks`)."""
    latest = latest_by_ingredient(deviations)
    for check in checks:
        if check.exceeded is None:
            continue
        if check.exceeded.limit_kind_code == LimitKind.LEGAL:
            return True
        if not covers(latest.get(check.ingredient_key), check.total):
            return True
    return False


def warnings(checks: Iterable[Check]) -> set[int]:
    """The ingredients whose missing limit or text condition the approver acknowledges (FR-29)."""
    return {check.ingredient_key for check in checks if check.warning is not None}


def acknowledgement_refusal(warned: set[int], acknowledged: set[int | None]) -> str | None:
    """`warning-not-acknowledged` when a warning is left out, `acknowledgement-unknown` when an
    acknowledged ingredient is no warning of the version (None: not an ingredient of the dictionary)."""
    if not warned <= acknowledged:
        return "warning-not-acknowledged"
    if acknowledged - warned:
        return "acknowledgement-unknown"
    return None


def request_refusal(check: Check, deviations: Sequence[DeviationLike]) -> str | None:
    """Why no deviation can be requested for an ingredient of the version, else None (FR-15;
    prototype `deviationRequestRefusal`): over its legal limit, not over its internal one or
    covered by an accepted deviation, or a request waits."""
    if check.exceeded is not None and check.exceeded.limit_kind_code == LimitKind.LEGAL:
        return "deviation-legal-limit"
    if check.exceeded is None or check.exceeded.limit_kind_code != LimitKind.INTERNAL:
        return "deviation-not-needed"
    latest = latest_by_ingredient(deviations).get(check.ingredient_key)
    if latest is not None and latest.status == REQUESTED:
        return "deviation-pending"
    if covers(latest, check.total):
        return "deviation-not-needed"
    return None


def lapsed(deviations: Iterable[DeviationLike], totals: Mapping[int, Decimal] | None) -> list[int]:
    """The accepted deviations a change lapses: with the version's new ingredient totals, those
    whose ingredient's total rose above the accepted total (an ingredient no longer in the version
    counts as 0); with None (a product type change), all of them (BR-07, Q2)."""
    return [
        d.key
        for d in deviations
        if d.status == ACCEPTED and (totals is None or totals.get(d.ingredient_key, Decimal(0)) > d.total)
    ]
