"""Queries of a version's composition: phases, lines, their raw materials and applied limits."""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.formulas.models import AppliedLimit, FormulaLine, FormulaVersion, Phase
from app.ingredients.models import Ingredient
from app.raw_materials.models import Composition, RawMaterial


@dataclass(frozen=True)
class Part:
    """An ingredient of a raw material with its composition share."""

    ingredient_key: int
    ingredient_uid: uuid.UUID
    inci_name: str
    composition_share_pct: Decimal


@dataclass(frozen=True)
class Applied:
    """An applied limit of a version with its ingredient."""

    row: AppliedLimit
    ingredient_uid: uuid.UUID
    inci_name: str


def version_by_uid(session: Session, uid: uuid.UUID, *, lock: bool = False) -> FormulaVersion | None:
    """The version; with `lock`, its row is locked until the transaction ends (research R6)."""
    query = select(FormulaVersion).where(FormulaVersion.formula_version_uid == uid)
    if lock:
        query = query.with_for_update()
    return session.execute(query).scalar_one_or_none()


def version_by_key(session: Session, key: int, *, lock: bool = False) -> FormulaVersion:
    query = select(FormulaVersion).where(FormulaVersion.formula_version_key == key)
    if lock:
        query = query.with_for_update()
    return session.execute(query).scalar_one()


def phase_by_uid(session: Session, uid: uuid.UUID) -> Phase | None:
    return session.execute(select(Phase).where(Phase.phase_uid == uid)).scalar_one_or_none()


def line_by_uid(session: Session, uid: uuid.UUID) -> tuple[FormulaLine, Phase] | None:
    row = session.execute(
        select(FormulaLine, Phase)
        .join(Phase, Phase.phase_key == FormulaLine.phase_key)
        .where(FormulaLine.formula_line_uid == uid)
    ).first()
    return (row[0], row[1]) if row is not None else None


def phases_of(session: Session, version_key: int) -> list[Phase]:
    """The phases of a version in letter order."""
    query = select(Phase).where(Phase.formula_version_key == version_key).order_by(Phase.phase_letter_code)
    return list(session.execute(query).scalars())


def lines_of(session: Session, version_key: int) -> list[tuple[FormulaLine, RawMaterial]]:
    """The lines of a version with their raw materials, in phase and position order."""
    query = (
        select(FormulaLine, RawMaterial)
        .join(Phase, Phase.phase_key == FormulaLine.phase_key)
        .join(RawMaterial, RawMaterial.raw_material_key == FormulaLine.raw_material_key)
        .where(Phase.formula_version_key == version_key)
        .order_by(Phase.phase_letter_code, FormulaLine.position_seq_num)
    )
    return [(line, raw_material) for line, raw_material in session.execute(query)]


def parts_of(session: Session, raw_material_keys: Sequence[int]) -> dict[int, list[Part]]:
    """The ingredients of each raw material with their composition shares, by INCI name."""
    found: dict[int, list[Part]] = defaultdict(list)
    if not raw_material_keys:
        return found
    query = (
        select(
            Composition.raw_material_key,
            Ingredient.ingredient_key,
            Ingredient.ingredient_uid,
            Ingredient.inci_name,
            Composition.composition_share_pct,
        )
        .join(Ingredient, Ingredient.ingredient_key == Composition.ingredient_key)
        .where(Composition.raw_material_key.in_(set(raw_material_keys)))
        .order_by(Composition.raw_material_key, Ingredient.inci_name)
    )
    for raw_material, key, uid, inci, share in session.execute(query):
        found[raw_material].append(Part(key, uid, inci, share))
    return found


def raw_material_by_uid(session: Session, uid: uuid.UUID) -> RawMaterial | None:
    """The raw material, its row share-locked so that its status and existence hold until the
    transaction ends (research R6)."""
    query = select(RawMaterial).where(RawMaterial.raw_material_uid == uid).with_for_update(key_share=True)
    return session.execute(query).scalar_one_or_none()


def last_position(session: Session, phase_key: int) -> int:
    query = select(func.coalesce(func.max(FormulaLine.position_seq_num), 0)).where(
        FormulaLine.phase_key == phase_key
    )
    return int(session.execute(query).scalar_one())


def line_count(session: Session, phase_key: int) -> int:
    query = select(func.count()).select_from(FormulaLine).where(FormulaLine.phase_key == phase_key)
    return int(session.execute(query).scalar_one())


def delete_phase(session: Session, phase: Phase) -> None:
    session.execute(delete(Phase).where(Phase.phase_key == phase.phase_key))


def delete_line(session: Session, line: FormulaLine) -> None:
    session.execute(delete(FormulaLine).where(FormulaLine.formula_line_key == line.formula_line_key))


def applied_of(session: Session, version_key: int) -> list[Applied]:
    """The limits applied at the version's approval, by INCI name."""
    query = (
        select(AppliedLimit, Ingredient.ingredient_uid, Ingredient.inci_name)
        .join(Ingredient, Ingredient.ingredient_key == AppliedLimit.ingredient_key)
        .where(AppliedLimit.formula_version_key == version_key)
        .order_by(Ingredient.inci_name)
    )
    return [Applied(row, uid, inci) for row, uid, inci in session.execute(query)]
