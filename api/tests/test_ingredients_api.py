"""The ingredient dictionary, its limits and their history (spec US1, US2; FR-003 to FR-008).

A refusal of an invariant carries the vector's error code at the vector's pointer (422
`errors[].code`); a refusal of a stored state carries the problem's `code` (404, 409).
"""

from __future__ import annotations

import datetime
import time
from concurrent.futures import ThreadPoolExecutor
from typing import Any, cast

import pytest
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.ingredients import repository
from app.ingredients.models import Ingredient
from app.ingredients.repository import NAME_LOCK_CLASS
from app.ingredients.service import IngredientService
from tests.api_support import TECHNOLOGIST, Api, today_in_poland, tomorrow_in_poland

pytestmark = pytest.mark.db

LEGAL_LEAVE_ON = "legal/leave_on"


def create(api: Api, name: str) -> dict[str, Any]:
    response = api.call("POST", "/v1/ingredients", {"inciName": name})
    assert response.status_code == 201, response.text
    return dict(response.json())


def limit_body(**overrides: Any) -> dict[str, Any]:
    body = {
        "limitFormCode": "number",
        "maxSharePct": "0.5",
        "conditionDesc": None,
        "sourceDesc": "Annex V/29",
        "verificationDate": today_in_poland(),
    }
    body.update(overrides)
    return body


def save(api: Api, ingredient: str, address: str = LEGAL_LEAVE_ON, **overrides: Any) -> Any:
    return api.call("PUT", f"/v1/ingredients/{ingredient}/limits/{address}", limit_body(**overrides))


def changes(api: Api, ingredient: str) -> list[dict[str, Any]]:
    response = api.call("GET", f"/v1/ingredients/{ingredient}/limit-changes")
    assert response.status_code == 200, response.text
    return list(response.json())


def instant(body: dict[str, Any]) -> datetime.datetime:
    """`lastChangeTs` as a time: its ISO text has no fraction at a whole second."""
    return datetime.datetime.fromisoformat(body["lastChangeTs"])


def refusal(response: Any) -> tuple[int, list[tuple[str, str]]]:
    body = response.json()
    return response.status_code, [(error["pointer"], error["code"]) for error in body.get("errors") or []]


# ---------------------------------------------------------------- US1: the dictionary


def test_an_ingredient_is_added_trimmed_and_named_by_its_editor(api: Api) -> None:
    body = create(api, "  Glycerin ")

    assert body["inciName"] == "Glycerin"
    assert body["limits"] == []
    assert body["rawMaterials"] == []
    assert body["changedBy"]["userName"] == "regulatory-1"
    assert api.call("GET", f"/v1/ingredients/{body['id']}").json() == body


def test_a_name_another_ingredient_has_in_any_case_is_refused(api: Api) -> None:
    create(api, "Glycerin")
    other = create(api, "Niacinamide")

    created = api.call("POST", "/v1/ingredients", {"inciName": "glycerin "})
    renamed = api.call("PUT", f"/v1/ingredients/{other['id']}", {"inciName": "GLYCERIN"})

    for response in (created, renamed):
        assert response.status_code == 409
        assert response.json()["code"] == "ingredient-name-taken"


def test_a_concurrent_write_of_the_name_in_another_case_waits_and_is_refused(api: Api) -> None:
    with api.engine.connect() as other:
        transaction = other.begin()
        # Another writer of "Glycerin" holds the name's lock (repository.lock_name).
        other.execute(
            text("SELECT pg_advisory_xact_lock(:c, hashtext(lower('Glycerin')))"), {"c": NAME_LOCK_CLASS}
        )
        with ThreadPoolExecutor(1) as pool:
            pending = pool.submit(api.call, "POST", "/v1/ingredients", {"inciName": "glycerin"})
            time.sleep(0.5)
            assert not pending.done()  # the request waits for the other writer
            other.execute(
                text(
                    "INSERT INTO ingredient (inci_name, last_change_ts, audit_create_by_user_account_key, "
                    "audit_update_by_user_account_key) VALUES ('Glycerin', now(), 1, 1)"
                )
            )
            transaction.commit()
            response = pending.result(timeout=10)

    assert response.status_code == 409
    assert response.json()["code"] == "ingredient-name-taken"


def test_a_name_the_check_missed_is_refused_by_the_table_key(
    api: Api, monkeypatch: pytest.MonkeyPatch
) -> None:
    create(api, "Glycerin")
    monkeypatch.setattr(repository, "name_taken", lambda *args, **kwargs: False)

    response = api.call("POST", "/v1/ingredients", {"inciName": "Glycerin"})

    assert response.status_code == 409
    assert response.json()["code"] == "ingredient-name-taken"


