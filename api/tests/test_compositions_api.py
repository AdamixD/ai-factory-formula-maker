"""The draft composition: phases, lines, the live total, q.s. and the limit check (US-12 spec US1,
US2, US5; FR-001 to FR-011, FR-016, FR-017).

A refusal of an invariant carries the vector's error code at the field's pointer (422); a refusal of
a stored state carries the problem's `code` (403, 404, 409).
"""

from __future__ import annotations

import uuid
from typing import Any

import pytest

from tests.api_support import SENIOR_TECHNOLOGIST, Api
from tests.formula_support import (
    OTHER,
    READER,
    TECH,
    add,
    catalogue,
    check_of,
    code_of,
    composition,
    create,
    execute,
    line,
    line_id,
    lines_of,
    phase_id,
)

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


@pytest.fixture
def draft(api: Api, rm: dict[str, str]) -> str:
    """The id of v1 A of a new leave-on formula KN-08 authored by TECH."""
    return str(create(api)["versions"][0]["id"])


def added(api: Api, version: str, body: dict[str, Any]) -> dict[str, Any]:
    response = add(api, version, body)
    assert response.status_code == 201, response.text
    return dict(response.json())


# ---------------------------------------------------------------------- US1: compose a draft


def test_a_new_draft_has_phases_a_b_c_and_misses_100(api: Api, draft: str) -> None:
    found = composition(api, draft)
    assert [(p["phaseLetterCode"], p["phaseDesc"], p["lines"]) for p in found["phases"]] == [
        ("a", "wodna", []),
        ("b", "olejowa", []),
        ("c", "chłodzenia (cool-down)", []),
    ]
    assert found["total"] == {
        "totalSharePct": "0",
        "status": "missing",
        "differenceSharePct": "100",
        "qsSharePct": None,
    }
    assert (found["checks"], found["appliedLimits"]) == ([], None)
    assert found["formulaVersionId"] == draft


def test_lines_go_to_the_end_of_their_phase_and_the_total_follows(
    api: Api, draft: str, rm: dict[str, str]
) -> None:
    added(api, draft, line("a", rm["S-002"], "5"))
    added(api, draft, line("b", rm["S-007"], "3"))
    found = added(api, draft, line("a", rm["S-004"], "0.5"))
    assert lines_of(found) == [
        ("a", "S-002", "5", False),
        ("a", "S-004", "0.5", False),
        ("b", "S-007", "3", False),
    ]
    assert found["total"]["totalSharePct"] == "8.5"
    assert found["total"]["differenceSharePct"] == "91.5"
    assert found["phases"][0]["lines"][0]["rawMaterial"] == {
        "id": rm["S-002"],
        "rawMaterialCode": "S-002",
        "tradeName": "Trade S-002",
        "inciName": "Glycerin",
        "functionDesc": "Test",
        "rawMaterialStatusCode": "active",
    }


def test_water_qs_closes_the_total_and_overflows_above_100(api: Api, draft: str, rm: dict[str, str]) -> None:
    added(api, draft, line("a", rm["S-002"], "5"))
    added(api, draft, line("b", rm["S-007"], "3"))
    found = added(api, draft, line("a", rm["S-001"], None, qs=True))
    assert found["total"] == {
        "totalSharePct": "100",
        "status": "within",
        "differenceSharePct": "0",
        "qsSharePct": "92",
    }
    assert ("a", "S-001", "92", True) in lines_of(found)
    found = api.call(
        "PUT", f"/v1/formula-lines/{line_id(found, 'S-002')}", line("a", rm["S-002"], "98"), **TECH
    ).json()
    assert found["total"] == {
        "totalSharePct": "101",
        "status": "overflow",
        "differenceSharePct": "1",
        "qsSharePct": None,
    }
    assert ("a", "S-001", None, True) in lines_of(found)


