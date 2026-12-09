"""Name the System user `System` (US-10; specs/081-fastapi-stack data model, specs/090 research R10).

The baseline seeds the System user from the subject alone; its name is data, not schema.

Revision ID: 0002
Revises: 0001
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0002"
down_revision: str | None = "0001"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    op.execute("UPDATE user_account SET user_name = 'System' WHERE subject_id = 'system'")


def downgrade() -> None:
    op.execute("UPDATE user_account SET user_name = NULL WHERE subject_id = 'system'")