def test_another_integrity_error_of_a_name_flush_is_raised_again() -> None:
    class Failing:
        rolled_back = False

        def flush(self) -> None:
            raise IntegrityError("UPDATE ingredient", {}, Exception("ck_ingredient_inci_name"))

        def rollback(self) -> None:
            self.rolled_back = True

    session = Failing()
    service = IngredientService(cast(Any, session), cast(Any, None))

    with pytest.raises(IntegrityError):
        service.flush_name(Ingredient(inci_name="Glycerin"))
    assert session.rolled_back


def test_renaming_to_its_own_name_in_another_case_is_allowed(api: Api) -> None:
    ingredient = create(api, "Glycerine")

    response = api.call("PUT", f"/v1/ingredients/{ingredient['id']}", {"inciName": "GLYCERINE"})

    assert response.status_code == 200, response.text
    assert response.json()["inciName"] == "GLYCERINE"


def test_an_ingredient_a_raw_material_consists_of_is_neither_renamed_nor_deleted(api: Api) -> None:
    ingredient = create(api, "Niacinamide")
    api.raw_material("S-101", "Niacinamide")

    renamed = api.call("PUT", f"/v1/ingredients/{ingredient['id']}", {"inciName": "Niacinamid"})
    deleted = api.call("DELETE", f"/v1/ingredients/{ingredient['id']}")

    for response in (renamed, deleted):
        assert response.status_code == 409
        assert response.json()["code"] == "ingredient-in-use"
    detail = api.call("GET", f"/v1/ingredients/{ingredient['id']}").json()
    assert detail["inciName"] == "Niacinamide"
    assert [(r["rawMaterialCode"], r["rawMaterialStatusCode"]) for r in detail["rawMaterials"]] == [
        ("S-101", "active")
    ]


def test_deleting_an_ingredient_takes_its_limits_and_history_with_it(api: Api) -> None:
    ingredient = create(api, "Phenoxyethanol")
    assert save(api, ingredient["id"]).status_code == 200

    assert api.call("DELETE", f"/v1/ingredients/{ingredient['id']}").status_code == 204

    assert api.call("GET", f"/v1/ingredients/{ingredient['id']}").json()["code"] == "ingredient-not-found"
    assert api.scalar("SELECT count(*) FROM limit_change") == 0
    assert api.scalar("SELECT count(*) FROM ingredient_limit") == 0


def test_the_list_shows_effective_limits_verification_and_raw_materials(api: Api) -> None:
    glycerin = create(api, "Glycerin")
    phenoxy = create(api, "Phenoxyethanol")
    save(api, phenoxy["id"], LEGAL_LEAVE_ON, maxSharePct="1")
    save(api, phenoxy["id"], "internal/leave_on", maxSharePct="0.8", verificationDate="2026-01-15")
    save(
        api,
        phenoxy["id"],
        "legal/rinse_off",
        limitFormCode="text",
        maxSharePct=None,
        conditionDesc="Only for adults",
    )
    save(api, glycerin["id"], LEGAL_LEAVE_ON, limitFormCode="not_restricted", maxSharePct=None)
    save(api, glycerin["id"], "legal/rinse_off", limitFormCode="not_restricted", maxSharePct=None)
    api.raw_material("S-201", "Glycerin")

    rows = {row["inciName"]: row for row in api.call("GET", "/v1/ingredients", roles=TECHNOLOGIST).json()}

    assert list(rows) == ["Glycerin", "Phenoxyethanol"]
    assert rows["Phenoxyethanol"]["leaveOn"] == {
        "appliedLimitStateCode": "number",
        "maxSharePct": "0.8",
        "limitKindCode": "internal",
        "conditions": [],
    }
    assert rows["Phenoxyethanol"]["rinseOff"]["appliedLimitStateCode"] == "text"
    assert rows["Phenoxyethanol"]["rinseOff"]["conditions"] == [
        {"limitKindCode": "legal", "conditionDesc": "Only for adults"}
    ]
    assert rows["Phenoxyethanol"]["verificationDate"] == "2026-01-15"
    assert rows["Phenoxyethanol"]["toVerify"] is False
    assert rows["Phenoxyethanol"]["rawMaterialCount"] == 0
    assert rows["Glycerin"]["leaveOn"]["appliedLimitStateCode"] == "not_restricted"
    assert rows["Glycerin"]["rawMaterialCount"] == 1


def test_an_ingredient_without_a_limit_for_a_product_type_waits_for_verification(api: Api) -> None:
    ingredient = create(api, "Retinol")
    save(api, ingredient["id"], LEGAL_LEAVE_ON)

    row = api.call("GET", "/v1/ingredients").json()[0]

    assert row["rinseOff"] == {
        "appliedLimitStateCode": "missing",
        "maxSharePct": None,
        "limitKindCode": None,
        "conditions": [],
    }
    assert row["toVerify"] is True


