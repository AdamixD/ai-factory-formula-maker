"""The comment of deviation.deviation_status_code: an accepted deviation also lapses when the
version's product type changes (US-13 Q2, BR-07; core ADR-0093: the migrations set schema.sql's
comments).

Revision ID: 0004
Revises: 0003
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0004"
down_revision: str | None = "0003"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute(
        "COMMENT ON COLUMN deviation.deviation_status_code IS 'Deviation Status Code: Stage of the deviation "
        "in its lifecycle. Validation rule: Deviation Status. Rule: lapses for good when the ingredient total "
        "rises above ingredient_total_share_pct or the version''s product type changes (BR-07); expires when "
        "its variant is not selected (BR-25).';"
    )


def downgrade() -> None:
    op.execute(
        "COMMENT ON COLUMN deviation.deviation_status_code IS 'Deviation Status Code: Stage of the deviation "
        "in its lifecycle. Validation rule: Deviation Status. Rule: lapses when the ingredient total rises "
        "above ingredient_total_share_pct (BR-07); expires when its variant is not selected (BR-25).';"
    )
