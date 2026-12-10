"""The compliance flag of a version in force, without a database (BR-16, FR-37; research R8).

A version in force is not compliant with the current limits when, for an ingredient, its
ingredient total exceeds the current numeric effective limit and that limit is lower than the
limit applied at its approval, or the applied limit was not a number (missing, a text condition or
not restricted). Prototype v1's `complianceIssues` (`web/src/domain/limit-check.ts`) is the
reference. Nothing is stored: the flag is computed on request.
"""

from __future__ import annotations

from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from decimal import ROUND_HALF_UP, Decimal

from app.ingredients.limits import AppliedLimitState, Effective

HUNDRED = Decimal(100)
THOUSANDTH = Decimal("0.001")


@dataclass(frozen=True)
class Line:
    """A formula line as the totals read it: its share (None for q.s.) and its raw material's
    composition, the share of each ingredient (by key) in % of the raw material."""

    share: Decimal | None
    qs: bool
    composition: Mapping[int, Decimal] = field(default_factory=dict)


@dataclass(frozen=True)
class Applied:
    """The effective limit recorded for an ingredient at the version's approval."""

    state: AppliedLimitState
    max_share_pct: Decimal | None = None


def qs_share(lines: Iterable[Line]) -> Decimal:
    """The q.s. line's share: 100 % minus the other lines, 0 when they exceed 100 % (BR-02)."""
    others = sum((line.share for line in lines if not line.qs and line.share is not None), Decimal(0))
    return max(HUNDRED - others, Decimal(0))


def ingredient_totals(lines: Iterable[Line]) -> dict[int, Decimal]:
    """The total of each ingredient in % w/w of the version, rounded to thousandths (BR-04)."""
    lines = list(lines)
    qs = qs_share(lines)
    totals: dict[int, Decimal] = {}
    for line in lines:
        share = qs if line.qs else (line.share or Decimal(0))
        for ingredient, composition in line.composition.items():
            totals[ingredient] = totals.get(ingredient, Decimal(0)) + share * composition / HUNDRED
    return {key: total.quantize(THOUSANDTH, rounding=ROUND_HALF_UP) for key, total in totals.items()}


def not_compliant(total: Decimal, current: Effective, applied: Applied | None) -> bool:
    """BR-16 for one ingredient of a version in force; no applied limit counts as missing."""
    if current.state != AppliedLimitState.NUMBER or current.max_share_pct is None:
        return False
    if total <= current.max_share_pct:
        return False
    recorded = applied or Applied(AppliedLimitState.MISSING)
    if recorded.state == AppliedLimitState.NUMBER and recorded.max_share_pct is not None:
        return current.max_share_pct < recorded.max_share_pct
    return True
