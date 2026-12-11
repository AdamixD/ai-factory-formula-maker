"""The rules of formulas and their variants, without a database (US-12 research R8, R11).

They follow prototype v1 (`web/src/domain/variant.ts`): the next variant's number is the open
variants' number, otherwise the one after the latest approved version, otherwise 1; its letter
the one after the highest letter ever used for that number (BR-10). A formula number is unique and
never reused, a discarded formula's included (BR-12).
"""

from __future__ import annotations

import string
from collections.abc import Iterable
from dataclasses import dataclass

from app.formulas.schemas import VersionStatus

LETTERS = string.ascii_uppercase
OPEN = frozenset({VersionStatus.DRAFT, VersionStatus.SUBMITTED})
APPROVED = frozenset({VersionStatus.APPROVED, VersionStatus.SUPERSEDED})


def number_taken(formula_num: str, held: Iterable[str]) -> bool:
    """Whether a formula, in use or discarded, already holds the number (invariant
    `formula-number-unique`)."""
    return formula_num in set(held)


@dataclass(frozen=True)
class VersionId:
    """A version as the variant rule reads it."""

    version_seq_num: int
    variant_letter_code: str
    version_status_code: str


def next_variant(versions: Iterable[VersionId]) -> tuple[int, str | None]:
    """The next variant's number and letter; the letter is None after Z."""
    versions = list(versions)
    open_numbers = [v.version_seq_num for v in versions if v.version_status_code in OPEN]
    approved = [v.version_seq_num for v in versions if v.version_status_code in APPROVED]
    number = open_numbers[0] if open_numbers else max(approved, default=0) + 1
    used = [LETTERS.index(v.variant_letter_code) for v in versions if v.version_seq_num == number]
    index = max(used) + 1 if used else 0
    return number, LETTERS[index] if index < len(LETTERS) else None