def test_only_one_water_line_is_qs(api: Api, draft: str, rm: dict[str, str]) -> None:
    added(api, draft, line("a", rm["S-001"], None, qs=True))
    assert code_of(add(api, draft, line("b", rm["S-002"], None, qs=True))) == "qs-line-not-water"
    response = add(api, draft, line("c", rm["S-001"], None, qs=True))
    assert (response.status_code, code_of(response)) == (409, "qs-line-second")
    found = added(api, draft, line("c", rm["S-001"], "2"))
    assert lines_of(found) == [("a", "S-001", "98", True), ("c", "S-001", "2", False)]


def test_a_raw_material_once_per_phase(api: Api, draft: str, rm: dict[str, str]) -> None:
    found = added(api, draft, line("a", rm["S-002"], "5"))
    response = add(api, draft, line("a", rm["S-002"], "1"))
    assert (response.status_code, code_of(response)) == (409, "raw-material-twice-in-phase")
    added(api, draft, line("c", rm["S-002"], "1"))
    added(api, draft, line("a", rm["S-003"], "1"))
    moved = api.call(
        "PUT", f"/v1/formula-lines/{line_id(found, 'S-002')}", line("c", rm["S-002"], "5"), **TECH
    )
    assert (moved.status_code, code_of(moved)) == (409, "raw-material-twice-in-phase")


def test_the_share_is_given_unless_the_line_is_qs(api: Api, draft: str, rm: dict[str, str]) -> None:
    missing = add(api, draft, line("a", rm["S-002"], None))
    assert missing.status_code == 422
    assert missing.json()["errors"][0]["pointer"] == "/lineSharePct"
    assert code_of(missing) == "line-share-missing"
    assert code_of(add(api, draft, line("a", rm["S-001"], "60", qs=True))) == "qs-line-share-given"
    assert code_of(add(api, draft, line("a", rm["S-002"], "0"))) == "share-not-positive"


def test_lines_move_within_their_phase_and_to_the_end_of_another(
    api: Api, draft: str, rm: dict[str, str]
) -> None:
    for code in ("S-002", "S-004", "S-005"):
        found = added(api, draft, line("a", rm[code], "1"))
    last = line_id(found, "S-005")
    found = api.call("POST", f"/v1/formula-lines/{last}/move", {"direction": "up"}, **TECH).json()
    assert [c for _, c, _, _ in lines_of(found)] == ["S-002", "S-005", "S-004"]
    first = line_id(found, "S-002")
    same = api.call("POST", f"/v1/formula-lines/{first}/move", {"direction": "up"}, **TECH)
    assert same.status_code == 200
    assert [c for _, c, _, _ in lines_of(same.json())] == ["S-002", "S-005", "S-004"]
    added(api, draft, line("b", rm["S-007"], "1"))
    found = api.call("PUT", f"/v1/formula-lines/{first}", line("b", rm["S-002"], "1"), **TECH).json()
    assert [(p, c) for p, c, _, _ in lines_of(found)] == [
        ("a", "S-005"),
        ("a", "S-004"),
        ("b", "S-007"),
        ("b", "S-002"),
    ]
    removed = api.call("DELETE", f"/v1/formula-lines/{line_id(found, 'S-005')}", **TECH).json()
    assert [c for _, c, _, _ in lines_of(removed)] == ["S-004", "S-007", "S-002"]


