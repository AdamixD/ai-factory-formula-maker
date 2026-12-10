"""The effective limit and the verification state without a database (BR-05, BR-08; research R7)."""

from __future__ import annotations

import datetime
from dataclasses import dataclass
from decimal import Decimal

from app.ingredients.limits import (
    AppliedLimitState,
    Condition,
    LimitKind,
    effective_limit,
    oldest_verification,
    to_verify,
)


@dataclass(frozen=True)
class L:
    limit_kind_code: str
    product_type_code: str
    limit_form_code: str
    max_share_pct: Decimal | None = None
    condition_desc: str | None = None
    verification_date: datetime.date | None = datetime.date(2026, 1, 1)


def test_no_limit_is_missing() -> None:
    assert effective_limit([], "leave_on").state == AppliedLimitState.MISSING


def test_the_lowest_number_applies_and_a_tie_names_the_legal_one() -> None:
    limits = [
        L("internal", "leave_on", "number", Decimal("0.5")),
        L("legal", "leave_on", "number", Decimal("0.5")),
    ]

    found = effective_limit(limits, "leave_on")

    assert (found.state, found.max_share_pct, found.limit_kind_code) == (
        AppliedLimitState.NUMBER,
        Decimal("0.5"),
        LimitKind.LEGAL,
    )


def test_a_number_keeps_the_text_conditions_legal_first() -> None:
    limits = [
        L("internal", "leave_on", "text", condition_desc="internal note"),
        L("legal", "leave_on", "number", Decimal("1")),
    ]

    found = effective_limit(limits, "leave_on")

    assert found.state == AppliedLimitState.NUMBER
    assert found.conditions == (Condition(LimitKind.INTERNAL, "internal note"),)


def test_without_a_number_the_texts_apply_and_otherwise_not_restricted() -> None:
    texts = [
        L("internal", "rinse_off", "text", condition_desc="b"),
        L("legal", "rinse_off", "text", condition_desc="a"),
    ]
    free = [L("legal", "rinse_off", "not_restricted")]

    assert [c.condition_desc for c in effective_limit(texts, "rinse_off").conditions] == ["a", "b"]
    assert effective_limit(free, "rinse_off").state == AppliedLimitState.NOT_RESTRICTED


def test_verification_state() -> None:
    both = [
        L("legal", "leave_on", "not_restricted"),
        L("legal", "rinse_off", "not_restricted", verification_date=datetime.date(2025, 5, 1)),
    ]
    unverified = [*both, L("internal", "leave_on", "number", Decimal("1"), verification_date=None)]

    assert oldest_verification(both) == datetime.date(2025, 5, 1)
    assert to_verify(both) is False
    assert oldest_verification(unverified) is None
    assert to_verify(unverified) is True
    assert to_verify(both[:1]) is True  # rinse-off missing
    assert oldest_verification([]) is None
