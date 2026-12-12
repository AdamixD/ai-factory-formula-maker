"""The application on the test database with in-process tokens, for the endpoint tests (US-10).

`Api` binds the app's sessions to the throwaway database of `conftest.database`, validates tokens
of the in-process issuer (`tests/oidc_issuer.py`), empties the product's tables before each test
(keeping the System user) and seeds rows that later stories' operations will write (raw materials,
approved formula versions) straight into the database.
"""

from __future__ import annotations

import datetime
from collections.abc import Iterator, Mapping, Sequence
from decimal import Decimal
from typing import Any

from fastapi import FastAPI
from fastapi.testclient import TestClient
from sqlalchemy import Engine, text
from sqlalchemy.orm import Session, sessionmaker

from app.common.types import company_today
from app.core.auth import get_validator
from app.core.db import get_session
from tests.oidc_issuer import Issuer

TABLES = (
    "version_event, warning_acknowledgement, deviation, applied_limit, formula_line, phase, "
    "formula_version_editor, reserved_formula_num, formula_version, formula, composition, "
    "raw_material, limit_change, ingredient_limit, ingredient"
)
REGULATORY = [
    "Formula.Viewer",
    "Formula.Reader",
    "RawMaterial.Reader",
    "Ingredient.Reader",
    "Ingredient.Editor",
]
SENIOR_TECHNOLOGIST = [
    "Formula.Viewer",
    "Formula.Reader",
    "Formula.Author",
    "Formula.Reviewer",
    "RawMaterial.Reader",
    "RawMaterial.Editor",
    "Ingredient.Reader",
]
TECHNOLOGIST = [
    "Formula.Viewer",
    "Formula.Reader",
    "Formula.Author",
    "RawMaterial.Reader",
    "Ingredient.Reader",
]