def test_phases_a_to_e(api: Api, draft: str, rm: dict[str, str]) -> None:
    found = composition(api, draft)
    changed = api.call(
        "PATCH", f"/v1/phases/{phase_id(found, 'c')}", {"phaseDesc": "  zimna - konserwant "}, **TECH
    )
    assert changed.json()["phases"][2]["phaseDesc"] == "zimna - konserwant"
    path = f"/v1/formula-versions/{draft}/phases"
    assert api.call("POST", path, {"phaseDesc": ""}, **TECH).status_code == 201
    found = api.call("POST", path, {"phaseDesc": "E"}, **TECH).json()
    assert [p["phaseLetterCode"] for p in found["phases"]] == ["a", "b", "c", "d", "e"]
    sixth = api.call("POST", path, {"phaseDesc": ""}, **TECH)
    assert (sixth.status_code, code_of(sixth)) == (409, "phase-limit-reached")
    found = api.call("DELETE", f"/v1/phases/{phase_id(found, 'b')}", **TECH).json()
    assert [p["phaseLetterCode"] for p in found["phases"]] == ["a", "c", "d", "e"]
    found = api.call("POST", path, {"phaseDesc": "znowu B"}, **TECH).json()
    assert [p["phaseLetterCode"] for p in found["phases"]] == ["a", "b", "c", "d", "e"]
    found = added(api, draft, line("a", rm["S-002"], "1"))
    full = api.call("DELETE", f"/v1/phases/{phase_id(found, 'a')}", **TECH)
    assert (full.status_code, code_of(full)) == (409, "phase-not-empty")
    for letter in ("b", "c", "d", "e"):
        assert api.call("DELETE", f"/v1/phases/{phase_id(found, letter)}", **TECH).status_code == 200
    api.call("DELETE", f"/v1/formula-lines/{line_id(found, 'S-002')}", **TECH)
    last = api.call("DELETE", f"/v1/phases/{phase_id(found, 'a')}", **TECH)
    assert (last.status_code, code_of(last)) == (409, "phase-last")


def test_a_line_names_a_phase_the_version_has(api: Api, draft: str, rm: dict[str, str]) -> None:
    response = add(api, draft, line("d", rm["S-002"], "1"))
    assert (response.status_code, code_of(response)) == (409, "phase-unknown")


def test_an_inactive_raw_material_is_not_chosen_but_kept(api: Api, draft: str, rm: dict[str, str]) -> None:
    found = added(api, draft, line("a", rm["S-004"], "0.5"))
    status = {"rawMaterialStatusCode": "inactive"}
    senior = {"roles": SENIOR_TECHNOLOGIST, "subject": "senior-1"}
    assert api.call("PUT", f"/v1/raw-materials/{rm['S-004']}/status", status, **senior).status_code == 200
    assert api.call("PUT", f"/v1/raw-materials/{rm['S-002']}/status", status, **senior).status_code == 200
    response = add(api, draft, line("b", rm["S-002"], "1"))
    assert (response.status_code, code_of(response)) == (409, "raw-material-inactive")
    kept = line_id(found, "S-004")
    found = api.call("PUT", f"/v1/formula-lines/{kept}", line("c", rm["S-004"], "0.6"), **TECH).json()
    assert lines_of(found) == [("c", "S-004", "0.6", False)]
    assert found["phases"][2]["lines"][0]["rawMaterial"]["rawMaterialStatusCode"] == "inactive"
    swap = api.call("PUT", f"/v1/formula-lines/{kept}", line("c", rm["S-002"], "0.6"), **TECH)
    assert (swap.status_code, code_of(swap)) == (409, "raw-material-inactive")
    assert api.call("DELETE", f"/v1/formula-lines/{kept}", **TECH).status_code == 200


def test_an_unknown_raw_material_or_resource(api: Api, draft: str) -> None:
    response = add(api, draft, line("a", str(uuid.uuid4()), "1"))
    assert (response.status_code, code_of(response)) == (409, "raw-material-unknown")
    unknown = str(uuid.uuid4())
    assert (
        code_of(api.call("GET", f"/v1/formula-versions/{unknown}/composition", **TECH))
        == "formula-version-not-found"
    )
    assert code_of(api.call("PATCH", f"/v1/phases/{unknown}", {"phaseDesc": ""}, **TECH)) == "phase-not-found"
    assert code_of(api.call("DELETE", f"/v1/formula-lines/{unknown}", **TECH)) == "formula-line-not-found"


