"""Queries of the ingredient dictionary, its limits and their history."""

from __future__ import annotations

import datetime
import uuid
from collections.abc import Sequence

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.ingredients.models import Ingredient, IngredientLimit, LimitChange
from app.raw_materials.models import Composition, RawMaterial


def by_uid(session: Session, uid: uuid.UUID) -> Ingredient | None:
    return session.execute(select(Ingredient).where(Ingredient.ingredient_uid == uid)).scalar_one_or_none()


NAME_LOCK_CLASS = 90
"""The first key of the advisory locks on ingredient names (the story's issue, #90)."""


def lock_name(session: Session, name: str) -> None:
    """Serialise the writes of one name in any letter case until the transaction ends (spec Q6).

    The table's key `ak1_ingredient` is case-sensitive, so two concurrent writes of "Glycerin"
    and "glycerin" would both pass `name_taken`; the second now waits for the first.
    """
    session.execute(select(func.pg_advisory_xact_lock(NAME_LOCK_CLASS, func.hashtext(func.lower(name)))))


def name_taken(session: Session, name: str, *, other_than: int | None = None) -> bool:
    """Whether another ingredient has `name` in any letter case (spec Q6); call `lock_name` first."""
    query = select(Ingredient.ingredient_key).where(func.lower(Ingredient.inci_name) == name.lower())
    if other_than is not None:
        query = query.where(Ingredient.ingredient_key != other_than)
    return session.execute(query.limit(1)).first() is not None


def in_use(session: Session, ingredient_key: int) -> bool:
    """Whether a raw material consists of the ingredient (BR-23)."""
    query = select(Composition.raw_material_key).where(Composition.ingredient_key == ingredient_key)
    return session.execute(query.limit(1)).first() is not None


def all_ingredients(session: Session) -> Sequence[Ingredient]:
    return session.execute(select(Ingredient).order_by(func.lower(Ingredient.inci_name))).scalars().all()


def limits_of(session: Session, ingredient_keys: Sequence[int]) -> Sequence[IngredientLimit]:
    if not ingredient_keys:
        return []
    query = select(IngredientLimit).where(IngredientLimit.ingredient_key.in_(ingredient_keys))
    return session.execute(query).scalars().all()


def raw_material_counts(session: Session) -> dict[int, int]:
    query = select(Composition.ingredient_key, func.count()).group_by(Composition.ingredient_key)
    return {key: count for key, count in session.execute(query)}


def raw_materials_of(session: Session, ingredient_key: int) -> Sequence[RawMaterial]:
    query = (
        select(RawMaterial)
        .join(Composition, Composition.raw_material_key == RawMaterial.raw_material_key)
        .where(Composition.ingredient_key == ingredient_key)
        .order_by(RawMaterial.raw_material_code)
    )
    return session.execute(query).scalars().all()


def limit(session: Session, ingredient_key: int, kind: str, product_type: str) -> IngredientLimit | None:
    query = select(IngredientLimit).where(
        IngredientLimit.ingredient_key == ingredient_key,
        IngredientLimit.limit_kind_code == kind,
        IngredientLimit.product_type_code == product_type,
    )
    return session.execute(query.with_for_update()).scalar_one_or_none()


def changes_of(session: Session, ingredient_key: int) -> Sequence[LimitChange]:
    query = (
        select(LimitChange)
        .where(LimitChange.ingredient_key == ingredient_key)
        .order_by(LimitChange.change_ts.desc(), LimitChange.limit_change_key.desc())
    )
    return session.execute(query).scalars().all()


def lock(session: Session, ingredient: Ingredient) -> None:
    """Serialise the changes of one ingredient (its limits and history are kept in order)."""
    session.execute(
        select(Ingredient.ingredient_key)
        .where(Ingredient.ingredient_key == ingredient.ingredient_key)
        .with_for_update()
    )


def delete_ingredient(session: Session, ingredient: Ingredient) -> None:
    """Delete an ingredient; its limits and their history go with it (BR-27, ON DELETE CASCADE)."""
    session.execute(delete(Ingredient).where(Ingredient.ingredient_key == ingredient.ingredient_key))


def now(session: Session) -> datetime.datetime:
    """The transaction's time (PostgreSQL `now()`): every change of one request shares it."""
    return session.execute(select(func.now())).scalar_one()
