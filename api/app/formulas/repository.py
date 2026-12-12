"""Queries of formulas, their versions and what a version carries (editors, deviations,
acknowledgements, history), and the copy of a composition into a new variant."""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Iterable, Sequence
from dataclasses import dataclass

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.formulas.models import (
    Deviation,
    Formula,
    FormulaLine,
    FormulaVersion,
    FormulaVersionEditor,
    Phase,
    VersionEvent,
    WarningAcknowledgement,
)
from app.ingredients.models import Ingredient

IN_USE = "in_use"


@dataclass(frozen=True)
class Named:
    """The ingredient a row names: its public identifier and INCI name."""

    ingredient_uid: uuid.UUID
    inci_name: str


@dataclass(frozen=True)
class MaybeNamed:
    """The ingredient a history entry names, when it names one."""

    ingredient_uid: uuid.UUID | None
    inci_name: str | None


def by_uid(session: Session, uid: uuid.UUID, *, lock: bool = False) -> Formula | None:
    """The formula; with `lock`, its row is locked until the transaction ends (research R6)."""
    query = select(Formula).where(Formula.formula_uid == uid)
    if lock:
        query = query.with_for_update()
    return session.execute(query).scalar_one_or_none()


def by_number(session: Session, number: str) -> Formula | None:
    return session.execute(select(Formula).where(Formula.formula_num == number)).scalar_one_or_none()


def numbers_equal_to(session: Session, formula_num: str) -> list[str]:
    """The number `formula_num` as often as a formula, in use or discarded, holds it (none or once:
    a number is never given again, BR-12); the rule `number_taken` decides on it."""
    query = select(Formula.formula_num).where(Formula.formula_num == formula_num)
    return list(session.execute(query).scalars())


def in_use(session: Session) -> list[Formula]:
    """Every formula that was not discarded, by number."""
    query = select(Formula).where(Formula.formula_status_code == IN_USE).order_by(Formula.formula_num)
    return list(session.execute(query).scalars())


def versions_of(session: Session, formula_keys: Iterable[int]) -> dict[int, list[FormulaVersion]]:
    """Each formula's versions, newest first (number, then letter, descending)."""
    found: dict[int, list[FormulaVersion]] = defaultdict(list)
    keys = set(formula_keys)
    if not keys:
        return found
    query = (
        select(FormulaVersion)
        .where(FormulaVersion.formula_key.in_(keys))
        .order_by(FormulaVersion.version_seq_num.desc(), FormulaVersion.variant_letter_code.desc())
    )
    for version in session.execute(query).scalars():
        found[version.formula_key].append(version)
    return found


def versions_by_keys(session: Session, keys: Iterable[int]) -> dict[int, tuple[FormulaVersion, str]]:
    """Versions by key with their formula numbers (sources, related versions)."""
    wanted = set(keys)
    if not wanted:
        return {}
    query = (
        select(FormulaVersion, Formula.formula_num)
        .join(Formula, Formula.formula_key == FormulaVersion.formula_key)
        .where(FormulaVersion.formula_version_key.in_(wanted))
    )
    return {version.formula_version_key: (version, num) for version, num in session.execute(query)}


def editors_of(session: Session, version_keys: Sequence[int]) -> dict[int, list[int]]:
    """The editors' account keys of each version, the first to edit first."""
    found: dict[int, list[int]] = defaultdict(list)
    if version_keys:
        query = (
            select(FormulaVersionEditor.formula_version_key, FormulaVersionEditor.user_account_key)
            .where(FormulaVersionEditor.formula_version_key.in_(version_keys))
            .order_by(FormulaVersionEditor.first_edit_ts, FormulaVersionEditor.user_account_key)
        )
        for version, user in session.execute(query):
            found[version].append(user)
    return found


def deviations_of(session: Session, version_keys: Sequence[int]) -> dict[int, list[tuple[Deviation, Named]]]:
    """The deviation requests of each version, latest first."""
    found: dict[int, list[tuple[Deviation, Named]]] = defaultdict(list)
    if version_keys:
        query = (
            select(Deviation, Ingredient.ingredient_uid, Ingredient.inci_name)
            .join(Ingredient, Ingredient.ingredient_key == Deviation.ingredient_key)
            .where(Deviation.formula_version_key.in_(version_keys))
            .order_by(Deviation.request_ts.desc(), Deviation.deviation_key.desc())
        )
        for row, uid, inci in session.execute(query):
            found[row.formula_version_key].append((row, Named(uid, inci)))
    return found


def acknowledgements_of(
    session: Session, version_keys: Sequence[int]
) -> dict[int, list[tuple[WarningAcknowledgement, Named]]]:
    found: dict[int, list[tuple[WarningAcknowledgement, Named]]] = defaultdict(list)
    if version_keys:
        query = (
            select(WarningAcknowledgement, Ingredient.ingredient_uid, Ingredient.inci_name)
            .join(Ingredient, Ingredient.ingredient_key == WarningAcknowledgement.ingredient_key)
            .where(WarningAcknowledgement.formula_version_key.in_(version_keys))
            .order_by(WarningAcknowledgement.acknowledgement_ts, Ingredient.inci_name)
        )
        for row, uid, inci in session.execute(query):
            found[row.formula_version_key].append((row, Named(uid, inci)))
    return found


def events_of(
    session: Session, version_keys: Sequence[int]
) -> dict[int, list[tuple[VersionEvent, MaybeNamed]]]:
    """The history of each version, oldest first."""
    found: dict[int, list[tuple[VersionEvent, MaybeNamed]]] = defaultdict(list)
    if version_keys:
        query = (
            select(VersionEvent, Ingredient.ingredient_uid, Ingredient.inci_name)
            .outerjoin(Ingredient, Ingredient.ingredient_key == VersionEvent.ingredient_key)
            .where(VersionEvent.formula_version_key.in_(version_keys))
            .order_by(VersionEvent.event_ts, VersionEvent.version_event_key)
        )
        for row, uid, inci in session.execute(query):
            found[row.formula_version_key].append((row, MaybeNamed(uid, inci)))
    return found


def copy_composition(session: Session, source_key: int, target_key: int) -> None:
    """Copy the source version's phases and lines, in their order, into the target (FR-32)."""
    phases = session.execute(select(Phase).where(Phase.formula_version_key == source_key)).scalars().all()
    for phase in phases:
        copy = Phase(
            formula_version_key=target_key,
            phase_letter_code=phase.phase_letter_code,
            phase_desc=phase.phase_desc,
        )
        session.add(copy)
        session.flush()
        lines = (
            session.execute(select(FormulaLine).where(FormulaLine.phase_key == phase.phase_key))
            .scalars()
            .all()
        )
        for line in lines:
            session.add(
                FormulaLine(
                    phase_key=copy.phase_key,
                    raw_material_key=line.raw_material_key,
                    line_share_pct=line.line_share_pct,
                    qs_flag=line.qs_flag,
                    position_seq_num=line.position_seq_num,
                )
            )
