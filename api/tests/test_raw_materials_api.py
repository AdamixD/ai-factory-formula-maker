"""The raw material catalogue and its status (US-11 spec US2, US3; FR-003 to FR-011).

A refusal of an invariant carries the vector's error code at the field's pointer (422
`errors[].code`); a refusal of a stored state carries the problem's `code` (404, 409). The tables
are emptied before each test, so the catalogue starts empty and the next code is S-017.
"""

from __future__ import annotations

import datetime
import uuid
from typing import Any

import pytest
from sqlalchemy import text

from tests.api_support import REGULATORY, SENIOR_TECHNOLOGIST, TECHNOLOGIST, Api

pytestmark = pytest.mark.db

EDITOR = {"roles": SENIOR_TECHNOLOGIST, "subject": "senior-1"}
PATH = "/v1/raw-materials"


def body(ingredient_id: str, **overrides: Any) -> dict[str, Any]:
    found = {
        "tradeName": "Gliceryna 99,5%",
        "functionDesc": "humektant",
        "supplierName": "ChemPol",
        "ingredientId": ingredient_id,
    }
    found.update(overrides)
    return found


def create(api: Api, ingredient_id: str, **overrides: Any) -> dict[str, Any]:
    response = api.call("POST", PATH, body(ingredient_id, **overrides), **EDITOR)
    assert response.status_code == 201, response.text
    return dict(response.json())


def key_of(api: Api, raw_material: dict[str, Any]) -> int:
    return int(
        api.scalar(
            "SELECT raw_material_key FROM raw_material WHERE raw_material_uid = :u", u=raw_material["id"]
        )
    )


@pytest.fixture
def glycerin(api: Api) -> str:
    api.ingredient("Glycerin")
    return api.ingredient_uid("Glycerin")


@pytest.fixture
def niacinamide(api: Api) -> str:
    api.ingredient("Niacinamide")
    return api.ingredient_uid("Niacinamide")


# ---------------------------------------------------------------------- US2: the catalogue


def test_a_raw_material_is_added_trimmed_with_the_next_code(api: Api, glycerin: str) -> None:
    created = create(api, glycerin, tradeName=" Gliceryna roślinna ", supplierName="\tChemPol ")
    assert created["rawMaterialCode"] == "S-017"
    assert created["tradeName"] == "Gliceryna roślinna"
    assert created["supplierName"] == "ChemPol"
    assert created["rawMaterialStatusCode"] == "active"
    assert created["composition"] == [
        {"ingredientId": glycerin, "inciName": "Glycerin", "compositionSharePct": "100"}
    ]
    assert created["changedBy"]["userName"] == "senior-1"
    assert created["usedIn"] == []
    assert datetime.datetime.fromisoformat(created["lastChangeTs"])
    assert api.call("GET", f"{PATH}/{created['id']}", **EDITOR).json() == created


def test_a_deleted_code_is_never_given_again(api: Api, glycerin: str) -> None:
    first = create(api, glycerin)
    assert api.call("DELETE", f"{PATH}/{first['id']}", **EDITOR).status_code == 204
    second = create(api, glycerin)
    assert (first["rawMaterialCode"], second["rawMaterialCode"]) == ("S-017", "S-018")


@pytest.mark.parametrize("field", ["tradeName", "functionDesc", "supplierName"])
@pytest.mark.parametrize("blank", [" ", "   ", "\t\n"])
def test_a_blank_text_is_refused_at_its_field(api: Api, glycerin: str, field: str, blank: str) -> None:
    response = api.call("POST", PATH, body(glycerin, **{field: blank}), **EDITOR)
    assert response.status_code == 422, response.text
    errors = response.json()["errors"]
    assert [(e["pointer"], e["code"]) for e in errors] == [(f"/{field}", "raw-material-text-blank")]
    assert api.scalar("SELECT count(*) FROM raw_material") == 0


def test_an_unknown_ingredient_is_refused_on_create_and_update(api: Api, glycerin: str) -> None:
    unknown = str(uuid.uuid4())
    refused = api.call("POST", PATH, body(unknown), **EDITOR)
    assert refused.status_code == 409, refused.text
    assert refused.json()["code"] == "ingredient-unknown"
    assert api.scalar("SELECT count(*) FROM raw_material") == 0
    created = create(api, glycerin)
    refused = api.call("PUT", f"{PATH}/{created['id']}", body(unknown, tradeName="Other"), **EDITOR)
    assert refused.status_code == 409, refused.text
    assert refused.json()["code"] == "ingredient-unknown"
    assert api.call("GET", f"{PATH}/{created['id']}", **EDITOR).json() == created


