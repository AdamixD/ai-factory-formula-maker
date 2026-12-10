"""Queries of the raw material catalogue, its compositions and its usage in formula lines."""

from __future__ import annotations

import uuid
from collections.abc import Sequence
from dataclasses import dataclass

from sqlalchemy import ColumnElement, cast, delete, exists, func, select, text
from sqlalchemy.orm import Session
from sqlalchemy.types import Integer

from app.formulas.models import Formula, FormulaLine, FormulaVersion, Phase
from app.ingredients.models import Ingredient
from app.raw_materials.models import Composition, RawMaterial


@dataclass(frozen=True)
class Usage:
    """A version of a formula that has a line of the raw material (BR-14)."""

    formula_uid: uuid.UUID
    formula_num: str
    formula_name: str
    version_seq_num: int
    variant_letter_code: str
    version_status_code: str


def by_uid(session: Session, uid: uuid.UUID, *, lock: bool = False) -> RawMaterial | None:
    """The raw material; with `lock`, its row is locked until the transaction ends (research R5)."""
    query = select(RawMaterial).where(RawMaterial.raw_material_uid == uid)
    if lock:
        query = query.with_for_update()
    return session.execute(query).scalar_one_or_none()


def code_number() -> ColumnElement[int]:
    """The number of a code (S-017 → 17), so that S-1000 sorts after S-999."""
    return cast(func.substr(RawMaterial.raw_material_code, 3), Integer)


def all_raw_materials(session: Session) -> Sequence[RawMaterial]:
    return session.execute(select(RawMaterial).order_by(code_number())).scalars().all()


def ingredient_by_uid(session: Session, uid: uuid.UUID) -> Ingredient | None:
    return session.execute(select(Ingredient).where(Ingredient.ingredient_uid == uid)).scalar_one_or_none()


def compositions_of(
    session: Session, raw_material_keys: Sequence[int]
) -> dict[int, list[tuple[Composition, Ingredient]]]:
    """Each raw material's compositions with their ingredients."""
    found: dict[int, list[tuple[Composition, Ingredient]]] = {key: [] for key in raw_material_keys}
    if not raw_material_keys:
        return found
    query = (
        select(Composition, Ingredient)
        .join(Ingredient, Ingredient.ingredient_key == Composition.ingredient_key)
        .where(Composition.raw_material_key.in_(raw_material_keys))
        .order_by(Composition.raw_material_key, Ingredient.inci_name)
    )
    for composition, ingredient in session.execute(query):
        found[composition.raw_material_key].append((composition, ingredient))
    return found


def in_use(session: Session, raw_material_key: int) -> bool:
    """Whether any formula line, of any version in any state, holds the raw material (BR-14, Q7)."""
    query = select(FormulaLine.formula_line_key).where(FormulaLine.raw_material_key == raw_material_key)
    return session.execute(query.limit(1)).first() is not None


def used_keys(session: Session) -> set[int]:
    """The raw materials that some formula line holds."""
    query = select(RawMaterial.raw_material_key).where(
        exists().where(FormulaLine.raw_material_key == RawMaterial.raw_material_key)
    )
    return set(session.execute(query).scalars())


def usage_of(session: Session, raw_material_key: int) -> list[Usage]:
    """The versions with a line of the raw material, by formula number, newest version first."""
    query = (
        select(
            Formula.formula_uid,
            Formula.formula_num,
            Formula.formula_name,
            FormulaVersion.version_seq_num,
            FormulaVersion.variant_letter_code,
            FormulaVersion.version_status_code,
        )
        .distinct()
        .join(FormulaVersion, FormulaVersion.formula_key == Formula.formula_key)
        .join(Phase, Phase.formula_version_key == FormulaVersion.formula_version_key)
        .join(FormulaLine, FormulaLine.phase_key == Phase.phase_key)
        .where(FormulaLine.raw_material_key == raw_material_key)
        .order_by(
            Formula.formula_num,
            FormulaVersion.version_seq_num.desc(),
            FormulaVersion.variant_letter_code,
        )
    )
    return [Usage(*row) for row in session.execute(query)]


def next_code(session: Session) -> str:
    """The next code from the sequence that never goes back (research R3)."""
    number = session.execute(text("SELECT nextval('raw_material_code_seq')")).scalar_one()
    return f"S-{number:03d}"


def replace_composition(session: Session, raw_material: RawMaterial, ingredient: Ingredient) -> None:
    """Make `ingredient` the raw material's one ingredient at 100 % (BR-15)."""
    session.execute(delete(Composition).where(Composition.raw_material_key == raw_material.raw_material_key))
    session.add(
        Composition(
            raw_material_key=raw_material.raw_material_key,
            ingredient_key=ingredient.ingredient_key,
            composition_share_pct=100,
        )
    )


def delete_raw_material(session: Session, raw_material: RawMaterial) -> None:
    """Delete a raw material; its composition goes with it (ON DELETE CASCADE)."""
    session.execute(delete(RawMaterial).where(RawMaterial.raw_material_key == raw_material.raw_material_key))
