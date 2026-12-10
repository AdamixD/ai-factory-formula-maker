"""The ingredient totals and BR-16 without a database (research R8)."""

from __future__ import annotations

from decimal import Decimal

from app.compliance.rules import Applied, Line, ingredient_totals, not_compliant, qs_share
from app.ingredients.limits import AppliedLimitState, Effective, LimitKind

D = Decimal


def number(value: str) -> Effective:
    return Effective(AppliedLimitState.NUMBER, max_share_pct=D(value), limit_kind_code=LimitKind.LEGAL)


def test_the_q_s_line_takes_what_the_others_leave() -> None:
    lines = [Line(D("30"), False, {1: D(100)}), Line(None, True, {2: D(100)})]

    assert qs_share(lines) == D(70)
    assert ingredient_totals(lines) == {1: D("30.000"), 2: D("70.000")}


def test_others_over_100_leave_the_q_s_line_nothing() -> None:
    assert qs_share([Line(D("60"), False), Line(D("50"), False), Line(None, True)]) == D(0)


def test_a_composition_share_scales_the_line_and_rounds_half_up() -> None:
    lines = [Line(D("0.333"), False, {1: D("50")}), Line(D("1"), False, {1: D("100")})]

    assert ingredient_totals(lines) == {1: D("1.167")}  # 0.1665 + 1 rounds half up


def test_br_16() -> None:
    assert not_compliant(D("0.8"), number("0.5"), Applied(AppliedLimitState.NUMBER, D("1"))) is True
    assert not_compliant(D("0.8"), number("0.9"), Applied(AppliedLimitState.NUMBER, D("1"))) is False
    assert not_compliant(D("2"), number("1"), Applied(AppliedLimitState.NUMBER, D("0.5"))) is False
    assert not_compliant(D("2"), number("1"), Applied(AppliedLimitState.TEXT)) is True
    assert not_compliant(D("2"), number("1"), None) is True
    assert not_compliant(D("2"), Effective(AppliedLimitState.TEXT), None) is False
