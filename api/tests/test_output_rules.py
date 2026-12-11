"""The output rules without a database (US-14 research R3, R4, R7, R8; SC-001)."""

from __future__ import annotations

import datetime
import uuid
from decimal import Decimal

import pytest

from app.accounts.schemas import UserRef
from app.compositions.schemas import PhaseLetter
from app.ingredients.limits import ProductType
from app.outputs import rules
from app.outputs.schemas import FormulaSheet, SheetLine, SheetPhase, SheetSupersession

D = Decimal
UTC = datetime.UTC


@pytest.mark.parametrize(
    ("share", "size", "expected"),
    [
        ("70", "5000", "3500.0"),
        ("29.5", "5000", "1475.0"),
        ("0.5", "5000", "25.0"),
        ("72.23", "5000", "3611.5"),  # the prototype's KN-07 v3, S-001
        ("0.001", "1", "0.0"),  # 0.00001 g
        ("4.99", "1", "0.0"),  # 0.0499 g
        ("5", "1", "0.1"),  # 0.05 g, half up
        ("33.333", "10000", "3333.3"),  # 10 kg: still 0.1 g
        ("33.335", "10000", "3333.5"),
        ("33.333", "10000.1", "3333.0"),  # above 10 kg: 1 g
        ("12.345", "250000", "30863.0"),  # 30 862.5 g, half up
        ("100", "1000000", "1000000.0"),
    ],
)
def test_masses_round_half_up_to_the_step_of_the_batch(share: str, size: str, expected: str) -> None:
    assert format(rules.mass(D(share), D(size)), "f") == expected


def test_the_total_mass_is_the_sum_of_the_rounded_masses() -> None:
    masses = [rules.mass(D(s), D(5000)) for s in ("72.23", "5", "0.5", "22.27")]
    assert rules.total_mass(masses) == D("5000.0")


def test_inci_names_by_total_then_alphabetically_in_polish() -> None:
    totals = [
        ("Glycerin", D("5")),
        ("Aqua", D("80")),
        ("Niacinamide", D("5")),
        ("Ćwierć", D("1")),
        ("Czysty", D("1")),
        ("Zinc Oxide", D("1")),
        ("Żywica", D("1")),
        ("Źródło", D("1")),
    ]
    assert rules.inci_order(totals) == [
        "Aqua",
        "Glycerin",
        "Niacinamide",
        "Czysty",
        "Ćwierć",
        "Zinc Oxide",
        "Źródło",
        "Żywica",
    ]


def line(code: str, share: str, mass: str, qs: bool = False) -> SheetLine:
    return SheetLine(
        raw_material_code=code,
        trade_name=f"Surowiec {code}",
        inci_names=["Aqua" if qs else f"INCI {code}"],
        line_share_pct=D(share),
        qs_flag=qs,
        mass_gram_qty=D(mass),
    )


APPROVER = UserRef(id=uuid.uuid4(), user_name="Anna Nowak")


def sheet(phases: list[SheetPhase], superseded: SheetSupersession | None = None) -> FormulaSheet:
    return FormulaSheet(
        formula_num="KN-07",
        formula_name="Krem nawilżający",
        version_seq_num=3,
        product_type_code=ProductType.LEAVE_ON,
        batch_size_gram_qty=D(5000),
        superseded_by=superseded,
        phases=phases,
        total_share_pct=D(100),
        total_mass_gram_qty=D("5000.0"),
        deviations=[],
        approved_by=APPROVER,
        approval_ts=datetime.datetime(2026, 12, 4, 23, 30, tzinfo=UTC),  # 5 Dec in Warsaw
    )


def test_the_first_line_of_zero_grams_in_the_sheets_order() -> None:
    found = sheet(
        [
            SheetPhase(
                phase_letter_code=PhaseLetter.A, phase_desc="wodna", lines=[line("S-001", "99", "4950.0")]
            ),
            SheetPhase(
                phase_letter_code=PhaseLetter.B,
                phase_desc="",
                lines=[line("S-002", "0.5", "0.0"), line("S-003", "0.5", "0.0")],
            ),
        ]
    )
    zero = rules.first_zero_line(found)
    assert zero is not None
    assert zero.raw_material_code == "S-002"
    assert rules.first_zero_line(sheet([])) is None


def test_only_exactly_100_percent_is_a_card() -> None:
    assert rules.exact_total(D("100.000"))
    assert not rules.exact_total(D("99.99"))
    assert not rules.exact_total(D("100.01"))