def test_a_refused_create_burns_no_code(api: Api, glycerin: str) -> None:
    assert api.call("POST", PATH, body(str(uuid.uuid4())), **EDITOR).status_code == 409
    assert api.call("POST", PATH, body(glycerin, tradeName=" "), **EDITOR).status_code == 422
    assert create(api, glycerin)["rawMaterialCode"] == "S-017"


def test_an_unused_raw_material_changes_its_texts_and_ingredient(
    api: Api, glycerin: str, niacinamide: str
) -> None:
    created = create(api, glycerin)
    changed = api.call(
        "PUT",
        f"{PATH}/{created['id']}",
        body(
            niacinamide,
            tradeName="Niacinamide PC",
            functionDesc=" składnik aktywny",
            supplierName="Nordchem GmbH",
        ),
        roles=SENIOR_TECHNOLOGIST,
        subject="senior-2",
    )
    assert changed.status_code == 200, changed.text
    found = changed.json()
    assert (found["tradeName"], found["functionDesc"], found["supplierName"]) == (
        "Niacinamide PC",
        "składnik aktywny",
        "Nordchem GmbH",
    )
    assert found["composition"][0]["inciName"] == "Niacinamide"
    assert found["changedBy"]["userName"] == "senior-2"
    assert found["rawMaterialCode"] == created["rawMaterialCode"]
    assert api.scalar("SELECT count(*) FROM composition") == 1


def test_a_used_raw_material_keeps_its_ingredient_but_changes_its_texts(
    api: Api, glycerin: str, niacinamide: str
) -> None:
    created = create(api, glycerin)
    api.formula("KN-07", [(1, "A", "approved", [key_of(api, created)])])
    locked = api.call("PUT", f"{PATH}/{created['id']}", body(niacinamide), **EDITOR)
    assert locked.status_code == 409, locked.text
    assert locked.json()["code"] == "raw-material-composition-locked"
    assert (
        api.call("GET", f"{PATH}/{created['id']}", **EDITOR).json()["composition"][0]["inciName"]
        == "Glycerin"
    )
    renamed = api.call("PUT", f"{PATH}/{created['id']}", body(glycerin, tradeName="Gliceryna"), **EDITOR)
    assert renamed.status_code == 200, renamed.text
    assert renamed.json()["tradeName"] == "Gliceryna"


@pytest.mark.parametrize(
    "status", ["draft", "submitted", "approved", "superseded", "not_selected", "discarded"]
)
def test_a_raw_material_used_in_a_version_of_any_state_is_not_deleted(
    api: Api, glycerin: str, status: str
) -> None:
    created = create(api, glycerin)
    api.formula("KN-07", [(1, "A", status, [key_of(api, created)])])
    refused = api.call("DELETE", f"{PATH}/{created['id']}", **EDITOR)
    assert refused.status_code == 409, refused.text
    assert refused.json()["code"] == "raw-material-in-use"
    assert api.scalar("SELECT count(*) FROM raw_material") == 1


def test_an_unused_raw_material_is_deleted_and_its_ingredient_stays(api: Api, glycerin: str) -> None:
    created = create(api, glycerin)
    assert api.call("DELETE", f"{PATH}/{created['id']}", **EDITOR).status_code == 204
    assert api.call("GET", f"{PATH}/{created['id']}", **EDITOR).status_code == 404
    assert api.scalar("SELECT count(*) FROM composition") == 0
    assert api.scalar("SELECT count(*) FROM ingredient") == 1


def test_the_details_list_the_formulas_and_versions_that_use_it(api: Api, glycerin: str) -> None:
    used = create(api, glycerin)
    other = create(api, glycerin, tradeName="Other")
    key = key_of(api, used)
    api.formula(
        "KN-07",
        [
            (1, "A", "superseded", [key]),
            (2, "A", "approved", [key]),
            (3, "A", "draft", [key]),
            (3, "B", "discarded", [key_of(api, other)]),
            (3, "C", "submitted", [key]),
        ],
    )
    api.formula("AB-1", [(1, "A", "draft", [key])])
    found = api.call("GET", f"{PATH}/{used['id']}", roles=TECHNOLOGIST, subject="tech-1").json()
    assert [(u["formulaNum"], u["formulaName"], u["versionNames"]) for u in found["usedIn"]] == [
        ("AB-1", "Formula AB-1", ["v1 A"]),
        ("KN-07", "Formula KN-07", ["v3 A", "v3 C", "v2", "v1"]),
    ]
    listed = {
        row["rawMaterialCode"]: row
        for row in api.call("GET", PATH, roles=TECHNOLOGIST, subject="tech-1").json()
    }
    assert listed[used["rawMaterialCode"]]["inUse"] is True
    assert listed[other["rawMaterialCode"]]["inUse"] is True


