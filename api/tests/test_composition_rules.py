"""The rules of a draft composition and of variants against the prototype's cases (US-12 SC-003;
`web/src/domain/composition.test.ts`, `limit-check.test.ts`, `variant.test.ts`)."""

from __future__ import annotations

from dataclasses import dataclass
from decimal import Decimal

import pytest

from app.compliance.rules import Line, ingredient_totals
from app.compositions.rules import (
    LimitWarning,
    QsLine,
    ShareLine,
    TotalStatus,
    judge,
    next_phase_letter,
    ordered,
    qs_refusal,
    total_of,
    twice_in_phase,
)
from app.formulas.rules import VersionId, next_variant, number_taken
from app.ingredients.limits import AppliedLimitState, LimitKind

D = Decimal


def shares(*values: str) -> list[ShareLine]:
    return [ShareLine(D(value), False) for value in values]


# ---------------------------------------------------------------------- the total (FR-09, BR-01)


def test_kn07_of_the_sheet_sums_to_exactly_99_980() -> None:
    sheet = ["72.23", "5", "4", "0.2", "0.3", "8", "3", "2.5", "3", "0.5", "0.9", "0.1", "0.2", "0.05"]
    total = total_of(shares(*sheet))
    assert (total.total, total.status, total.difference, total.qs_share) == (
        D("99.98"),
        TotalStatus.MISSING,
        D("0.02"),
        None,
    )


@pytest.mark.parametrize(
    ("values", "status"),
    [
        (["99.99"], TotalStatus.WITHIN),
        (["100.01"], TotalStatus.WITHIN),
        (["50", "50.008"], TotalStatus.WITHIN),
        (["99.991"], TotalStatus.WITHIN),
        (["99.989"], TotalStatus.MISSING),
        (["100.011"], TotalStatus.EXCESS),
    ],
)
def test_the_tolerance_is_one_hundredth(values: list[str], status: TotalStatus) -> None:
    assert total_of(shares(*values)).status == status


def test_no_lines_miss_100() -> None:
    total = total_of([])
    assert (total.total, total.status, total.difference) == (D(0), TotalStatus.MISSING, D(100))


def test_the_qs_share_is_100_minus_the_others() -> None:
    total = total_of([ShareLine(None, True), ShareLine(D("27.75"), False)])
    assert (total.total, total.status, total.qs_share) == (D(100), TotalStatus.WITHIN, D("72.25"))
    assert total_of([ShareLine(None, True), ShareLine(D(100), False)]).qs_share == D(0)


def test_an_overflow_leaves_the_qs_line_without_a_share() -> None:
    total = total_of([ShareLine(None, True), ShareLine(D(80), False), ShareLine(D("20.5"), False)])
    assert (total.total, total.status, total.difference, total.qs_share) == (
        D("100.5"),
        TotalStatus.OVERFLOW,
        D("0.5"),
        None,
    )


def test_thirds_sum_exactly() -> None:
    assert total_of(shares("33.333", "33.333", "33.334")).total == D("100.000")


# ---------------------------------------------------------------------- q.s., phases, lines


def test_only_one_water_line_is_qs() -> None:
    water, glycerin = ("Aqua",), ("Glycerin",)
    assert qs_refusal([QsLine((" aqua ",), True), QsLine(glycerin, False)]) is None
    assert qs_refusal([QsLine(water, True), QsLine(water, True)]) == "qs-line-second"
    assert qs_refusal([QsLine(glycerin, True), QsLine(water, False)]) == "qs-line-not-water"
    assert qs_refusal([QsLine(("Aqua", "Glycerin"), True)]) == "qs-line-not-water"


def test_a_phase_takes_the_first_free_letter() -> None:
    assert next_phase_letter(["a", "b", "c"]) == "d"
    assert next_phase_letter(["a", "c"]) == "b"
    assert next_phase_letter(["a", "b", "c", "d", "e"]) is None


def test_a_raw_material_once_per_phase() -> None:
    assert not twice_in_phase([("a", 1), ("c", 1), ("a", 2)])
    assert twice_in_phase([("b", 1), ("b", 2), ("b", 1)])


# ---------------------------------------------------------------------- the limit check (FR-10, FR-29)


@dataclass(frozen=True)
class Limit:
    limit_kind_code: str
    product_type_code: str
    limit_form_code: str
    max_share_pct: Decimal | None = None
    condition_desc: str | None = None


def both(kind: str, form: str, value: str | None = None, text: str | None = None) -> list[Limit]:
    return [
        Limit(kind, product_type, form, D(value) if value else None, text)
        for product_type in ("leave_on", "rinse_off")
    ]


DICTIONARY: dict[str, list[Limit]] = {
    "Aqua": both("legal", "not_restricted"),
    "Glycerin": [Limit("internal", "leave_on", "number", D(15))],
    "Phenoxyethanol": [
        *both("legal", "number", "1"),
        Limit("internal", "leave_on", "number", D("0.8")),
        Limit("internal", "rinse_off", "number", D(1)),
    ],
    "Ethylhexylglycerin": [],
    "Parfum": both("legal", "text", text="wg IFRA"),
    "Salicylic Acid": [
        *both("legal", "number", "2"),
        Limit("internal", "leave_on", "text", condition_desc="pH ≥ 3,5"),
    ],
    "Xanthan Gum": both("internal", "number", "1.5"),
}
KEYS = {name: key for key, name in enumerate(DICTIONARY, start=1)}


