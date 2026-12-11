"""The approval rules without a database (US-13 research R5, R7, R8), on the cases of prototype v1's
`web/src/domain/approval.test.ts` (FR-14, FR-15, FR-29; BR-06, BR-07)."""

from __future__ import annotations

from decimal import Decimal

from app.approvals import rules
from app.approvals.rules import DeviationLike
from app.compositions.rules import Check, Exceeded, LimitWarning, ShareLine, total_of
from app.ingredients.limits import AppliedLimitState, Effective, LimitKind

PHENOXYETHANOL = 1
SALICYLIC_ACID = 2
GLYCERIN = 3
PARFUM = 4


def check(
    key: int, total: str, exceeded: tuple[LimitKind, str] | None = None, warning: LimitWarning | None = None
) -> Check:
    over = (
        Exceeded(exceeded[0], Decimal(exceeded[1]), Decimal(total) - Decimal(exceeded[1]))
        if exceeded is not None
        else None
    )
    return Check(key, f"ingredient {key}", Decimal(total), Effective(AppliedLimitState.NUMBER), over, warning)


def deviation(
    status: str, total: str = "0.9", key: int = 10, ingredient: int = PHENOXYETHANOL
) -> DeviationLike:
    return DeviationLike(key=key, ingredient_key=ingredient, status=status, total=Decimal(total))


INTERNAL = check(PHENOXYETHANOL, "0.9", (LimitKind.INTERNAL, "0.8"))
LEGAL = check(SALICYLIC_ACID, "2.5", (LimitKind.LEGAL, "2"))


def test_a_legal_excess_always_refuses_approval() -> None:
    assert rules.approval_refused([LEGAL], [])
    assert rules.approval_refused([LEGAL], [deviation("accepted", "2.5", ingredient=SALICYLIC_ACID)])


def test_an_internal_excess_refuses_without_a_valid_accepted_deviation() -> None:
    assert rules.approval_refused([INTERNAL], [])
    assert rules.approval_refused([INTERNAL], [deviation("requested")])
    assert rules.approval_refused([INTERNAL], [deviation("rejected")])
    assert rules.approval_refused([INTERNAL], [deviation("lapsed")])
    assert rules.approval_refused([INTERNAL], [deviation("accepted", "0.85")])
    assert not rules.approval_refused([INTERNAL], [deviation("accepted")])
    assert not rules.approval_refused([check(GLYCERIN, "5")], [])


def test_the_latest_deviation_of_an_ingredient_counts() -> None:
    latest_first = [deviation("requested", key=11), deviation("accepted", key=10)]
    assert rules.approval_refused([INTERNAL], latest_first)


def test_every_warning_is_acknowledged_and_nothing_else() -> None:
    checks = [
        check(GLYCERIN, "5"),
        check(PARFUM, "0.2", warning=LimitWarning.TEXT),
        check(PHENOXYETHANOL, "0.5", warning=LimitWarning.MISSING),
    ]
    warned = rules.warnings(checks)
    assert warned == {PARFUM, PHENOXYETHANOL}
    assert rules.acknowledgement_refusal(warned, {PARFUM}) == "warning-not-acknowledged"
    assert (
        rules.acknowledgement_refusal(warned, {PARFUM, PHENOXYETHANOL, GLYCERIN}) == "acknowledgement-unknown"
    )
    assert rules.acknowledgement_refusal(warned, {PARFUM, PHENOXYETHANOL, None}) == "acknowledgement-unknown"
    assert rules.acknowledgement_refusal(warned, {PARFUM, PHENOXYETHANOL}) is None
    assert rules.acknowledgement_refusal(set(), set()) is None


def test_a_deviation_is_requested_only_over_an_internal_and_within_the_legal_limit_once_at_a_time() -> None:
    assert rules.request_refusal(INTERNAL, []) is None
    assert rules.request_refusal(INTERNAL, [deviation("requested")]) == "deviation-pending"
    assert rules.request_refusal(INTERNAL, [deviation("rejected")]) is None
    assert rules.request_refusal(INTERNAL, [deviation("lapsed")]) is None
    assert rules.request_refusal(INTERNAL, [deviation("accepted")]) == "deviation-not-needed"
    risen = check(PHENOXYETHANOL, "0.95", (LimitKind.INTERNAL, "0.8"))
    assert rules.request_refusal(risen, [deviation("accepted")]) is None
    assert rules.request_refusal(LEGAL, []) == "deviation-legal-limit"
    assert rules.request_refusal(check(GLYCERIN, "5"), []) == "deviation-not-needed"
    assert rules.request_refusal(None, []) == "ingredient-not-in-version"


def test_a_rise_of_the_total_lapses_an_accepted_deviation_a_fall_does_not() -> None:
    accepted = deviation("accepted")
    assert rules.lapsed([accepted], {PHENOXYETHANOL: Decimal("0.95")}) == [accepted.key]
    assert rules.lapsed([accepted], {PHENOXYETHANOL: Decimal("0.9")}) == []
    assert rules.lapsed([accepted], {PHENOXYETHANOL: Decimal("0.85")}) == []
    assert rules.lapsed([accepted], {}) == []
    assert rules.lapsed([deviation("requested")], {PHENOXYETHANOL: Decimal("0.95")}) == []


def test_a_product_type_change_lapses_every_accepted_deviation() -> None:
    assert rules.lapsed([deviation("accepted"), deviation("requested", key=11)], None) == [10]


def test_the_total_codes_of_the_invariant_formula_total() -> None:
    assert (
        rules.total_refusal(total_of([ShareLine(Decimal("70"), False), ShareLine(Decimal("29.98"), False)]))
        == "total-missing"
    )
    assert (
        rules.total_refusal(total_of([ShareLine(Decimal("70"), False), ShareLine(Decimal("30.02"), False)]))
        == "total-excess"
    )
    assert (
        rules.total_refusal(total_of([ShareLine(Decimal("101"), False), ShareLine(None, True)]))
        == "total-overflow"
    )
    assert rules.total_refusal(total_of([ShareLine(Decimal("70"), False), ShareLine(None, True)])) is None