@pytest.mark.parametrize(
    ("method", "path", "body"),
    [
        ("POST", "/v1/ingredients", {"inciName": "Aqua"}),
        ("PUT", "/v1/ingredients/{id}", {"inciName": "Aqua"}),
        ("DELETE", "/v1/ingredients/{id}", None),
        ("PUT", "/v1/ingredients/{id}/limits/legal/leave_on", limit_body()),
        ("POST", "/v1/ingredients/{id}/limits/legal/leave_on/verification", None),
        ("DELETE", "/v1/ingredients/{id}/limits/legal/leave_on", None),
        (
            "POST",
            "/v1/ingredients/{id}/limits/legal/leave_on/impact",
            {"limitFormCode": "number", "maxSharePct": "1"},
        ),
    ],
)
def test_only_the_editor_role_changes_the_dictionary(api: Api, method: str, path: str, body: Any) -> None:
    ingredient = create(api, "Tocopherol")

    response = api.call(method, path.format(id=ingredient["id"]), body, roles=TECHNOLOGIST, subject="tech-1")

    assert response.status_code == 403


def test_reads_need_the_reader_role(api: Api) -> None:
    ingredient = create(api, "Tocopherol")
    for path in (
        "/v1/ingredients",
        f"/v1/ingredients/{ingredient['id']}",
        f"/v1/ingredients/{ingredient['id']}/limit-changes",
    ):
        assert api.call("GET", path, roles=["Formula.Viewer"], subject="viewer-1").status_code == 403


def test_an_unknown_ingredient_is_404(api: Api) -> None:
    unknown = "00000000-0000-4000-8000-000000000000"
    for method, path in (
        ("GET", f"/v1/ingredients/{unknown}"),
        ("GET", f"/v1/ingredients/{unknown}/limit-changes"),
        ("DELETE", f"/v1/ingredients/{unknown}"),
    ):
        response = api.call(method, path)
        assert (response.status_code, response.json()["code"]) == (404, "ingredient-not-found")


@pytest.mark.parametrize("name", ["   ", "x" * 121])
def test_a_blank_or_too_long_name_is_refused(api: Api, name: str) -> None:
    status, errors = refusal(api.call("POST", "/v1/ingredients", {"inciName": name}))

    assert status == 422
    assert errors[0][0] == "/inciName"
    if name.strip() == "":
        assert errors == [("/inciName", "inci-name-blank")]


# ---------------------------------------------------------------- US2: limits and history


def test_saving_a_limit_records_it_and_its_change(api: Api) -> None:
    ingredient = create(api, "Phenoxyethanol")

    response = save(api, ingredient["id"])

    assert response.status_code == 200, response.text
    [limit] = response.json()["limits"]
    assert limit | {"lastChangeTs": None} == {
        "limitKindCode": "legal",
        "productTypeCode": "leave_on",
        "limitFormCode": "number",
        "maxSharePct": "0.5",
        "conditionDesc": None,
        "sourceDesc": "Annex V/29",
        "verificationDate": today_in_poland(),
        "changedBy": response.json()["changedBy"],
        "lastChangeTs": None,
    }
    [change] = changes(api, ingredient["id"])
    assert change["changeTypeCode"] == "saved"
    assert change["previous"] is None
    assert change["new"] == {"limitFormCode": "number", "maxSharePct": "0.5", "conditionDesc": None}
    assert change["changedBy"]["userName"] == "regulatory-1"


def test_saving_the_same_limit_again_is_recorded_again(api: Api) -> None:
    ingredient = create(api, "Phenoxyethanol")
    save(api, ingredient["id"])
    save(api, ingredient["id"], maxSharePct="0.4")
    save(api, ingredient["id"], maxSharePct="0.4")

    history = changes(api, ingredient["id"])

    assert [c["changeTypeCode"] for c in history] == ["saved", "saved", "saved"]
    assert (
        history[0]["previous"]
        == history[0]["new"]
        == {"limitFormCode": "number", "maxSharePct": "0.4", "conditionDesc": None}
    )
    assert history[1]["previous"]["maxSharePct"] == "0.5"
    assert history[2]["previous"] is None


def test_verifying_a_limit_sets_today_and_records_it(api: Api) -> None:
    ingredient = create(api, "Phenoxyethanol")
    save(api, ingredient["id"], verificationDate="2025-06-01")

    response = api.call("POST", f"/v1/ingredients/{ingredient['id']}/limits/legal/leave_on/verification")

    assert response.status_code == 200, response.text
    assert response.json()["limits"][0]["verificationDate"] == today_in_poland()
    latest = changes(api, ingredient["id"])[0]
    assert latest["changeTypeCode"] == "verified"
    assert latest["previous"] == latest["new"]
    assert latest["verificationDate"] == today_in_poland()
    assert latest["sourceDesc"] == "Annex V/29"