def test_the_card_maps_the_sheet_field_by_field() -> None:
    found = sheet(
        [
            SheetPhase(
                phase_letter_code=PhaseLetter.A,
                phase_desc="wodna",
                lines=[line("S-001", "70.000", "3500.0", qs=True), line("S-002", "29.500", "1475.0")],
            ),
            SheetPhase(
                phase_letter_code=PhaseLetter.B, phase_desc="", lines=[line("S-003", "0.500", "25.0")]
            ),
            SheetPhase(phase_letter_code=PhaseLetter.C, phase_desc="chłodzenia", lines=[]),
        ],
        superseded=SheetSupersession(
            version_seq_num=4, approval_ts=datetime.datetime(2026, 12, 9, 9, tzinfo=UTC)
        ),
    )
    card = rules.card(found, [("Phenoxyethanol", "Udział łączny …")]).model_dump(mode="json", by_alias=True)
    assert card == {
        "code": "KN-07",
        "name": "Krem nawilżający",
        "version": "3",
        "productType": "leave_on",
        "approvedAt": "2026-12-05",
        "batchSize": {"value": "5", "unit": "kg"},
        "phases": [
            {
                "phase": "A",
                "name": "wodna",
                "items": [
                    {
                        "inci": "Aqua",
                        "tradeName": "Surowiec S-001",
                        "percent": "70",
                        "massGrams": "3500",
                        "rawMaterialCode": "S-001",
                    },
                    {
                        "inci": "INCI S-002",
                        "tradeName": "Surowiec S-002",
                        "percent": "29.5",
                        "massGrams": "1475",
                        "rawMaterialCode": "S-002",
                    },
                ],
            },
            {
                "phase": "B",
                "name": "Faza B",
                "items": [
                    {
                        "inci": "INCI S-003",
                        "tradeName": "Surowiec S-003",
                        "percent": "0.5",
                        "massGrams": "25",
                        "rawMaterialCode": "S-003",
                    }
                ],
            },
        ],
        "allergens": [],
        "approverName": "Anna Nowak",
        "supersededBy": "v4 z 09.12.2026",
        "deviations": [{"subject": "Phenoxyethanol", "description": "Udział łączny …"}],
    }


@pytest.mark.parametrize(
    ("grams", "kg"), [("1", "0.001"), ("5000", "5"), ("250500", "250.5"), ("1000000", "1000")]
)
def test_the_batch_size_goes_in_kilograms(grams: str, kg: str) -> None:
    found = sheet(
        [SheetPhase(phase_letter_code=PhaseLetter.A, phase_desc="a", lines=[line("S-001", "100", "1.0")])]
    )
    found = found.model_copy(update={"batch_size_gram_qty": D(grams)})
    assert rules.card(found, []).batch_size.value == kg


def test_a_card_without_deviations_sends_none() -> None:
    found = sheet(
        [SheetPhase(phase_letter_code=PhaseLetter.A, phase_desc="a", lines=[line("S-001", "100", "1.0")])]
    )
    assert rules.card(found, []).deviations is None


DECIDED = datetime.datetime(2026, 12, 4, 23, 30, tzinfo=UTC)


def test_the_deviation_text_with_the_applied_internal_limit() -> None:
    text = rules.deviation_text(
        D("1.200"), rules.AppliedInternal(max_share_pct=D("1.000")), "Anna Nowak", DECIDED
    )
    assert (
        text
        == "Udział łączny 1,2 % w/w powyżej limitu wewnętrznego 1 %; zaakceptował(a) Anna Nowak 2026-12-05"
    )


def test_the_deviation_text_with_a_text_condition_or_no_limit() -> None:
    condition = rules.AppliedInternal(condition_desc="tylko w produktach do spłukiwania")
    assert rules.deviation_text(D("0.75"), condition, "Jan Kowalski", DECIDED) == (
        "Udział łączny 0,75 % w/w powyżej limitu wewnętrznego (warunek: tylko w produktach do spłukiwania); "
        "zaakceptował(a) Jan Kowalski 2026-12-05"
    )
    assert rules.deviation_text(D("2"), rules.AppliedInternal(), "Jan Kowalski", DECIDED) == (
        "Udział łączny 2 % w/w powyżej limitu wewnętrznego; zaakceptował(a) Jan Kowalski 2026-12-05"
    )