class Api:
    def __init__(self, app: FastAPI, engine: Engine) -> None:
        self.engine = engine
        self.issuer = Issuer()
        factory = sessionmaker(bind=engine, expire_on_commit=False)

        def session() -> Iterator[Session]:
            with factory() as opened:
                yield opened

        app.dependency_overrides[get_session] = session
        app.dependency_overrides[get_validator] = self.issuer.validator
        self.client = TestClient(app, raise_server_exceptions=False)

    def reset(self) -> None:
        with self.engine.begin() as connection:
            connection.execute(text(f"TRUNCATE {TABLES} RESTART IDENTITY CASCADE"))
            connection.execute(text("DELETE FROM user_account WHERE subject_id <> 'system'"))
            # The next code after the initial load's S-016 (US-11 research R3).
            connection.execute(text("ALTER SEQUENCE raw_material_code_seq RESTART WITH 17"))

    def headers(self, roles: Sequence[str] = REGULATORY, subject: str = "regulatory-1") -> dict[str, str]:
        profile = self.issuer.profile
        return self.issuer.bearer(**{profile.subject: subject, profile.roles: list(roles)})

    def call(self, method: str, path: str, body: Any = None, **who: Any) -> Any:
        """A request as `who` (roles, subject); the response."""
        return self.client.request(method, path, json=body, headers=self.headers(**who))

    def rows(self, sql: str, **params: Any) -> list[Mapping[str, Any]]:
        with self.engine.connect() as connection:
            return [dict(row._mapping) for row in connection.execute(text(sql), params)]

    def scalar(self, sql: str, **params: Any) -> Any:
        with self.engine.connect() as connection:
            return connection.execute(text(sql), params).scalar()

    # ------------------------------------------------------------------ seeds (System user, key 1)

    def ingredient(self, inci_name: str) -> int:
        """An ingredient without limits, signed by the System user."""
        with self.engine.begin() as connection:
            key = connection.execute(
                text(
                    "INSERT INTO ingredient (inci_name, changed_by_user_account_key, last_change_ts, audit_create_by_user_account_key, "
                    "audit_update_by_user_account_key) VALUES (:n, 1, now(), 1, 1) RETURNING ingredient_key"
                ),
                {"n": inci_name},
            ).scalar_one()
        return int(key)

    def ingredient_uid(self, inci_name: str) -> str:
        return str(self.scalar("SELECT ingredient_uid FROM ingredient WHERE inci_name = :n", n=inci_name))

    def ingredient_key(self, inci_name: str) -> int:
        return int(self.scalar("SELECT ingredient_key FROM ingredient WHERE inci_name = :n", n=inci_name))

    def raw_material(self, code: str, ingredient: str, share: str = "100") -> int:
        """A raw material that consists of `ingredient` (by INCI name) at `share` %."""
        with self.engine.begin() as connection:
            key = connection.execute(
                text(
                    "INSERT INTO raw_material (raw_material_code, trade_name, function_desc, supplier_name, "
                    "raw_material_status_code, changed_by_user_account_key, last_change_ts, audit_create_by_user_account_key, "
                    "audit_update_by_user_account_key) VALUES (:code, :name, 'Test', 'Test supplier', 'active', "
                    "1, now(), 1, 1) RETURNING raw_material_key"
                ),
                {"code": code, "name": f"Trade {code}"},
            ).scalar_one()
            connection.execute(
                text(
                    "INSERT INTO composition (raw_material_key, ingredient_key, composition_share_pct, "
                    "audit_create_by_user_account_key, audit_update_by_user_account_key) "
                    "SELECT :rm, ingredient_key, :share, 1, 1 FROM ingredient WHERE inci_name = :inci"
                ),
                {"rm": key, "share": Decimal(share), "inci": ingredient},
            )
        return int(key)

    def approved_version(
        self,
        formula_num: str,
        product_type: str,
        lines: Sequence[tuple[int, str | None]],
        applied: Mapping[str, tuple[str, str | None]] | None = None,
        status: str = "approved",
    ) -> int:
        """A formula with one version in `status`, one phase of `lines` (raw material key, share or
        None for q.s.) and its applied limits (INCI name → (state, max share or None))."""
        with self.engine.begin() as connection:
            formula = connection.execute(
                text(
                    "INSERT INTO formula (formula_num, formula_name, formula_status_code, "
                    "audit_create_by_user_account_key, audit_update_by_user_account_key) "
                    "VALUES (:num, 'Test formula', 'in_use', 1, 1) RETURNING formula_key"
                ),
                {"num": formula_num},
            ).scalar_one()
            version = connection.execute(
                text(
                    "INSERT INTO formula_version (formula_key, version_seq_num, variant_letter_code, "
                    "version_status_code, product_type_code, author_user_account_key, approved_by_user_account_key, "
                    "approval_ts, last_change_ts, audit_create_by_user_account_key, audit_update_by_user_account_key) "
                    "VALUES (:f, 1, 'A', :status, :type, 1, 1, now(), now(), 1, 1) RETURNING formula_version_key"
                ),
                {"f": formula, "status": status, "type": product_type},
            ).scalar_one()
            phase = connection.execute(
                text(
                    "INSERT INTO phase (formula_version_key, phase_letter_code, phase_desc, "
                    "audit_create_by_user_account_key, audit_update_by_user_account_key) "
                    "VALUES (:v, 'a', 'Phase A', 1, 1) RETURNING phase_key"
                ),
                {"v": version},
            ).scalar_one()
            for position, (raw_material, share) in enumerate(lines, start=1):
                connection.execute(
                    text(
                        "INSERT INTO formula_line (phase_key, raw_material_key, line_share_pct, qs_flag, "
                        "position_seq_num, audit_create_by_user_account_key, audit_update_by_user_account_key) "
                        "VALUES (:p, :rm, :share, :qs, :pos, 1, 1)"
                    ),
                    {
                        "p": phase,
                        "rm": raw_material,
                        "share": Decimal(share) if share is not None else None,
                        "qs": share is None,
                        "pos": position,
                    },
                )
            for inci, (state, share) in (applied or {}).items():
                connection.execute(
                    text(
                        "INSERT INTO applied_limit (formula_version_key, ingredient_key, applied_limit_state_code, "
                        "max_share_pct, audit_create_by_user_account_key) "
                        "SELECT :v, ingredient_key, :state, :share, 1 FROM ingredient WHERE inci_name = :inci"
                    ),
                    {"v": version, "state": state, "share": Decimal(share) if share else None, "inci": inci},
                )
        return int(version)

    def formula(self, formula_num: str, versions: Sequence[tuple[int, str, str, Sequence[int]]]) -> int:
        """A formula named "Formula <num>" with `versions` (number, letter, status, raw material keys
        of its lines in one phase); nothing else of the formula is checked (US-11 usage)."""
        with self.engine.begin() as connection:
            formula = connection.execute(
                text(
                    "INSERT INTO formula (formula_num, formula_name, formula_status_code, "
                    "audit_create_by_user_account_key, audit_update_by_user_account_key) "
                    "VALUES (:num, :name, 'in_use', 1, 1) RETURNING formula_key"
                ),
                {"num": formula_num, "name": f"Formula {formula_num}"},
            ).scalar_one()
            for number, letter, status, raw_materials in versions:
                version = connection.execute(
                    text(
                        "INSERT INTO formula_version (formula_key, version_seq_num, variant_letter_code, "
                        "version_status_code, product_type_code, author_user_account_key, last_change_ts, "
                        "audit_create_by_user_account_key, audit_update_by_user_account_key) "
                        "VALUES (:f, :n, :l, :s, 'leave_on', 1, now(), 1, 1) RETURNING formula_version_key"
                    ),
                    {"f": formula, "n": number, "l": letter, "s": status},
                ).scalar_one()
                phase = connection.execute(
                    text(
                        "INSERT INTO phase (formula_version_key, phase_letter_code, phase_desc, "
                        "audit_create_by_user_account_key, audit_update_by_user_account_key) "
                        "VALUES (:v, 'a', 'Phase A', 1, 1) RETURNING phase_key"
                    ),
                    {"v": version},
                ).scalar_one()
                for position, raw_material in enumerate(raw_materials, start=1):
                    connection.execute(
                        text(
                            "INSERT INTO formula_line (phase_key, raw_material_key, line_share_pct, qs_flag, "
                            "position_seq_num, audit_create_by_user_account_key, "
                            "audit_update_by_user_account_key) VALUES (:p, :rm, 1, false, :pos, 1, 1)"
                        ),
                        {"p": phase, "rm": raw_material, "pos": position},
                    )
        return int(formula)


def today_in_poland() -> str:
    return company_today().isoformat()


def tomorrow_in_poland() -> str:
    return (company_today() + datetime.timedelta(days=1)).isoformat()