def test_a_change_records_when_the_version_last_changed(api: Api, draft: str, rm: dict[str, str]) -> None:
    before = api.scalar("SELECT last_change_ts FROM formula_version WHERE formula_version_uid = :u", u=draft)
    added(api, draft, line("a", rm["S-002"], "1"))
    after = api.scalar("SELECT last_change_ts FROM formula_version WHERE formula_version_uid = :u", u=draft)
    assert after > before


# ---------------------------------------------------------------------- US2: the limit check and the product type


def test_the_check_names_the_limit_exceeded(api: Api, draft: str, rm: dict[str, str]) -> None:
    found = added(api, draft, line("c", rm["S-004"], "0.9"))
    phenoxyethanol = check_of(found, "Phenoxyethanol")
    assert phenoxyethanol["ingredientTotalSharePct"] == "0.9"
    assert phenoxyethanol["limit"] == {
        "appliedLimitStateCode": "number",
        "maxSharePct": "0.8",
        "limitKindCode": "internal",
        "conditions": [],
    }
    assert phenoxyethanol["exceeded"] == {
        "limitKindCode": "internal",
        "maxSharePct": "0.8",
        "excessSharePct": "0.1",
    }
    assert phenoxyethanol["limitWarningCode"] is None
    found = api.call(
        "PUT", f"/v1/formula-lines/{line_id(found, 'S-004')}", line("c", rm["S-004"], "1.2"), **TECH
    ).json()
    assert check_of(found, "Phenoxyethanol")["exceeded"] == {
        "limitKindCode": "legal",
        "maxSharePct": "1",
        "excessSharePct": "0.2",
    }


def test_warnings_order_and_sums(api: Api, draft: str, rm: dict[str, str]) -> None:
    for body in (
        line("a", rm["S-001"], None, qs=True),
        line("a", rm["S-002"], "3"),
        line("c", rm["S-003"], "2"),
        line("c", rm["S-005"], "0.3"),
        line("c", rm["S-006"], "0.2"),
        line("c", rm["S-004"], "1.1"),
    ):
        found = added(api, draft, body)
    assert [c["inciName"] for c in found["checks"]] == [
        "Phenoxyethanol",
        "Ethylhexylglycerin",
        "Parfum",
        "Aqua",
        "Glycerin",
    ]
    assert check_of(found, "Glycerin")["ingredientTotalSharePct"] == "5"
    assert check_of(found, "Aqua")["ingredientTotalSharePct"] == "93.4"
    assert check_of(found, "Aqua")["limitWarningCode"] is None
    assert check_of(found, "Ethylhexylglycerin")["limitWarningCode"] == "missing"
    assert check_of(found, "Ethylhexylglycerin")["limit"]["appliedLimitStateCode"] == "missing"
    parfum = check_of(found, "Parfum")
    assert parfum["limitWarningCode"] == "text"
    assert parfum["limit"]["conditions"] == [{"limitKindCode": "legal", "conditionDesc": "wg IFRA"}]


def test_the_product_type_of_a_draft(api: Api, draft: str, rm: dict[str, str]) -> None:
    added(api, draft, line("c", rm["S-004"], "0.9"))
    path = f"/v1/formula-versions/{draft}"
    changed = api.call("PATCH", path, {"productTypeCode": "rinse_off"}, **TECH)
    assert changed.status_code == 200, changed.text
    assert changed.json()["productTypeCode"] == "rinse_off"
    phenoxyethanol = check_of(composition(api, draft), "Phenoxyethanol")
    assert (phenoxyethanol["exceeded"], phenoxyethanol["limit"]["maxSharePct"]) == (None, "1")
    before = api.scalar("SELECT last_change_ts FROM formula_version WHERE formula_version_uid = :u", u=draft)
    same = api.call("PATCH", path, {"productTypeCode": "rinse_off"}, **TECH)
    assert same.status_code == 200
    assert (
        api.scalar("SELECT last_change_ts FROM formula_version WHERE formula_version_uid = :u", u=draft)
        == before
    )


