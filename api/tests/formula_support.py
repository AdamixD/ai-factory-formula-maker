"""A small catalogue with limits and helpers for the formula and composition tests (US-12).

The catalogue goes through the API of US-10 and US-11 where it can (limits), and straight into the
database where an operation of a later story would write (approved versions, deviations).
"""

from __future__ import annotations

from typing import Any

from tests.api_support import REGULATORY, TECHNOLOGIST, Api, today_in_poland

TECH = {"roles": TECHNOLOGIST, "subject": "tech-1"}
OTHER = {"roles": TECHNOLOGIST, "subject": "tech-2"}
READER = {"roles": REGULATORY, "subject": "regulatory-1"}
MARKETING = {"roles": ["Formula.Viewer"], "subject": "marketing-1"}
EDITOR = {"roles": [*REGULATORY], "subject": "regulatory-1"}

RAW_MATERIALS = {
    "S-001": "Aqua",
    "S-002": "Glycerin",
    "S-003": "Glycerin",
    "S-004": "Phenoxyethanol",
    "S-005": "Ethylhexylglycerin",
    "S-006": "Parfum",
    "S-007": "Cetearyl Alcohol",
}


def limit(api: Api, inci: str, kind: str, product_type: str, form: dict[str, Any]) -> None:
    ingredient = api.ingredient_uid(inci)
    body = {**form, "sourceDesc": "test", "verificationDate": today_in_poland()}
    response = api.call("PUT", f"/v1/ingredients/{ingredient}/limits/{kind}/{product_type}", body, **EDITOR)
    assert response.status_code == 200, response.text


def catalogue(api: Api) -> dict[str, str]:
    """The raw materials by code with their public identifiers."""
    for inci in sorted(set(RAW_MATERIALS.values())):
        api.ingredient(inci)
    for code, inci in RAW_MATERIALS.items():
        api.raw_material(code, inci)
    for product_type in ("leave_on", "rinse_off"):
        limit(api, "Aqua", "legal", product_type, {"limitFormCode": "not_restricted"})
        limit(api, "Phenoxyethanol", "legal", product_type, {"limitFormCode": "number", "maxSharePct": "1"})
        limit(api, "Parfum", "legal", product_type, {"limitFormCode": "text", "conditionDesc": "wg IFRA"})
        limit(api, "Cetearyl Alcohol", "legal", product_type, {"limitFormCode": "not_restricted"})
    limit(api, "Phenoxyethanol", "internal", "leave_on", {"limitFormCode": "number", "maxSharePct": "0.8"})
    limit(api, "Phenoxyethanol", "internal", "rinse_off", {"limitFormCode": "number", "maxSharePct": "1"})
    limit(api, "Glycerin", "internal", "leave_on", {"limitFormCode": "number", "maxSharePct": "15"})
    return {
        code: str(
            api.scalar("SELECT raw_material_uid FROM raw_material WHERE raw_material_code = :c", c=code)
        )
        for code in RAW_MATERIALS
    }


def create(
    api: Api, num: str = "KN-08", product_type: str = "leave_on", who: dict[str, Any] = TECH
) -> dict[str, Any]:
    body = {"formulaNum": num, "formulaName": "Krem nawilżający", "productTypeCode": product_type}
    response = api.call("POST", "/v1/formulas", body, **who)
    assert response.status_code == 201, response.text
    return dict(response.json())


def line(phase: str, raw_material: str, share: str | None, qs: bool = False) -> dict[str, Any]:
    return {"phaseLetterCode": phase, "rawMaterialId": raw_material, "lineSharePct": share, "qsFlag": qs}


def add(api: Api, version: str, body: dict[str, Any], who: dict[str, Any] = TECH) -> Any:
    return api.call("POST", f"/v1/formula-versions/{version}/formula-lines", body, **who)


def composition(api: Api, version: str, who: dict[str, Any] = TECH) -> dict[str, Any]:
    response = api.call("GET", f"/v1/formula-versions/{version}/composition", **who)
    assert response.status_code == 200, response.text
    return dict(response.json())


def lines_of(found: dict[str, Any]) -> list[tuple[str, str, str | None, bool]]:
    """(phase, code, share, q.s.) of every line in order."""
    return [
        (
            phase["phaseLetterCode"],
            item["rawMaterial"]["rawMaterialCode"],
            item["lineSharePct"],
            item["qsFlag"],
        )
        for phase in found["phases"]
        for item in phase["lines"]
    ]


def line_id(found: dict[str, Any], code: str, phase: str | None = None) -> str:
    return str(
        next(
            item["id"]
            for p in found["phases"]
            for item in p["lines"]
            if item["rawMaterial"]["rawMaterialCode"] == code
            and (phase is None or p["phaseLetterCode"] == phase)
        )
    )


def phase_id(found: dict[str, Any], letter: str) -> str:
    return str(next(p["id"] for p in found["phases"] if p["phaseLetterCode"] == letter))


def check_of(found: dict[str, Any], inci: str) -> dict[str, Any]:
    return dict(next(c for c in found["checks"] if c["inciName"] == inci))


def code_of(response: Any) -> str | None:
    body = response.json()
    if body.get("errors"):
        return str(body["errors"][0]["code"])
    code = body.get("code")
    return str(code) if code is not None else None


def version_key(api: Api, uid: str) -> int:
    return int(
        api.scalar("SELECT formula_version_key FROM formula_version WHERE formula_version_uid = :u", u=uid)
    )


def execute(api: Api, sql: str, **params: Any) -> None:
    from sqlalchemy import text

    with api.engine.begin() as connection:
        connection.execute(text(sql), params)
