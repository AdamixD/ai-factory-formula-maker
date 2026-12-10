"""The rules of a draft composition, without a database (US-12 research R2, R3, R4, R7, R11).

They follow prototype v1 (`web/src/domain/composition.ts`, `limit-check.ts`, `inci.ts`) with exact
decimals: the total and the q.s. share (FR-09, BR-01, BR-02), water (BR-02, BR-15), the limit
check and its order (FR-10, FR-29, BR-04, BR-05, BR-08), the phase letters (BR-13) and a raw
material once per phase (BR-24). The services and the invariant registry call them.
"""

from __future__ import annotations

from collections.abc import Hashable, Iterable, Sequence
from dataclasses import dataclass
from decimal import Decimal
from enum import StrEnum

from app.ingredients.limits import (
    AppliedLimitState,
    Effective,
    LimitFormType,
    LimitKind,
    LimitLike,
    effective_limit,
)

HUNDRED = Decimal(100)
ZERO = Decimal(0)
TOLERANCE = Decimal("0.010")
"""The tolerance of the total: ±0.01 % (BR-01)."""

PHASE_LETTERS = ("a", "b", "c", "d", "e")
NEW_PHASES = (("a", "wodna"), ("b", "olejowa"), ("c", "chłodzenia (cool-down)"))
"""The phases of a new formula with their descriptions (SRC-02@v1 §3.1)."""

WATER = "aqua"

# ---------------------------------------------------------------- the total (FR-09, BR-01, BR-02)


class TotalStatus(StrEnum):
    WITHIN = "within"
    MISSING = "missing"
    EXCESS = "excess"
    OVERFLOW = "overflow"


@dataclass(frozen=True)
class ShareLine:
    """A line as the total reads it: its share (None for q.s.) and its q.s. mark."""

    share: Decimal | None
    qs: bool


@dataclass(frozen=True)
class Total:
    """The total of a version's lines; with overflow, the sum of the lines other than q.s."""

    total: Decimal
    status: TotalStatus
    difference: Decimal
    qs_share: Decimal | None


def total_of(lines: Iterable[ShareLine]) -> Total:
    """The total and the q.s. share (prototype `totalOf`)."""
    lines = list(lines)
    others = sum((line.share for line in lines if not line.qs and line.share is not None), ZERO)
    if any(line.qs for line in lines):
        if others > HUNDRED:
            return Total(others, TotalStatus.OVERFLOW, others - HUNDRED, None)
        return Total(HUNDRED, TotalStatus.WITHIN, ZERO, HUNDRED - others)
    difference = abs(others - HUNDRED)
    if difference <= TOLERANCE:
        status = TotalStatus.WITHIN
    else:
        status = TotalStatus.MISSING if others < HUNDRED else TotalStatus.EXCESS
    return Total(others, status, difference, None)


# ---------------------------------------------------------------- water q.s. (invariant `qs-line`)


def is_water(inci_names: Sequence[str]) -> bool:
    """A raw material is water when it consists of the one ingredient Aqua (BR-02, BR-15)."""
    return len(inci_names) == 1 and inci_names[0].strip().lower() == WATER


@dataclass(frozen=True)
class QsLine:
    """A line as the q.s. rule reads it: its raw material's INCI names and its q.s. mark."""

    inci_names: tuple[str, ...]
    qs: bool


def qs_refusal(lines: Iterable[QsLine]) -> str | None:
    """`qs-line-not-water` for a q.s. line that is not water, `qs-line-second` for a second one."""
    marked = [line for line in lines if line.qs]
    if any(not is_water(line.inci_names) for line in marked):
        return "qs-line-not-water"
    if len(marked) > 1:
        return "qs-line-second"
    return None


# ---------------------------------------------------------------- phases and lines (BR-13, BR-24)


def next_phase_letter(letters: Iterable[str]) -> str | None:
    """The first free letter A-E; None when all five are taken (invariant `phase-letters`)."""
    used = set(letters)
    return next((letter for letter in PHASE_LETTERS if letter not in used), None)


def twice_in_phase(lines: Iterable[tuple[str, Hashable]]) -> bool:
    """Whether a raw material appears twice in one phase, the lines as (phase, raw material)."""
    seen: set[tuple[str, Hashable]] = set()
    for line in lines:
        if line in seen:
            return True
        seen.add(line)
    return False


# ---------------------------------------------------------------- the limit check (FR-10, FR-29)


class LimitWarning(StrEnum):
    MISSING = "missing"
    TEXT = "text"


@dataclass(frozen=True)
class Exceeded:
    limit_kind_code: LimitKind
    max_share_pct: Decimal
    excess_share_pct: Decimal


@dataclass(frozen=True)
class Check:
    """The check of one ingredient of a version (canon IngredientCheck)."""

    ingredient_key: int
    inci_name: str
    total: Decimal
    limit: Effective
    exceeded: Exceeded | None
    warning: LimitWarning | None

    @property
    def severity(self) -> int:
        """3 for a legal excess, 2 for an internal one, 1 for a warning, 0 otherwise."""
        if self.exceeded is not None:
            return 3 if self.exceeded.limit_kind_code == LimitKind.LEGAL else 2
        return 1 if self.warning is not None else 0


def judge(
    ingredient_key: int, inci_name: str, total: Decimal, limits: Iterable[LimitLike], product_type: str
) -> Check:
    """What the limits of one product type say about an ingredient total (prototype `judge`)."""
    of_type = [limit for limit in limits if limit.product_type_code == product_type]
    limit = effective_limit(of_type, product_type)
    legal = next(
        (
            row
            for row in of_type
            if row.limit_kind_code == LimitKind.LEGAL
            and row.limit_form_code == LimitFormType.NUMBER
            and row.max_share_pct is not None
        ),
        None,
    )
    exceeded: Exceeded | None = None
    if legal is not None and legal.max_share_pct is not None and total > legal.max_share_pct:
        exceeded = Exceeded(LimitKind.LEGAL, legal.max_share_pct, total - legal.max_share_pct)
    elif (
        limit.state == AppliedLimitState.NUMBER
        and limit.max_share_pct is not None
        and limit.limit_kind_code is not None
        and total > limit.max_share_pct
    ):
        exceeded = Exceeded(limit.limit_kind_code, limit.max_share_pct, total - limit.max_share_pct)
    if limit.state == AppliedLimitState.MISSING:
        warning: LimitWarning | None = LimitWarning.MISSING
    elif limit.conditions:
        warning = LimitWarning.TEXT
    else:
        warning = None
    return Check(ingredient_key, inci_name, total, limit, exceeded, warning)


def ordered(checks: Iterable[Check]) -> list[Check]:
    """Legal excess, internal excess, warning, the rest; then total descending, then INCI name."""
    return sorted(checks, key=lambda check: (-check.severity, -check.total, check.inci_name.casefold()))
