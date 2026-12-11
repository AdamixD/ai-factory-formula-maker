"""Deviations from an internal limit: request, decision and lapse (US-13 spec US3; FR-008 to FR-010;
BR-06, BR-07, BR-09; Q2, Q4)."""

from __future__ import annotations

from typing import Any

import pytest

from tests.api_support import Api
from tests.approval_support import HEAD, SENIOR, decide, draft, events, ok, request, step
from tests.formula_support import OTHER, TECH, catalogue, code_of, composition, line, line_id

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


def over_internal(api: Api, rm: dict[str, str]) -> str:
    """The author's draft with Phenoxyethanol at 0.9 %, over its internal limit of 0.8 %."""
    return draft(api, rm, extra=[("S-004", "0.9")])


def set_phenoxyethanol(api: Api, rm: dict[str, str], version: str, share: str) -> None:
    found = composition(api, version)
    target = line_id(found, "S-004")
    ok(api.call("PUT", f"/v1/formula-lines/{target}", line("c", rm["S-004"], share), **TECH))


def deviation_of(api: Api, version: str) -> dict[str, Any]:
    uid = api.scalar(
        "SELECT f.formula_uid FROM formula f JOIN formula_version v USING (formula_key) "
        "WHERE v.formula_version_uid = :u",
        u=version,
    )
    formula = ok(api.call("GET", f"/v1/formulas/{uid}", **TECH))
    found = next(v for v in formula["versions"] if v["id"] == version)
    return dict(found["deviations"][0])


def test_the_author_requests_a_deviation_with_a_justification(api: Api, rm: dict[str, str]) -> None:
    version = over_internal(api, rm)
    requested = ok(request(api, version, "Phenoxyethanol"), 201)
    deviation = requested["deviations"][0]
    assert (deviation["deviationStatusCode"], deviation["ingredientTotalSharePct"]) == ("requested", "0.9")
    assert deviation["justificationDesc"] == "Konserwacja przy pH 6,0."
    assert events(requested)[-1] == "deviation_requested"
    assert requested["history"][-1]["inciName"] == "Phenoxyethanol"
    blank = step(
        api,
        version,
        "deviations",
        {"ingredientId": api.ingredient_uid("Phenoxyethanol"), "justificationDesc": " "},
    )
    assert (blank.status_code, code_of(blank)) == (422, "approval-text-blank")


def test_the_head_of_rd_accepts_or_rejects_with_a_comment(api: Api, rm: dict[str, str]) -> None:
    version = over_internal(api, rm)
    first = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    no_comment = decide(api, first, accepted=False)
    assert (no_comment.status_code, code_of(no_comment)) == (422, "decision-comment-missing")
    rejected = ok(decide(api, first, accepted=False, comment="  Brak certyfikatu "))
    assert rejected["deviations"][0]["deviationStatusCode"] == "rejected"
    assert rejected["deviations"][0]["decisionCommentDesc"] == "Brak certyfikatu"
    assert rejected["history"][-1]["versionEventTypeCode"] == "deviation_rejected"
    second = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    accepted = ok(decide(api, second, accepted=True))
    latest = accepted["deviations"][0]
    assert (latest["deviationStatusCode"], latest["decidedBy"]["userName"]) == ("accepted", "head-1")
    assert accepted["history"][-1]["versionEventTypeCode"] == "deviation_accepted"
    again = decide(api, second, accepted=True)
    assert (again.status_code, code_of(again)) == (409, "deviation-not-requested")


def test_a_request_is_refused_when_no_deviation_helps_or_one_waits(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm, extra=[("S-004", "1.2"), ("S-005", "0.5")])
    legal = request(api, version, "Phenoxyethanol")
    assert (legal.status_code, code_of(legal)) == (409, "deviation-legal-limit")
    within = request(api, version, "Glycerin")
    assert (within.status_code, code_of(within)) == (409, "deviation-not-needed")
    absent = request(api, version, "Parfum")
    assert (absent.status_code, code_of(absent)) == (409, "ingredient-not-in-version")
    internal = draft(api, rm, num="KN-09", extra=[("S-004", "0.9")])
    ok(request(api, internal, "Phenoxyethanol"), 201)
    pending = request(api, internal, "Phenoxyethanol")
    assert (pending.status_code, code_of(pending)) == (409, "deviation-pending")
    other = request(api, internal, "Phenoxyethanol", who=OTHER)
    assert other.status_code == 403


