"""The rules of an ingredient's limits, without a database (BR-05, BR-08, FR-28; research R7).

They follow prototype v1 (`web/src/domain/ingredient.ts`): the effective limit of a product type
is the lowest number (the legal one on a tie, since no deviation is possible from it), with the
text conditions to acknowledge, legal first; without a number, the text conditions; otherwise not
restricted; with no limit at all, missing.
"""

from __future__ import annotations

import datetime
from collections.abc import Iterable, Sequence
from dataclasses import dataclass, field
from decimal import Decimal
from enum import StrEnum
from typing import Protocol


class LimitKind(StrEnum):
    LEGAL = "legal"
    INTERNAL = "internal"


class ProductType(StrEnum):
    LEAVE_ON = "leave_on"
    RINSE_OFF = "rinse_off"


class LimitFormType(StrEnum):
    NUMBER = "number"
    TEXT = "text"
    NOT_RESTRICTED = "not_restricted"


class AppliedLimitState(StrEnum):
    MISSING = "missing"
    NOT_RESTRICTED = "not_restricted"
    NUMBER = "number"
    TEXT = "text"


KIND_ORDER = (LimitKind.LEGAL, LimitKind.INTERNAL)
TYPE_ORDER = (ProductType.LEAVE_ON, ProductType.RINSE_OFF)


class LimitLike(Protocol):
    """A limit as the rules read it (a row of ingredient_limit, or a previewed one)."""

    @property
    def limit_kind_code(self) -> str: ...
    @property
    def product_type_code(self) -> str: ...
    @property
    def limit_form_code(self) -> str: ...
    @property
    def max_share_pct(self) -> Decimal | None: ...
    @property
    def condition_desc(self) -> str | None: ...


class VerifiedLike(LimitLike, Protocol):
    @property
    def verification_date(self) -> datetime.date | None: ...


@dataclass(frozen=True)
class Condition:
    limit_kind_code: LimitKind
    condition_desc: str


@dataclass(frozen=True)
class Effective:
    """The limit that applies for a product type (canon EffectiveLimit)."""

    state: AppliedLimitState
    max_share_pct: Decimal | None = None
    limit_kind_code: LimitKind | None = None
    conditions: tuple[Condition, ...] = field(default_factory=tuple)


def kind_rank(kind: str) -> int:
    return KIND_ORDER.index(LimitKind(kind))


def effective_limit(limits: Iterable[LimitLike], product_type: str) -> Effective:
    of_type = [limit for limit in limits if limit.product_type_code == product_type]
    if not of_type:
        return Effective(AppliedLimitState.MISSING)
    conditions = tuple(
        Condition(LimitKind(limit.limit_kind_code), limit.condition_desc)
        for limit in sorted(of_type, key=lambda limit: kind_rank(limit.limit_kind_code))
        if limit.limit_form_code == LimitFormType.TEXT and limit.condition_desc is not None
    )
    numbers = [
        limit
        for limit in of_type
        if limit.limit_form_code == LimitFormType.NUMBER and limit.max_share_pct is not None
    ]
    if numbers:
        lowest = min(numbers, key=lambda limit: (limit.max_share_pct, kind_rank(limit.limit_kind_code)))
        return Effective(
            AppliedLimitState.NUMBER,
            max_share_pct=lowest.max_share_pct,
            limit_kind_code=LimitKind(lowest.limit_kind_code),
            conditions=conditions,
        )
    if conditions:
        return Effective(AppliedLimitState.TEXT, conditions=conditions)
    return Effective(AppliedLimitState.NOT_RESTRICTED)


def oldest_verification(limits: Sequence[VerifiedLike]) -> datetime.date | None:
    """The oldest verification date; None when there is no limit or one has none."""
    dates = [limit.verification_date for limit in limits]
    if not dates or any(date is None for date in dates):
        return None
    return min(date for date in dates if date is not None)


def to_verify(limits: Sequence[VerifiedLike]) -> bool:
    """Waits for regulatory: a product type without a limit, or a limit nobody verified."""
    missing = any(effective_limit(limits, kind).state == AppliedLimitState.MISSING for kind in TYPE_ORDER)
    return missing or any(limit.verification_date is None for limit in limits)


def limit_order(limit: LimitLike) -> tuple[int, int]:
    """Legal before internal, leave-on before rinse-off."""
    return kind_rank(limit.limit_kind_code), TYPE_ORDER.index(ProductType(limit.product_type_code))
