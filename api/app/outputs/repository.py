"""The queries of the outputs that no other slice has (US-14 data-model.md Reads): the version's
formula, the version that superseded it and its accepted deviations. The composition, the applied
limits and the users come from the queries of US-10 and US-12."""

from __future__ import annotations

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.approvals.rules import DeviationStatus
from app.formulas.models import Deviation, Formula, FormulaVersion
from app.ingredients.models import Ingredient


def formula_of(session: Session, version: FormulaVersion) -> Formula:
    return session.execute(select(Formula).where(Formula.formula_key == version.formula_key)).scalar_one()


def superseding(session: Session, version: FormulaVersion) -> FormulaVersion | None:
    """The approved or superseded version of the same formula that came next after `version`."""
    query = (
        select(FormulaVersion)
        .where(
            FormulaVersion.formula_key == version.formula_key,
            FormulaVersion.version_seq_num > version.version_seq_num,
            FormulaVersion.approval_ts.is_not(None),
        )
        .order_by(FormulaVersion.version_seq_num)
        .limit(1)
    )
    return session.execute(query).scalar_one_or_none()


def accepted_deviations(session: Session, version_key: int) -> list[tuple[Deviation, str]]:
    """The accepted deviations of a version with their INCI names, by INCI name."""
    query = (
        select(Deviation, Ingredient.inci_name)
        .join(Ingredient, Ingredient.ingredient_key == Deviation.ingredient_key)
        .where(
            Deviation.formula_version_key == version_key,
            Deviation.deviation_status_code == DeviationStatus.ACCEPTED,
        )
        .order_by(Ingredient.inci_name, Deviation.deviation_key)
    )
    return [(row, inci) for row, inci in session.execute(query)]
