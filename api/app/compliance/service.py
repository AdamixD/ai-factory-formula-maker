"""The compliance flag and the impact preview of a limit change (BR-16, FR-37; research R8).

The ingredient dictionary's preview (`affected_by`) and, from US-12, the formula reads (`flags`)
use the same rule. The service only reads; it never commits.
"""

from __future__ import annotations

from collections.abc import Sequence
from decimal import Decimal

from sqlalchemy.orm import Session

from app.compliance import repository
from app.compliance.repository import VersionInForce
from app.compliance.rules import ingredient_totals, not_compliant
from app.ingredients.limits import LimitLike, effective_limit


class ComplianceService:
    def __init__(self, session: Session) -> None:
        self.session = session

    def affected_by(
        self, ingredient_key: int, product_type: str, limits_after: Sequence[LimitLike]
    ) -> list[VersionInForce]:
        """The versions in force of `product_type` that the ingredient would flag with
        `limits_after` as its limits, already flagged ones included, by formula number (Q4)."""
        versions = repository.in_force_with(self.session, ingredient_key, product_type)
        keys = [version.formula_version_key for version in versions]
        lines = repository.lines_of(self.session, keys)
        applied = repository.applied_of(self.session, keys)
        current = effective_limit(limits_after, product_type)
        return [
            version
            for version in versions
            if not_compliant(
                ingredient_totals(lines.get(version.formula_version_key, [])).get(ingredient_key, Decimal(0)),
                current,
                applied.get((version.formula_version_key, ingredient_key)),
            )
        ]

    def flags(self, version_keys: Sequence[int]) -> dict[int, bool]:
        """The compliance flag of each version in force among `version_keys` (for US-12)."""
        versions = repository.in_force(self.session, version_keys)
        keys = [version.formula_version_key for version in versions]
        lines = repository.lines_of(self.session, keys)
        applied = repository.applied_of(self.session, keys)
        totals = {key: ingredient_totals(lines.get(key, [])) for key in keys}
        limits = repository.limits_of(self.session, sorted({i for t in totals.values() for i in t}))
        return {
            version.formula_version_key: any(
                not_compliant(
                    total,
                    effective_limit(limits.get(ingredient, []), version.product_type_code),
                    applied.get((version.formula_version_key, ingredient)),
                )
                for ingredient, total in totals[version.formula_version_key].items()
            )
            for version in versions
        }