def test_an_approved_version_shows_its_applied_limits(api: Api, rm: dict[str, str]) -> None:
    glycerin = api.scalar("SELECT raw_material_key FROM raw_material WHERE raw_material_code = 'S-002'")
    key = api.approved_version("KN-07", "leave_on", [(glycerin, "5")], applied={"Glycerin": ("number", "20")})
    uid = str(
        api.scalar("SELECT formula_version_uid FROM formula_version WHERE formula_version_key = :k", k=key)
    )
    found = composition(api, uid, who=READER)
    assert found["appliedLimits"] == [
        {
            "ingredientId": api.ingredient_uid("Glycerin"),
            "inciName": "Glycerin",
            "limit": {
                "appliedLimitStateCode": "number",
                "maxSharePct": "20",
                "limitKindCode": None,
                "conditions": [],
            },
        }
    ]
    execute(
        api,
        "UPDATE formula_version SET version_status_code = 'discarded' WHERE formula_version_key = :k",
        k=key,
    )
    gone = api.call("GET", f"/v1/formula-versions/{uid}/composition", **READER)
    assert (gone.status_code, code_of(gone)) == (404, "formula-version-not-found")


# ---------------------------------------------------------------------- US5: only the author changes a draft


def test_only_the_author_changes_a_draft(api: Api, draft: str, rm: dict[str, str]) -> None:
    found = added(api, draft, line("a", rm["S-002"], "1"))
    attempts = [
        ("PATCH", f"/v1/formula-versions/{draft}", {"productTypeCode": "rinse_off"}),
        ("POST", f"/v1/formula-versions/{draft}/phases", {"phaseDesc": ""}),
        ("PATCH", f"/v1/phases/{phase_id(found, 'a')}", {"phaseDesc": "x"}),
        ("DELETE", f"/v1/phases/{phase_id(found, 'b')}", None),
        ("POST", f"/v1/formula-versions/{draft}/formula-lines", line("b", rm["S-007"], "1")),
        ("PUT", f"/v1/formula-lines/{line_id(found, 'S-002')}", line("a", rm["S-002"], "2")),
        ("POST", f"/v1/formula-lines/{line_id(found, 'S-002')}/move", {"direction": "down"}),
        ("DELETE", f"/v1/formula-lines/{line_id(found, 'S-002')}", None),
    ]
    for method, path, body in attempts:
        response = api.call(method, path, body, **OTHER)
        assert (response.status_code, code_of(response)) == (403, "forbidden"), (method, path)
        assert api.call(method, path, body, **READER).status_code == 403
    assert composition(api, draft) == found


@pytest.mark.parametrize("status", ["submitted", "approved", "superseded", "not_selected", "discarded"])
def test_a_version_that_is_not_a_draft_is_not_changed(
    api: Api, draft: str, rm: dict[str, str], status: str
) -> None:
    found = added(api, draft, line("a", rm["S-002"], "1"))
    execute(
        api,
        "UPDATE formula_version SET version_status_code = :s WHERE formula_version_uid = :u",
        s=status,
        u=draft,
    )
    item = line_id(found, "S-002")
    for method, path, body in [
        ("PATCH", f"/v1/formula-versions/{draft}", {"productTypeCode": "rinse_off"}),
        ("POST", f"/v1/formula-versions/{draft}/phases", {"phaseDesc": ""}),
        ("PATCH", f"/v1/phases/{phase_id(found, 'a')}", {"phaseDesc": "x"}),
        ("DELETE", f"/v1/phases/{phase_id(found, 'b')}", None),
        ("POST", f"/v1/formula-versions/{draft}/formula-lines", line("b", rm["S-007"], "1")),
        ("PUT", f"/v1/formula-lines/{item}", line("a", rm["S-002"], "2")),
        ("POST", f"/v1/formula-lines/{item}/move", {"direction": "down"}),
        ("DELETE", f"/v1/formula-lines/{item}", None),
    ]:
        response = api.call(method, path, body, **TECH)
        assert (response.status_code, code_of(response)) == (409, "version-not-draft"), (method, path)