def test_removing_a_limit_leaves_it_missing_and_records_it(api: Api) -> None:
    ingredient = create(api, "Phenoxyethanol")
    save(api, ingredient["id"], verificationDate="2025-06-01")

    response = api.call("DELETE", f"/v1/ingredients/{ingredient['id']}/limits/legal/leave_on")

    assert response.status_code == 200, response.text
    assert response.json()["limits"] == []
    latest = changes(api, ingredient["id"])[0]
    assert (latest["changeTypeCode"], latest["new"], latest["verificationDate"]) == (
        "removed",
        None,
        "2025-06-01",
    )
    assert latest["previous"]["maxSharePct"] == "0.5"
    assert api.call("GET", "/v1/ingredients").json()[0]["leaveOn"]["appliedLimitStateCode"] == "missing"


@pytest.mark.parametrize(("method", "suffix"), [("DELETE", ""), ("POST", "/verification")])
def test_a_limit_the_ingredient_lacks_is_404_and_records_nothing(api: Api, method: str, suffix: str) -> None:
    ingredient = create(api, "Phenoxyethanol")

    response = api.call(method, f"/v1/ingredients/{ingredient['id']}/limits/internal/rinse_off{suffix}")

    assert (response.status_code, response.json()["code"]) == (404, "limit-not-found")
    assert changes(api, ingredient["id"]) == []


def test_every_change_sets_who_changed_the_ingredient_and_when(api: Api) -> None:
    ingredient = create(api, "Phenoxyethanol")

    saved = save(api, ingredient["id"]).json()
    verified = api.call(
        "POST",
        f"/v1/ingredients/{ingredient['id']}/limits/legal/leave_on/verification",
        subject="regulatory-2",
    ).json()

    assert instant(saved) > instant(ingredient)
    assert verified["changedBy"]["userName"] == "regulatory-2"
    assert instant(verified) > instant(saved)


@pytest.mark.parametrize(
    ("overrides", "pointer", "code"),
    [
        ({"maxSharePct": "12.3456"}, "/maxSharePct", "share-format"),
        ({"maxSharePct": "2,5"}, "/maxSharePct", "share-format"),
        ({"maxSharePct": 12.5}, "/maxSharePct", "share-format"),
        ({"maxSharePct": "0"}, "/maxSharePct", "share-not-positive"),
        ({"maxSharePct": "100.001"}, "/maxSharePct", "share-above-hundred"),
        ({"maxSharePct": None}, "/maxSharePct", "limit-value-missing"),
        (
            {"limitFormCode": "text", "conditionDesc": "As IFRA allows"},
            "/maxSharePct",
            "limit-value-not-allowed",
        ),
        (
            {"limitFormCode": "text", "maxSharePct": None, "conditionDesc": "  "},
            "/conditionDesc",
            "limit-condition-missing",
        ),
        ({"conditionDesc": "As IFRA allows"}, "/conditionDesc", "limit-condition-not-allowed"),
        ({"verificationDate": "TOMORROW"}, "/verificationDate", "verification-date-in-future"),
        ({"sourceDesc": "   "}, "/sourceDesc", "limit-source-blank"),
    ],
)
def test_a_broken_limit_is_refused_with_the_vector_code_at_its_field(
    api: Api, overrides: dict[str, Any], pointer: str, code: str
) -> None:
    ingredient = create(api, "Phenoxyethanol")
    if overrides.get("verificationDate") == "TOMORROW":
        overrides = {"verificationDate": tomorrow_in_poland()}

    response = save(api, ingredient["id"], **overrides)

    assert refusal(response) == (422, [(pointer, code)])
    assert changes(api, ingredient["id"]) == []


def test_an_unknown_kind_or_product_type_is_422(api: Api) -> None:
    ingredient = create(api, "Phenoxyethanol")

    status, errors = refusal(save(api, ingredient["id"], "national/leave_on"))

    assert status == 422
    assert errors[0][0] == "/limitKindCode"


@pytest.mark.parametrize(
    "value", [1796083200, "2026-12-01T00:00:00Z"], ids=["Unix time of a past midnight", "date-time"]
)
def test_a_verification_date_is_only_a_date_string(api: Api, value: Any) -> None:
    ingredient = create(api, "Glycerin")["id"]

    status, errors = refusal(save(api, ingredient, verificationDate=value))

    assert status == 422
    assert [pointer for pointer, _ in errors] == ["/verificationDate"]
    assert changes(api, ingredient) == []
