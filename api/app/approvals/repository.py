"""Queries and writes of the approval steps (US-13 research R6, R7, R9): the locks of a formula and
its versions, deviations, editors, the lapse of accepted deviations, the removal of a discarded
variant's composition and the reserved number of a discarded formula.

Rows change through the unit of work, never a bulk `update()`, so the audited session stamps them;
the deletes are of rows without audit columns of their own that outlive them.
"""

from __future__ import annotations

import datetime
import uuid
from collections.abc import Mapping, Sequence
from dataclasses import dataclass
from decimal import Decimal

from sqlalchemy import delete, select
from sqlalchemy.orm import Session

from app.accounts.models import UserAccount
from app.approvals.rules import DeviationLike, DeviationStatus, lapsed
from app.formulas.models import (
    Deviation,
    Formula,
    FormulaLine,
    FormulaVersion,
    FormulaVersionEditor,
    Phase,
    ReservedFormulaNum,
)
from app.ingredients.models import Ingredient


@dataclass(frozen=True)
class Reservation:
    """Who reserved a discarded formula's number by discarding it, and when (BR-12)."""

    reservation_ts: datetime.datetime
    user_name: str


def formula_by_key(session: Session, key: int, *, lock: bool = False) -> Formula:
    """The formula; with `lock`, its row is locked until the transaction ends (research R6)."""
    query = select(Formula).where(Formula.formula_key == key)
    if lock:
        query = query.with_for_update()
    return session.execute(query).scalar_one()


def versions_locked(session: Session, formula_key: int) -> list[FormulaVersion]:
    """Every version of a formula, locked in key order after its formula's row (research R6)."""
    query = (
        select(FormulaVersion)
        .where(FormulaVersion.formula_key == formula_key)
        .order_by(FormulaVersion.formula_version_key)
        .with_for_update()
    )
    return list(session.execute(query).scalars())


def deviation_by_uid(session: Session, uid: uuid.UUID) -> Deviation | None:
    return session.execute(select(Deviation).where(Deviation.deviation_uid == uid)).scalar_one_or_none()


def deviations_of(session: Session, version_key: int) -> list[Deviation]:
    """A version's deviations, latest first."""
    query = (
        select(Deviation)
        .where(Deviation.formula_version_key == version_key)
        .order_by(Deviation.request_ts.desc(), Deviation.deviation_key.desc())
    )
    return list(session.execute(query).scalars())


def as_rules(deviations: Sequence[Deviation]) -> list[DeviationLike]:
    return [
        DeviationLike(
            d.deviation_key, d.ingredient_key, d.deviation_status_code, d.ingredient_total_share_pct
        )
        for d in deviations
    ]


def editor_subjects(session: Session, version_key: int) -> frozenset[str]:
    """The subjects of a version's editors (BR-09; research R4)."""
    query = (
        select(UserAccount.subject_id)
        .join(FormulaVersionEditor, FormulaVersionEditor.user_account_key == UserAccount.user_account_key)
        .where(FormulaVersionEditor.formula_version_key == version_key)
    )
    return frozenset(session.execute(query).scalars())


def is_editor(session: Session, version_key: int, user_key: int) -> bool:
    query = select(FormulaVersionEditor.user_account_key).where(
        FormulaVersionEditor.formula_version_key == version_key,
        FormulaVersionEditor.user_account_key == user_key,
    )
    return session.execute(query).first() is not None


def ingredient_keys(session: Session, uids: Sequence[uuid.UUID]) -> dict[uuid.UUID, int]:
    """The keys of the ingredients the dictionary holds among `uids`."""
    if not uids:
        return {}
    query = select(Ingredient.ingredient_uid, Ingredient.ingredient_key).where(
        Ingredient.ingredient_uid.in_(set(uids))
    )
    return {uid: key for uid, key in session.execute(query)}


def lapse(session: Session, version_key: int, totals: Mapping[int, Decimal] | None) -> None:
    """Set the version's accepted deviations a change ends to `lapsed`, for good (BR-07; research
    R7): with the new ingredient totals, those whose total rose above the accepted one; with None,
    after a product type change, all of them. A lapse has no history entry (Q4)."""
    query = select(Deviation).where(
        Deviation.formula_version_key == version_key,
        Deviation.deviation_status_code == DeviationStatus.ACCEPTED,
    )
    accepted = list(session.execute(query).scalars())
    ended = set(lapsed(as_rules(accepted), totals))
    for deviation in accepted:
        if deviation.deviation_key in ended:
            deviation.deviation_status_code = DeviationStatus.LAPSED


def remove_composition(session: Session, version_key: int) -> None:
    """Delete a discarded variant's lines, phases and deviations (BR-26; research R9)."""
    phases = select(Phase.phase_key).where(Phase.formula_version_key == version_key)
    session.execute(delete(FormulaLine).where(FormulaLine.phase_key.in_(phases)))
    session.execute(delete(Phase).where(Phase.formula_version_key == version_key))
    session.execute(delete(Deviation).where(Deviation.formula_version_key == version_key))


def reservation_of(session: Session, formula_key: int) -> Reservation | None:
    """Who discarded the formula and so reserved its number, and when (research R10)."""
    query = (
        select(ReservedFormulaNum.reservation_ts, UserAccount.user_name, UserAccount.subject_id)
        .join(UserAccount, UserAccount.user_account_key == ReservedFormulaNum.reserved_by_user_account_key)
        .where(ReservedFormulaNum.formula_key == formula_key)
    )
    row = session.execute(query).first()
    return Reservation(row[0], row[1] or row[2]) if row is not None else None
