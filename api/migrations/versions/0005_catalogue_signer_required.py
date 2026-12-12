"""Every catalogue change has its signer: `changed_by_user_account_key` of raw_material, ingredient,
ingredient_limit and limit_change becomes NOT NULL (#95 R2-1; specs/095-catalogue-signer-required
research R2).

The migration first refuses, naming the table, while any row has no signer: a signer cannot be
invented after the fact (NFR-02), so it is never filled in. Static SQL, so the offline SQL is the
same change. The tables are the catalogue (tens of rows) and nothing runs in production yet (P4),
so `SET NOT NULL`'s scan under its lock is accepted: Squawk's `adding-not-nullable-field` is ignored
for these four statements only (`-- squawk-ignore`), instead of a NOT VALID check, its validation and
its drop around each. The comments of the four foreign keys carry the new cardinality, as
`docs/generated/schema.sql` has them (core ADR-0093).

Revision ID: 0005
Revises: 0004
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0005"
down_revision: str | None = "0004"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = ("raw_material", "ingredient", "ingredient_limit", "limit_change")

REFUSE_UNSIGNED = """
DO $$
DECLARE
    unsigned bigint;
BEGIN
{checks}
END
$$;
"""

CHECK = """    SELECT count(*) INTO unsigned FROM {table} WHERE changed_by_user_account_key IS NULL;
    IF unsigned > 0 THEN
        RAISE EXCEPTION '{table}: % row(s) without a signer (changed_by_user_account_key); sign them before this migration', unsigned;
    END IF;"""


# The comment of each table's foreign key to user_account: (constraint, the relation's words).
RELATIONS = {
    "raw_material": (
        "fk_user_account_raw_material_changed_by",
        "User Account last changed Raw Material; Raw Material was last changed by User Account.",
    ),
    "ingredient": (
        "fk_user_account_ingredient_changed_by",
        "User Account last changed Ingredient; Ingredient was last changed by User Account.",
    ),
    "ingredient_limit": (
        "fk_user_account_ingredient_limit_changed_by",
        "User Account last changed Ingredient Limit; Ingredient Limit was last changed by User Account.",
    ),
    "limit_change": (
        "fk_user_account_limit_change_changed_by",
        "User Account makes Limit Change; Limit Change is made by User Account.",
    ),
}


def comment(table: str, cardinality: str) -> str:
    constraint, words = RELATIONS[table]
    return f"COMMENT ON CONSTRAINT {constraint} ON {table} IS '{words} Cardinality {cardinality}.';"


def upgrade() -> None:
    op.execute(REFUSE_UNSIGNED.format(checks="\n".join(CHECK.format(table=table) for table in TABLES)))
    for table in TABLES:
        op.execute(
            "-- squawk-ignore adding-not-nullable-field\n"
            f"ALTER TABLE {table} ALTER COLUMN changed_by_user_account_key SET NOT NULL;"
        )
        op.execute(comment(table, "1 : 0..n"))


def downgrade() -> None:
    for table in reversed(TABLES):
        op.execute(comment(table, "0..1 : 0..n"))
        op.alter_column(table, "changed_by_user_account_key", nullable=True)