def test_an_accepted_deviation_lapses_for_good_when_the_total_rises(api: Api, rm: dict[str, str]) -> None:
    version = over_internal(api, rm)
    deviation = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    ok(decide(api, deviation, accepted=True))
    set_phenoxyethanol(api, rm, version, "0.85")
    assert deviation_of(api, version)["deviationStatusCode"] == "accepted"
    set_phenoxyethanol(api, rm, version, "0.95")
    lapsed = deviation_of(api, version)
    assert lapsed["deviationStatusCode"] == "lapsed"
    set_phenoxyethanol(api, rm, version, "0.85")
    assert deviation_of(api, version)["deviationStatusCode"] == "lapsed"
    ok(request(api, version, "Phenoxyethanol"), 201)


def test_an_accepted_deviation_covers_the_total_at_its_acceptance(api: Api, rm: dict[str, str]) -> None:
    version = over_internal(api, rm)
    deviation = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    set_phenoxyethanol(api, rm, version, "0.85")
    accepted = ok(decide(api, deviation, accepted=True))["deviations"][0]
    assert accepted["ingredientTotalSharePct"] == "0.85"
    set_phenoxyethanol(api, rm, version, "0.9")
    assert deviation_of(api, version)["deviationStatusCode"] == "lapsed"


def test_a_product_type_change_lapses_accepted_deviations_not_pending_ones(
    api: Api, rm: dict[str, str]
) -> None:
    version = over_internal(api, rm)
    deviation = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    ok(decide(api, deviation, accepted=True))
    ok(api.call("PATCH", f"/v1/formula-versions/{version}", {"productTypeCode": "rinse_off"}, **TECH))
    assert deviation_of(api, version)["deviationStatusCode"] == "lapsed"
    other = draft(api, rm, num="KN-09", extra=[("S-004", "0.9")])
    ok(request(api, other, "Phenoxyethanol"), 201)
    ok(api.call("PATCH", f"/v1/formula-versions/{other}", {"productTypeCode": "rinse_off"}, **TECH))
    assert deviation_of(api, other)["deviationStatusCode"] == "requested"


def test_an_editor_or_a_user_without_the_role_does_not_decide(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm, extra=[("S-004", "0.9")], who={**HEAD, "subject": "head-2"})
    deviation = ok(request(api, version, "Phenoxyethanol", who={**HEAD, "subject": "head-2"}), 201)
    deviation_id = deviation["deviations"][0]["id"]
    editor = decide(api, deviation_id, accepted=True, who={**HEAD, "subject": "head-2"})
    assert editor.status_code == 403
    reviewer = decide(api, deviation_id, accepted=True, who=SENIOR)
    assert reviewer.status_code == 403
    unknown = decide(api, "00000000-0000-4000-8000-000000000000", accepted=True)
    assert unknown.status_code == 404


def test_a_request_on_a_submitted_version_keeps_it_submitted(api: Api, rm: dict[str, str]) -> None:
    version = over_internal(api, rm)
    ok(step(api, version, "submit"))
    requested = ok(request(api, version, "Phenoxyethanol"), 201)
    assert requested["versionStatusCode"] == "submitted"
    decided = ok(decide(api, requested["deviations"][0]["id"], accepted=True))
    assert decided["versionStatusCode"] == "submitted"
    ok(step(api, version, "approve", {"acknowledgedIngredientIds": []}, who=SENIOR))
    closed = request(api, version, "Phenoxyethanol")
    assert (closed.status_code, code_of(closed)) == (409, "version-not-open")
