"""Users and steps for the tests of the approval steps (US-13).

The catalogue of `tests/formula_support.py` holds, for leave-on: Phenoxyethanol with a legal limit
of 1 % and an internal one of 0.8 %, Parfum with a text condition (a warning), Ethylhexylglycerin
without limits (a warning), Glycerin with an internal limit of 15 % and Aqua not restricted.
"""

from __future__ import annotations

from typing import Any

from tests.api_support import SENIOR_TECHNOLOGIST, Api
from tests.formula_support import TECH, add, create, line

SENIOR = {"roles": SENIOR_TECHNOLOGIST, "subject": "senior-1"}
"""A reviewer (senior technologist) who edits nothing in these tests."""
HEAD = {"roles": [*SENIOR_TECHNOLOGIST, "Deviation.Decider"], "subject": "head-1"}
"""The head of R&D: a reviewer and the decider of deviations."""


def step(api: Api, version: str, name: str, body: Any = None, who: dict[str, Any] = TECH) -> Any:
    return api.call("POST", f"/v1/formula-versions/{version}/{name}", body, **who)


def ok(response: Any, status: int = 200) -> dict[str, Any]:
    assert response.status_code == status, response.text
    return dict(response.json())


def draft(
    api: Api,
    rm: dict[str, str],
    num: str = "KN-08",
    extra: list[tuple[str, str]] | None = None,
    who: dict[str, Any] = TECH,
) -> str:
    """A draft of `who` with Aqua q.s. in phase A, Glycerin 5 % in phase B and the `extra` lines
    (raw material code, share) in phase C: its total is 100 %. Its version id."""
    created = create(api, num, who=who)
    version = str(created["versions"][0]["id"])
    ok(add(api, version, line("a", rm["S-001"], None, qs=True), who=who), 201)
    ok(add(api, version, line("b", rm["S-002"], "5"), who=who), 201)
    for code, share in extra or []:
        ok(add(api, version, line("c", rm[code], share), who=who), 201)
    return version


def submitted(
    api: Api, rm: dict[str, str], num: str = "KN-08", extra: list[tuple[str, str]] | None = None
) -> str:
    version = draft(api, rm, num, extra)
    ok(step(api, version, "submit"))
    return version


def approve(
    api: Api, version: str, acknowledged: list[str] | None = None, who: dict[str, Any] = SENIOR
) -> Any:
    return step(api, version, "approve", {"acknowledgedIngredientIds": acknowledged or []}, who)


def request(api: Api, version: str, inci: str, who: dict[str, Any] = TECH) -> Any:
    body = {"ingredientId": api.ingredient_uid(inci), "justificationDesc": "Konserwacja przy pH 6,0."}
    return step(api, version, "deviations", body, who)


def decide(
    api: Api, deviation: str, accepted: bool, comment: str | None = None, who: dict[str, Any] = HEAD
) -> Any:
    body = {"accepted": accepted, "decisionCommentDesc": comment}
    return api.call("POST", f"/v1/deviations/{deviation}/decision", body, **who)


def events(version: dict[str, Any]) -> list[str]:
    return [str(event["versionEventTypeCode"]) for event in version["history"]]


def formula_of(api: Api, version: str, who: dict[str, Any] = TECH) -> dict[str, Any]:
    uid = api.scalar(
        "SELECT f.formula_uid FROM formula f JOIN formula_version v USING (formula_key) "
        "WHERE v.formula_version_uid = :u",
        u=version,
    )
    return ok(api.call("GET", f"/v1/formulas/{uid}", **who))


def version_in(formula: dict[str, Any], version: str) -> dict[str, Any]:
    return dict(next(v for v in formula["versions"] if v["id"] == version))