def test_the_list_holds_every_raw_material_by_code_number(api: Api, glycerin: str) -> None:
    api.ingredient("Aqua")
    for code in ("S-1000", "S-010", "S-002", "S-999"):
        api.raw_material(code, "Aqua")
    with api.engine.begin() as connection:
        connection.execute(
            text(
                "UPDATE raw_material SET raw_material_status_code = 'inactive' WHERE raw_material_code = 'S-010'"
            )
        )
    listed = api.call("GET", PATH, roles=REGULATORY).json()
    assert [row["rawMaterialCode"] for row in listed] == ["S-002", "S-010", "S-999", "S-1000"]
    s010 = listed[1]
    assert s010["rawMaterialStatusCode"] == "inactive"
    assert (s010["inciName"], s010["functionDesc"], s010["supplierName"], s010["inUse"]) == (
        "Aqua",
        "Test",
        "Test supplier",
        False,
    )


def test_an_unknown_raw_material_answers_404(api: Api, glycerin: str) -> None:
    unknown = f"{PATH}/{uuid.uuid4()}"
    for method, path, sent in (
        ("GET", unknown, None),
        ("PUT", unknown, body(glycerin)),
        ("DELETE", unknown, None),
        ("PUT", f"{unknown}/status", {"rawMaterialStatusCode": "inactive"}),
    ):
        response = api.call(method, path, sent, **EDITOR)
        assert response.status_code == 404, (method, path, response.text)
        assert response.json()["code"] == "raw-material-not-found"


def test_roles_guard_every_operation(api: Api, glycerin: str) -> None:
    created = create(api, glycerin)
    item = f"{PATH}/{created['id']}"
    for method, path, sent in (
        ("POST", PATH, body(glycerin)),
        ("PUT", item, body(glycerin)),
        ("DELETE", item, None),
        ("PUT", f"{item}/status", {"rawMaterialStatusCode": "inactive"}),
    ):
        assert api.call(method, path, sent, roles=TECHNOLOGIST, subject="tech-1").status_code == 403, (
            method,
            path,
        )
    without_reader = ["Formula.Viewer", "Ingredient.Reader"]
    assert api.call("GET", PATH, roles=without_reader, subject="viewer-1").status_code == 403
    assert api.call("GET", item, roles=without_reader, subject="viewer-1").status_code == 403
    assert api.call("GET", item, roles=TECHNOLOGIST, subject="tech-1").status_code == 200


# ---------------------------------------------------------------------- US3: inactive raw materials


def status(api: Api, raw_material: dict[str, Any], code: str, subject: str = "senior-1") -> dict[str, Any]:
    response = api.call(
        "PUT",
        f"{PATH}/{raw_material['id']}/status",
        {"rawMaterialStatusCode": code},
        roles=SENIOR_TECHNOLOGIST,
        subject=subject,
    )
    assert response.status_code == 200, response.text
    return dict(response.json())


def test_a_used_raw_material_is_made_inactive_and_active_again(api: Api, glycerin: str) -> None:
    created = create(api, glycerin)
    api.formula("KN-07", [(1, "A", "approved", [key_of(api, created)])])
    inactive = status(api, created, "inactive", subject="senior-2")
    assert inactive["rawMaterialStatusCode"] == "inactive"
    assert inactive["changedBy"]["userName"] == "senior-2"
    listed = api.call("GET", PATH, **EDITOR).json()
    assert [row["rawMaterialStatusCode"] for row in listed] == ["inactive"]
    assert status(api, inactive, "active")["rawMaterialStatusCode"] == "active"


def test_the_status_it_already_has_records_nothing(api: Api, glycerin: str) -> None:
    created = create(api, glycerin)
    inactive = status(api, created, "inactive")
    again = status(api, inactive, "inactive", subject="senior-2")
    assert again == inactive
    assert again["changedBy"]["userName"] == "senior-1"


def test_an_inactive_unused_raw_material_is_changed_and_deleted(api: Api, glycerin: str) -> None:
    created = status(api, create(api, glycerin), "inactive")
    changed = api.call(
        "PUT", f"{PATH}/{created['id']}", body(glycerin, tradeName="Stara gliceryna"), **EDITOR
    )
    assert changed.status_code == 200, changed.text
    assert changed.json()["rawMaterialStatusCode"] == "inactive"
    assert api.call("DELETE", f"{PATH}/{created['id']}", **EDITOR).status_code == 204
