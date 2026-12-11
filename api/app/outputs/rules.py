"""The rules of the outputs, without a database (US-14 research R3, R4, R7, R8): the batch masses,
the INCI order, the export's refusals, the card for report-service and its deviation text."""

from __future__ import annotations

import datetime
from collections.abc import Iterable
from dataclasses import dataclass
from decimal import ROUND_HALF_UP, Decimal

from app.common.types import COMPANY_ZONE
from app.integrations.report_service.records import BatchSize, Deviation, Phase, PhaseItem, RecipeCardInput
from app.outputs.schemas import FormulaSheet, SheetLine

TEN_KG = Decimal(10_000)
TENTH = Decimal("0.1")
GRAM = Decimal(1)
HUNDRED = Decimal(100)
THOUSAND = Decimal(1000)


# ------------------------------------------------------------------ batch masses (FR-17, BR-17; R4)


def mass(share: Decimal, size: Decimal) -> Decimal:
    """A line's batch mass in g: share times size, rounded half up to 0.1 g up to 10 kg, to 1 g above;
    always given with one decimal, as `GramQuantity` answers it."""
    step = TENTH if size <= TEN_KG else GRAM
    return (share * size / HUNDRED).quantize(step, rounding=ROUND_HALF_UP).quantize(TENTH)


def total_mass(masses: Iterable[Decimal]) -> Decimal:
    """The sum of the rounded masses (the prototype's `batchOf`)."""
    return sum(masses, Decimal(0)).quantize(TENTH)


# ------------------------------------------------------------------ the INCI list (FR-31, BR-19)

# Polish alphabetical order: a letter with a diacritic right after its base letter.
POLISH = str.maketrans(
    {"ą": "a{", "ć": "c{", "ę": "e{", "ł": "l{", "ń": "n{", "ó": "o{", "ś": "s{", "ź": "z{", "ż": "z|"}
)


def alphabetical(name: str) -> str:
    return name.casefold().translate(POLISH)


def inci_order(totals: Iterable[tuple[str, Decimal]]) -> list[str]:
    """INCI names by ingredient total, highest first; equal totals alphabetically (the prototype's
    `inciListOf`, `localeCompare(…, "pl")`)."""
    return [name for name, _ in sorted(totals, key=lambda entry: (-entry[1], alphabetical(entry[0])))]


# ------------------------------------------------------------------ the export's refusals (R3)


def first_zero_line(sheet: FormulaSheet) -> SheetLine | None:
    """The first line, in the sheet's order, whose batch mass rounds to 0.0 g (#79 P5)."""
    return next((line for phase in sheet.phases for line in phase.lines if line.mass_gram_qty == 0), None)


def exact_total(total: Decimal) -> bool:
    """report-service takes a card whose shares sum to exactly 100 % (its FR-09; FR-015)."""
    return total == HUNDRED


# ------------------------------------------------------------------ the card (R7, R8)


def plain(value: Decimal) -> str:
    """A decimal without trailing zeros, with a dot: 70.000 → "70", 0.500 → "0.5", 1000 → "1000"."""
    text = format(value.normalize(), "f")
    return text


def polish(value: Decimal) -> str:
    """A decimal in Polish form for printed text: 1.200 → "1,2"."""
    return plain(value).replace(".", ",")


def local_date(moment: datetime.datetime) -> datetime.date:
    return moment.astimezone(COMPANY_ZONE).date()


@dataclass(frozen=True)
class AppliedInternal:
    """The internal limit applied at approval to a deviation's ingredient: a number, a text
    condition, or neither (R8)."""

    max_share_pct: Decimal | None = None
    condition_desc: str | None = None


def deviation_text(
    total: Decimal, limit: AppliedInternal, decided_by: str, decided_at: datetime.datetime
) -> str:
    """ "Udział łączny 1,2 % w/w powyżej limitu wewnętrznego 1 %; zaakceptował(a) Anna Nowak
    2026-12-05" (Q3, R8)."""
    if limit.max_share_pct is not None:
        over = f"powyżej limitu wewnętrznego {polish(limit.max_share_pct)} %"
    elif limit.condition_desc is not None:
        over = f"powyżej limitu wewnętrznego (warunek: {limit.condition_desc})"
    else:
        over = "powyżej limitu wewnętrznego"
    return (
        f"Udział łączny {polish(total)} % w/w {over}; "
        f"zaakceptował(a) {decided_by} {local_date(decided_at).isoformat()}"
    )


def superseded_label(version_seq_num: int, approval_ts: datetime.datetime) -> str:
    """The replacing version as the card prints it: "v3 z 05.12.2026"."""
    return f"v{version_seq_num} z {local_date(approval_ts):%d.%m.%Y}"


def card(sheet: FormulaSheet, deviations: list[tuple[str, str]]) -> RecipeCardInput:
    """The sheet as report-service's recipe card (R7): no allergens (Q2); a phase without lines is
    left out (report-service wants at least one item); an empty phase description reads "Faza A"."""
    phases = [
        Phase(
            phase=phase.phase_letter_code.value.upper(),
            name=phase.phase_desc or f"Faza {phase.phase_letter_code.value.upper()}",
            items=[
                PhaseItem(
                    inci=", ".join(line.inci_names),
                    trade_name=line.trade_name,
                    percent=plain(line.line_share_pct),
                    mass_grams=format(line.mass_gram_qty, "f"),
                    raw_material_code=line.raw_material_code,
                )
                for line in phase.lines
            ],
        )
        for phase in sheet.phases
        if phase.lines
    ]
    return RecipeCardInput(
        code=sheet.formula_num,
        name=sheet.formula_name,
        version=str(sheet.version_seq_num),
        product_type=sheet.product_type_code.value,
        approved_at=local_date(sheet.approval_ts).isoformat(),
        batch_size=BatchSize(value=plain(sheet.batch_size_gram_qty / THOUSAND)),
        phases=phases,
        approver_name=sheet.approved_by.user_name,
        superseded_by=(
            superseded_label(sheet.superseded_by.version_seq_num, sheet.superseded_by.approval_ts)
            if sheet.superseded_by is not None
            else None
        ),
        deviations=[Deviation(subject=subject, description=text) for subject, text in deviations] or None,
    )
