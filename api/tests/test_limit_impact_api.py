"""The impact preview of a limit change and the compliance flag (spec US3, Q3, Q4; BR-16, FR-37).

Approved versions come straight from the database: formulas are built by US-12 and US-13.
"""

from __future__ import annotations

from typing import Any

import pytest

from app.compliance.service import ComplianceService
from tests.api_support import Api, today_in_poland

pytestmark = pytest.mark.db

PHENOXY = "Phenoxyethanol"


@pytest.fixture
def phenoxy(api: Api) -> str:
    response = api.call("POST", "/v1/ingredients", {"inciName": PHENOXY})
    api.call("POST", "/v1/ingredients", {"inciName": "Aqua"})
    return str(response.json()["id"])


def preview(api: Api, ingredient: str, value: str, address: str = "legal/leave_on") -> Any:
    return api.call(
        "POST",
        f"/v1/ingredients/{ingredient}/limits/{address}/impact",
        {"limitFormCode": "number", "maxSharePct": value},
    )


def numbers(response: Any) -> list[tuple[str, int]]:
    assert response.status_code == 200, response.text
    return [(row["formulaNum"], row["versionSeqNum"]) for row in response.json()]


def test_a_version_over_a_stricter_limit_is_listed(api: Api, phenoxy: str) -> None:
    raw = api.raw_material("S-001", PHENOXY)
    water = api.raw_material("S-002", "Aqua")
    api.approved_version("KN-07", "leave_on", [(raw, "0.8"), (water, None)], {PHENOXY: ("number", "1")})

    assert numbers(preview(api, phenoxy, "0.5")) == [("KN-07", 1)]
    assert numbers(preview(api, phenoxy, "0.9")) == []


def test_an_applied_text_condition_counts_as_not_a_number(api: Api, phenoxy: str) -> None:
    raw = api.raw_material("S-001", PHENOXY)
    api.approved_version("KN-01", "leave_on", [(raw, "2")], {PHENOXY: ("text", None)})
    api.approved_version("KN-02", "leave_on", [(raw, "2")], {PHENOXY: ("number", "0.5")})
    api.approved_version("KN-03", "leave_on", [(raw, "2")])  # no applied limit: missing

    assert numbers(preview(api, phenoxy, "1")) == [("KN-01", 1), ("KN-03", 1)]


def test_other_product_types_and_superseded_versions_are_not_listed(api: Api, phenoxy: str) -> None:
    raw = api.raw_material("S-001", PHENOXY)
    api.approved_version("KN-04", "rinse_off", [(raw, "2")], {PHENOXY: ("number", "5")})
    api.approved_version("KN-05", "leave_on", [(raw, "2")], {PHENOXY: ("number", "5")}, status="superseded")

    assert numbers(preview(api, phenoxy, "1")) == []
    assert numbers(preview(api, phenoxy, "1", "legal/rinse_off")) == [("KN-04", 1)]


def test_the_lower_of_legal_and_internal_applies(api: Api, phenoxy: str) -> None:
    raw = api.raw_material("S-001", PHENOXY)
    api.approved_version("KN-06", "leave_on", [(raw, "0.7")], {PHENOXY: ("number", "1")})
    api.call(
        "PUT",
        f"/v1/ingredients/{phenoxy}/limits/internal/leave_on",
        {
            "limitFormCode": "number",
            "maxSharePct": "0.6",
            "sourceDesc": "Internal",
            "verificationDate": today_in_poland(),
        },
    )

    # The previewed legal 0.9 % is not the effective limit: the internal 0.6 % is lower.
    assert numbers(preview(api, phenoxy, "0.9")) == [("KN-06", 1)]


def test_a_q_s_line_of_the_ingredient_counts_its_computed_share(api: Api, phenoxy: str) -> None:
    raw = api.raw_material("S-001", PHENOXY)
    water = api.raw_material("S-002", "Aqua")
    api.approved_version("KN-08", "leave_on", [(water, "98.5"), (raw, None)], {PHENOXY: ("number", "2")})

    assert numbers(preview(api, phenoxy, "1.4")) == [("KN-08", 1)]
    assert numbers(preview(api, phenoxy, "1.5")) == []


def test_a_preview_saves_nothing(api: Api, phenoxy: str) -> None:
    assert numbers(preview(api, phenoxy, "1")) == []
    assert api.scalar("SELECT count(*) FROM limit_change") == 0
    assert api.scalar("SELECT count(*) FROM ingredient_limit") == 0


def test_a_broken_form_is_refused_with_the_vector_code(api: Api, phenoxy: str) -> None:
    response = preview(api, phenoxy, "0")

    assert response.status_code == 422
    assert [(e["pointer"], e["code"]) for e in response.json()["errors"]] == [
        ("/maxSharePct", "share-not-positive")
    ]


def test_flags_mark_the_versions_in_force_over_a_changed_limit(api: Api, phenoxy: str) -> None:
    raw = api.raw_material("S-001", PHENOXY)
    flagged = api.approved_version("KN-09", "leave_on", [(raw, "0.8")], {PHENOXY: ("number", "1")})
    within = api.approved_version("KN-10", "leave_on", [(raw, "0.3")], {PHENOXY: ("number", "1")})
    superseded = api.approved_version(
        "KN-11", "leave_on", [(raw, "0.8")], {PHENOXY: ("number", "1")}, status="superseded"
    )
    api.call(
        "PUT",
        f"/v1/ingredients/{phenoxy}/limits/legal/leave_on",
        {
            "limitFormCode": "number",
            "maxSharePct": "0.5",
            "sourceDesc": "Annex V",
            "verificationDate": today_in_poland(),
        },
    )

    from sqlalchemy.orm import Session

    with Session(api.engine) as session:
        flags = ComplianceService(session).flags([flagged, within, superseded])

    assert flags == {flagged: True, within: False}
