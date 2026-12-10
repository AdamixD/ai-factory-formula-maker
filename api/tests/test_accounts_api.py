"""The signed-in user and account creation (spec US4, Q1, Q2; FR-001, FR-002)."""

from __future__ import annotations

import pytest
from sqlalchemy import text

from tests.api_support import REGULATORY, Api

pytestmark = pytest.mark.db


def account(api: Api, subject: str) -> dict[str, object]:
    rows = api.rows(
        "SELECT user_account_uid, user_name, last_sign_in_ts, audit_create_by_user_account_key "
        "FROM user_account WHERE subject_id = :s",
        s=subject,
    )
    return dict(rows[0]) if rows else {}


def test_the_first_call_creates_the_account_with_a_name_and_a_sign_in(api: Api) -> None:
    response = api.call(
        "GET", "/v1/me", roles=["Formula.Viewer", "Ingredient.Reader", "Unknown.Role"], subject="u-1"
    )

    assert response.status_code == 200, response.text
    body = response.json()
    created = account(api, "u-1")
    assert body == {
        "id": str(created["user_account_uid"]),
        "userName": "u-1",
        "roles": ["Formula.Viewer", "Ingredient.Reader"],
    }
    assert created["user_name"] == "u-1"  # the subject as a stand-in until core gives a name (Q1)
    assert created["last_sign_in_ts"] is not None
    assert created["audit_create_by_user_account_key"] == 1  # created by the System user


def test_a_later_call_keeps_the_account_and_moves_the_last_sign_in(api: Api) -> None:
    first = api.call("GET", "/v1/me", roles=REGULATORY, subject="u-2").json()
    signed_in = account(api, "u-2")["last_sign_in_ts"]

    second = api.call("GET", "/v1/me", roles=REGULATORY, subject="u-2").json()

    assert second["id"] == first["id"]
    assert account(api, "u-2")["last_sign_in_ts"] > signed_in  # type: ignore[operator]


def test_a_sign_in_refreshes_the_name_and_a_write_keeps_it(api: Api) -> None:
    api.call("GET", "/v1/me", roles=REGULATORY, subject="u-5")
    with api.engine.begin() as connection:
        connection.execute(text("UPDATE user_account SET user_name = 'Old name' WHERE subject_id = 'u-5'"))

    api.call("POST", "/v1/ingredients", {"inciName": "Aqua"}, subject="u-5")
    assert account(api, "u-5")["user_name"] == "Old name"  # a write fills only a missing name

    api.call("GET", "/v1/me", roles=REGULATORY, subject="u-5")
    assert account(api, "u-5")["user_name"] == "u-5"  # the name at the latest sign-in (Q1)


def test_a_first_write_creates_the_account_that_the_record_names(api: Api) -> None:
    created = api.call("POST", "/v1/ingredients", {"inciName": "Glycerin"}, subject="u-3")

    assert created.status_code == 201, created.text
    assert created.json()["changedBy"]["userName"] == "u-3"
    row = account(api, "u-3")
    assert row["user_name"] == "u-3"
    assert row["last_sign_in_ts"] is not None


def test_a_read_creates_no_account(api: Api) -> None:
    assert api.call("GET", "/v1/ingredients", subject="u-4").status_code == 200
    assert account(api, "u-4") == {}


def test_without_formula_viewer_the_answer_is_403(api: Api) -> None:
    response = api.call("GET", "/v1/me", roles=["Ingredient.Reader"], subject="u-5")

    assert response.status_code == 403
    assert account(api, "u-5") == {}


def test_the_system_user_is_named_system(api: Api) -> None:
    assert api.scalar("SELECT user_name FROM user_account WHERE subject_id = 'system'") == "System"