def check(inci: str, total: str, product_type: str = "leave_on"):  # type: ignore[no-untyped-def]
    return judge(KEYS[inci], inci, D(total), DICTIONARY[inci], product_type)


def test_an_ingredient_sums_over_phases_and_raw_materials_qs_included() -> None:
    glycerin, aqua = 2, 1
    lines = [
        Line(D(3), False, {glycerin: D(100)}),
        Line(D(2), False, {glycerin: D(100)}),
        Line(D("0.5"), False, {glycerin: D(100)}),
        Line(None, True, {aqua: D(100)}),
    ]
    assert ingredient_totals(lines) == {glycerin: D("5.500"), aqua: D("94.500")}
    overflow = [
        Line(None, True, {aqua: D(100)}),
        Line(D(2), False, {aqua: D(100)}),
        Line(D(99), False, {glycerin: D(100)}),
    ]
    assert ingredient_totals(overflow)[aqua] == D("2.000")


def test_the_internal_limit_is_exceeded_above_it_and_the_legal_one_named_above_both() -> None:
    assert check("Phenoxyethanol", "0.8").exceeded is None
    internal = check("Phenoxyethanol", "0.9").exceeded
    assert internal is not None
    assert (internal.limit_kind_code, internal.max_share_pct, internal.excess_share_pct) == (
        LimitKind.INTERNAL,
        D("0.8"),
        D("0.1"),
    )
    legal = check("Phenoxyethanol", "1.2").exceeded
    assert legal is not None
    assert (legal.limit_kind_code, legal.excess_share_pct) == (LimitKind.LEGAL, D("0.2"))


def test_the_limits_of_the_product_type_apply() -> None:
    rinse_off = check("Phenoxyethanol", "0.9", "rinse_off")
    assert rinse_off.exceeded is None
    assert (rinse_off.limit.state, rinse_off.limit.max_share_pct, rinse_off.limit.limit_kind_code) == (
        AppliedLimitState.NUMBER,
        D(1),
        LimitKind.LEGAL,
    )


def test_a_missing_limit_and_a_text_condition_warn_and_a_number_is_still_checked() -> None:
    assert check("Ethylhexylglycerin", "0.1").warning == LimitWarning.MISSING
    parfum = check("Parfum", "0.2")
    assert parfum.warning == LimitWarning.TEXT
    assert [(c.limit_kind_code, c.condition_desc) for c in parfum.limit.conditions] == [("legal", "wg IFRA")]
    salicylic = check("Salicylic Acid", "2.5")
    assert salicylic.exceeded is not None
    assert salicylic.exceeded.excess_share_pct == D("0.5")
    assert salicylic.warning == LimitWarning.TEXT
    below = check("Salicylic Acid", "1.5")
    assert (below.exceeded, below.warning, below.limit.max_share_pct) == (None, LimitWarning.TEXT, D(2))


def test_only_not_restricted_gives_no_warning() -> None:
    aqua = check("Aqua", "80")
    assert (aqua.warning, aqua.exceeded, aqua.limit.state) == (None, None, AppliedLimitState.NOT_RESTRICTED)


def test_the_order_is_legal_internal_warning_rest_then_total() -> None:
    checks = ordered(
        [
            check("Aqua", "70"),
            check("Glycerin", "5"),
            check("Xanthan Gum", "1.8"),
            check("Parfum", "0.2"),
            check("Ethylhexylglycerin", "0.3"),
            check("Phenoxyethanol", "1.1"),
        ]
    )
    assert [c.inci_name for c in checks] == [
        "Phenoxyethanol",
        "Xanthan Gum",
        "Ethylhexylglycerin",
        "Parfum",
        "Aqua",
        "Glycerin",
    ]
    assert [c.severity for c in checks] == [3, 2, 1, 1, 0, 0]


# ---------------------------------------------------------------------- variants (FR-32, BR-10, BR-12)


def test_the_next_variant_after_the_version_in_force() -> None:
    assert next_variant([VersionId(2, "A", "approved"), VersionId(1, "A", "superseded")]) == (3, "A")


def test_the_next_variant_of_the_open_number_never_reuses_a_letter() -> None:
    versions = [VersionId(3, "A", "draft"), VersionId(3, "B", "discarded"), VersionId(2, "A", "approved")]
    assert next_variant(versions) == (3, "C")


def test_the_first_variant_and_the_end_of_the_letters() -> None:
    assert next_variant([]) == (1, "A")
    assert next_variant([VersionId(1, "Z", "draft")]) == (1, None)


def test_a_number_is_never_reused() -> None:
    assert number_taken("KN-07", ["KN-07"])
    assert not number_taken("KN-08", ["KN-07"])
