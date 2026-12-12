"""Migration 0005: every catalogue change has its signer (#95 R2-1; specs/095-catalogue-signer-required
spec US1, FR-003).

Each case migrates a database of its own: to 0004, where a signer may still be missing, then to
head. The migration refuses, naming the table, while any row of the four tables has no signer, and
never fills one in (research R2).
"""

from __future__ import annotations

from pathlib import Path

import pytest
from alembic import command
from alembic.config import Config
from sqlalchemy import URL, create_engine, text
from sqlalchemy.exc import DBAPIError

from tests.databases import throwaway_database

pytestmark = pytest.mark.db

API = Path(__file__).resolve().parents[1]
TABLES = ["raw_material", "ingredient", "ingredient_limit", "limit_change"]
# One row of the table loses its signer (the initial load signed every row).
UNSIGN = {
    "raw_material": text(
        "UPDATE raw_material SET changed_by_user_account_key = NULL "
        "WHERE raw_material_key = (SELECT min(raw_material_key) FROM raw_material)"
    ),
    "ingredient": text(
        "UPDATE ingredient SET changed_by_user_account_key = NULL "
        "WHERE ingredient_key = (SELECT min(ingredient_key) FROM ingredient)"
    ),
    "ingredient_limit": text(
        "UPDATE ingredient_limit SET changed_by_user_account_key = NULL "
        "WHERE ingredient_limit_key = (SELECT min(ingredient_limit_key) FROM ingredient_limit)"
    ),
    "limit_change": text(
        "UPDATE limit_change SET changed_by_user_account_key = NULL "
        "WHERE limit_change_key = (SELECT min(limit_change_key) FROM limit_change)"
    ),
}


def migrate(url: URL, revision: str) -> None:
    config = Config(str(API / "alembic.ini"))
    config.attributes["url"] = url
    command.upgrade(config, revision)


def nullable(url: URL) -> dict[str, str]:
    engine = create_engine(url)
    try:
        with engine.connect() as connection:
            rows = connection.execute(
                text(
                    "SELECT table_name, is_nullable FROM information_schema.columns "
                    "WHERE column_name = 'changed_by_user_account_key' AND table_name = ANY(:tables)"
                ),
                {"tables": TABLES},
            )
            return {str(table): str(flag) for table, flag in rows}
    finally:
        engine.dispose()


@pytest.mark.parametrize("table", TABLES)
def test_the_migration_refuses_a_catalogue_row_without_its_signer(table: str) -> None:
    with throwaway_database() as url:
        migrate(url, "0004")
        engine = create_engine(url)
        try:
            with engine.begin() as connection:
                connection.execute(UNSIGN[table])
        finally:
            engine.dispose()
        with pytest.raises(DBAPIError, match=f"{table}: 1 row"):
            migrate(url, "head")
        assert nullable(url) == dict.fromkeys(TABLES, "YES")


def test_every_signer_is_required_after_the_migration() -> None:
    with throwaway_database() as url:
        migrate(url, "head")
        assert nullable(url) == dict.fromkeys(TABLES, "NO")
        engine = create_engine(url)
        try:
            for table in TABLES:  # AC US1/1: a change without its signer is refused
                with (
                    pytest.raises(DBAPIError, match=f'relation "{table}" violates not-null'),
                    engine.begin() as connection,
                ):
                    connection.execute(UNSIGN[table])
        finally:
            engine.dispose()
