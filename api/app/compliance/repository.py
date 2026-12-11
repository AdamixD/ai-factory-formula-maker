"""Queries the compliance rule reads: versions in force, their lines and applied limits."""

from __future__ import annotations

import uuid
from collections import defaultdict
from collections.abc import Sequence
from dataclasses import dataclass
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.compliance.rules import Applied, Line
from app.formulas.models import AppliedLimit, Formula, FormulaLine, FormulaVersion, Phase
from app.formulas.schemas import VersionStatus
from app.ingredients.limits import AppliedLimitState
from app.ingredients.models import IngredientLimit
from app.raw_materials.models import Composition

IN_FORCE = VersionStatus.APPROVED


@dataclass(frozen=True)
class VersionInForce:
    formula_version_key: int
    product_type_code: str
    formula_uid: uuid.UUID
    formula_num: str
    version_seq_num: int


def in_force_with(session: Session, ingredient_key: int, product_type: str) -> Sequence[VersionInForce]:
    """The versions in force of `product_type` with a line whose raw material holds the ingredient."""
    holds = (
        select(Phase.formula_version_key)
        .join(FormulaLine, FormulaLine.phase_key == Phase.phase_key)
        .join(Composition, Composition.raw_material_key == FormulaLine.raw_material_key)
        .where(Composition.ingredient_key == ingredient_key)
    )
    return _versions(
        session,
        FormulaVersion.version_status_code == IN_FORCE,
        FormulaVersion.product_type_code == product_type,
        FormulaVersion.formula_version_key.in_(holds),
    )


def in_force(session: Session, version_keys: Sequence[int]) -> Sequence[VersionInForce]:
    return _versions(
        session,
        FormulaVersion.version_status_code == IN_FORCE,
        FormulaVersion.formula_version_key.in_(version_keys),
    )


def _versions(session: Session, *where: object) -> Sequence[VersionInForce]:
    query = (
        select(
            FormulaVersion.formula_version_key,
            FormulaVersion.product_type_code,
            Formula.formula_uid,
            Formula.formula_num,
            FormulaVersion.version_seq_num,
        )
        .join(Formula, Formula.formula_key == FormulaVersion.formula_key)
        .where(*where)  # type: ignore[arg-type]
        .order_by(Formula.formula_num, FormulaVersion.version_seq_num)
    )
    return [VersionInForce(*row) for row in session.execute(query)]


def lines_of(session: Session, version_keys: Sequence[int]) -> dict[int, list[Line]]:
    """The lines of each version with the composition of their raw materials."""
    if not version_keys:
        return {}
    rows = session.execute(
        select(
            Phase.formula_version_key,
            FormulaLine.line_share_pct,
            FormulaLine.qs_flag,
            FormulaLine.raw_material_key,
        )
        .join(Phase, Phase.phase_key == FormulaLine.phase_key)
        .where(Phase.formula_version_key.in_(version_keys))
    )
    found = list(rows)
    compositions: dict[int, dict[int, Decimal]] = defaultdict(dict)
    raw_materials = {row[3] for row in found}
    if raw_materials:
        for raw_material, ingredient, composition_share in session.execute(
            select(
                Composition.raw_material_key, Composition.ingredient_key, Composition.composition_share_pct
            ).where(Composition.raw_material_key.in_(raw_materials))
        ):
            compositions[raw_material][ingredient] = composition_share
    lines: dict[int, list[Line]] = defaultdict(list)
    for version, share, qs, raw_material in found:
        lines[version].append(Line(share=share, qs=qs, composition=compositions[raw_material]))
    return lines


def applied_of(session: Session, version_keys: Sequence[int]) -> dict[tuple[int, int], Applied]:
    """The applied limits of the versions, by (version key, ingredient key)."""
    if not version_keys:
        return {}
    rows = session.execute(
        select(
            AppliedLimit.formula_version_key,
            AppliedLimit.ingredient_key,
            AppliedLimit.applied_limit_state_code,
            AppliedLimit.max_share_pct,
        ).where(AppliedLimit.formula_version_key.in_(version_keys))
    )
    return {
        (version, ingredient): Applied(AppliedLimitState(state), share)
        for version, ingredient, state, share in rows
    }


def limits_of(session: Session, ingredient_keys: Sequence[int]) -> dict[int, list[IngredientLimit]]:
    """The current limits of the ingredients, by ingredient key."""
    found: dict[int, list[IngredientLimit]] = defaultdict(list)
    if ingredient_keys:
        query = select(IngredientLimit).where(IngredientLimit.ingredient_key.in_(ingredient_keys))
        for row in session.execute(query).scalars():
            found[row.ingredient_key].append(row)
    return found
