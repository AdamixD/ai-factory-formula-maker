"""formula-maker's data model fits the stack's baseline migration (T-11, spec FR-003, AC US2/1-2).

US-10 commits the baseline migration with the models of every table (core af-fastapi); until then
these tests keep `docs/data-model.md` such that `scripts.baseline_migration` accepts it: the user
table `user_account` has `subject_id` under its own unique key, every other column is nullable or
has a default, and the seed gives exactly one account, the System user (subject `system`).
"""

from __future__ import annotations

import importlib.util
import secrets
from pathlib import Path

import pytest
from sqlalchemy import Engine, text

from app.core import db
from scripts import baseline_migration

SCHEMA = baseline_migration.SCHEMA
MODEL = baseline_migration.MODEL
SEED = (
    "INSERT INTO user_account (user_account_key, subject_id, audit_create_by_user_account_key, "
    "audit_update_by_user_account_key) OVERRIDING SYSTEM VALUE VALUES (1, 'system', 1, 1);\n"
)


def write(tmp_path: Path) -> Path:
    versions = tmp_path / "versions"
    versions.mkdir()
    return baseline_migration.write_baseline(SCHEMA, versions, MODEL)


def test_the_product_model_is_accepted_and_seeds_the_system_user(tmp_path: Path) -> None:
    assert db.USER_TABLE == "user_account"
    written = write(tmp_path).read_text(encoding="utf-8")
    assert SEED in written
    assert written.index("op.execute(SCHEMA)") < written.index("op.execute(SEED)")


@pytest.mark.db
def test_the_product_baseline_gives_one_account_the_system_user(tmp_path: Path, db_engine: Engine) -> None:
    spec = importlib.util.spec_from_file_location("baseline", write(tmp_path))
    assert spec is not None
    assert spec.loader is not None
    migration = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(migration)
    scratch = f"baseline_{secrets.token_hex(4)}"
    with db_engine.begin() as connection:
        connection.execute(text(f'CREATE SCHEMA "{scratch}"'))
        connection.execute(text(f'SET LOCAL search_path TO "{scratch}"'))
        connection.exec_driver_sql(migration.SCHEMA)
        connection.exec_driver_sql(migration.SEED)
        rows = connection.execute(
            text("SELECT user_account_key, subject_id, user_name, last_sign_in_ts FROM user_account")
        ).all()
        connection.execute(text(f'DROP SCHEMA "{scratch}" CASCADE'))
    assert [tuple(row) for row in rows] == [(1, "system", None, None)]
