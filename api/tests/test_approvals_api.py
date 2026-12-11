"""Submit, withdraw, approve and return a version (US-13 spec US1, US2; FR-001 to FR-007, FR-014,
FR-015; SC-004, SC-005)."""

from __future__ import annotations

from concurrent.futures import ThreadPoolExecutor
from typing import Any

import pytest

from tests.api_support import Api
from tests.approval_support import (
    HEAD,
    SENIOR,
    approve,
    decide,
    draft,
    events,
    formula_of,
    ok,
    request,
    step,
    submitted,
    version_in,
)
from tests.formula_support import (
    MARKETING,
    OTHER,
    TECH,
    add,
    catalogue,
    code_of,
    composition,
    line,
    line_id,
    phase_id,
)

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


def variant(api: Api, version: str, who: dict[str, Any] = TECH) -> str:
    formula = formula_of(api, version)
    body = {"sourceFormulaVersionId": version}
    return str(ok(api.call("POST", f"/v1/formulas/{formula['id']}/variants", body, **who), 201)["id"])


# ---------------------------------------------------------------------- US1: submit and withdraw


def test_a_draft_within_the_total_is_submitted_and_locked(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm)
    submitted_version = ok(step(api, version, "submit"))
    assert submitted_version["versionStatusCode"] == "submitted"
    assert events(submitted_version) == ["created", "submitted"]
    found = composition(api, version)
    change = add(api, version, line("c", rm["S-007"], "1"))
    assert (change.status_code, code_of(change)) == (409, "version-not-draft")
    phase = api.call("PATCH", f"/v1/phases/{phase_id(found, 'c')}", {"phaseDesc": "x"}, **TECH)
    assert (phase.status_code, code_of(phase)) == (409, "version-not-draft")
    moved = api.call("PATCH", f"/v1/formula-versions/{version}", {"productTypeCode": "rinse_off"}, **TECH)
    assert (moved.status_code, code_of(moved)) == (409, "version-not-draft")
    assert composition(api, version) == found


def test_a_total_outside_the_tolerance_is_refused_with_the_vectors_code(api: Api, rm: dict[str, str]) -> None:
    created = draft(api, rm)
    found = composition(api, created)
    qs = line_id(found, "S-001")
    ok(api.call("PUT", f"/v1/formula-lines/{qs}", line("a", rm["S-001"], "94.98"), **TECH))
    refused = step(api, created, "submit")
    assert (refused.status_code, code_of(refused)) == (409, "total-missing")


def test_the_author_withdraws_a_submitted_version_to_draft(api: Api, rm: dict[str, str]) -> None:
    version = submitted(api, rm)
    other = step(api, version, "withdraw", who=OTHER)
    assert other.status_code == 403
    withdrawn = ok(step(api, version, "withdraw"))
    assert withdrawn["versionStatusCode"] == "draft"
    assert events(withdrawn) == ["created", "submitted", "withdrawn"]
    ok(add(api, version, line("c", rm["S-007"], "1")), 201)


def test_the_states_refuse_the_wrong_step(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm)
    withdraw = step(api, version, "withdraw")
    assert (withdraw.status_code, code_of(withdraw)) == (409, "version-not-submitted")
    ok(step(api, version, "submit"))
    again = step(api, version, "submit")
    assert (again.status_code, code_of(again)) == (409, "version-not-draft")
    other = step(api, version, "submit", who=OTHER)
    assert other.status_code == 403
    unknown = step(api, "00000000-0000-4000-8000-000000000000", "submit")
    assert unknown.status_code == 404


# ---------------------------------------------------------------------- US2: approve or return


def test_a_reviewer_who_did_not_edit_it_approves_a_submitted_version(api: Api, rm: dict[str, str]) -> None:
    version = submitted(api, rm)
    approved = ok(approve(api, version))
    assert approved["versionStatusCode"] == "approved"
    assert approved["approvedBy"]["id"] is not None
    assert approved["approvalTs"] is not None
    assert events(approved) == ["created", "submitted", "approved"]
    applied = composition(api, version)["appliedLimits"]
    assert {(a["inciName"], a["limit"]["appliedLimitStateCode"]) for a in applied} == {
        ("Aqua", "not_restricted"),
        ("Glycerin", "number"),
    }
    listed = api.call("GET", "/v1/formulas", **TECH).json()
    summary = next(f for f in listed if f["formulaNum"] == "KN-08")
    assert summary["current"]["versionSeqNum"] == 1


def test_approving_a_later_version_supersedes_the_version_in_force(api: Api, rm: dict[str, str]) -> None:
    v1 = submitted(api, rm)
    ok(approve(api, v1))
    v2 = variant(api, v1)
    ok(step(api, v2, "submit"))
    ok(approve(api, v2))
    formula = formula_of(api, v1)
    old = version_in(formula, v1)
    assert old["versionStatusCode"] == "superseded"
    assert events(old)[-1] == "superseded"
    assert old["history"][-1]["relatedFormulaVersion"]["versionName"] == "v2"
    assert version_in(formula, v2)["versionStatusCode"] == "approved"


def test_approving_a_variant_closes_the_others_and_expires_their_requests(
    api: Api, rm: dict[str, str]
) -> None:
    a = submitted(api, rm, extra=[("S-004", "0.9")])
    b = variant(api, a)
    c = variant(api, a)
    ok(request(api, c, "Phenoxyethanol"), 201)
    ok(step(api, c, "submit"))
    a_deviation = ok(request(api, a, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    ok(decide(api, a_deviation, accepted=True))
    ok(approve(api, a, who=SENIOR))
    formula = formula_of(api, a)
    assert version_in(formula, b)["versionStatusCode"] == "not_selected"
    closed = version_in(formula, c)
    assert closed["versionStatusCode"] == "not_selected"
    assert [d["deviationStatusCode"] for d in closed["deviations"]] == ["expired"]
    assert events(closed)[-2:] == ["not_selected", "deviation_expired"]
    expired = decide(api, closed["deviations"][0]["id"], accepted=True)
    assert (expired.status_code, code_of(expired)) == (409, "version-not-open")
    for step_name, body in (("submit", None), ("approve", {"acknowledgedIngredientIds": []})):
        refused = step(api, b, step_name, body, who=SENIOR if step_name == "approve" else TECH)
        assert refused.status_code == 409
    change = add(api, b, line("c", rm["S-007"], "1"))
    assert (change.status_code, code_of(change)) == (409, "version-not-draft")
    late = request(api, b, "Phenoxyethanol")
    assert (late.status_code, code_of(late)) == (409, "version-not-open")


def test_a_legal_excess_always_refuses_approval(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm, extra=[("S-004", "1.2")])
    ok(step(api, version, "submit"))
    refused = approve(api, version)
    assert (refused.status_code, code_of(refused)) == (409, "limit-exceeded")


def test_an_internal_excess_needs_an_accepted_deviation(api: Api, rm: dict[str, str]) -> None:
    version = submitted(api, rm, extra=[("S-004", "0.9")])
    refused = approve(api, version)
    assert (refused.status_code, code_of(refused)) == (409, "limit-exceeded")
    requested = ok(request(api, version, "Phenoxyethanol"), 201)
    pending = approve(api, version)
    assert (pending.status_code, code_of(pending)) == (409, "limit-exceeded")
    rejected = ok(decide(api, requested["deviations"][0]["id"], accepted=False, comment="Brak certyfikatu"))
    assert rejected["deviations"][0]["deviationStatusCode"] == "rejected"
    assert approve(api, version).status_code == 409
    again = ok(request(api, version, "Phenoxyethanol"), 201)
    ok(decide(api, again["deviations"][0]["id"], accepted=True))
    assert ok(approve(api, version))["versionStatusCode"] == "approved"


def test_every_warning_is_acknowledged_and_recorded(api: Api, rm: dict[str, str]) -> None:
    version = submitted(api, rm, extra=[("S-006", "0.2"), ("S-005", "0.5")])
    parfum, ethylhexylglycerin = api.ingredient_uid("Parfum"), api.ingredient_uid("Ethylhexylglycerin")
    missing = approve(api, version, [parfum])
    assert (missing.status_code, code_of(missing)) == (409, "warning-not-acknowledged")
    unknown = approve(api, version, [parfum, ethylhexylglycerin, api.ingredient_uid("Glycerin")])
    assert (unknown.status_code, code_of(unknown)) == (409, "acknowledgement-unknown")
    repeated = approve(api, version, [parfum, parfum, ethylhexylglycerin])
    assert (repeated.status_code, code_of(repeated)) == (422, "acknowledgement-repeated")
    approved = ok(approve(api, version, [parfum, ethylhexylglycerin]))
    assert {a["inciName"] for a in approved["acknowledgements"]} == {"Parfum", "Ethylhexylglycerin"}
    assert set(approved["history"][-1]["acknowledged"]) == {"Parfum", "Ethylhexylglycerin"}


def test_no_editor_approves_or_returns_whatever_roles_they_hold(api: Api, rm: dict[str, str]) -> None:
    version = submitted(api, rm, num="KN-09")
    reviewer_author = {**HEAD, "subject": "tech-1"}
    for name, body in (("approve", {"acknowledgedIngredientIds": []}), ("return", {"commentDesc": "x"})):
        refused = step(api, version, name, body, who=reviewer_author)
        assert refused.status_code == 403
    no_role = approve(api, version, who=TECH)
    assert no_role.status_code == 403


def test_a_previous_author_stays_an_editor_after_a_take_over(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm, who={**SENIOR, "subject": "senior-2"})
    ok(step(api, version, "take-over"))
    ok(step(api, version, "submit"))
    refused = approve(api, version, who={**SENIOR, "subject": "senior-2"})
    assert refused.status_code == 403
    assert ok(approve(api, version))["versionStatusCode"] == "approved"


def test_a_reviewer_returns_a_submitted_version_with_a_comment(api: Api, rm: dict[str, str]) -> None:
    version = submitted(api, rm)
    missing = step(api, version, "return", {}, who=SENIOR)
    assert missing.status_code == 422
    blank = step(api, version, "return", {"commentDesc": "   "}, who=SENIOR)
    assert blank.status_code == 422
    error = blank.json()["errors"][0]
    assert (error["pointer"], error["code"]) == ("/commentDesc", "approval-text-blank")
    returned = ok(step(api, version, "return", {"commentDesc": "  Obniż Glycerin  "}, who=SENIOR))
    assert returned["versionStatusCode"] == "draft"
    assert returned["history"][-1]["versionEventTypeCode"] == "returned"
    assert returned["history"][-1]["commentDesc"] == "Obniż Glycerin"
    ok(add(api, version, line("c", rm["S-007"], "1")), 201)
    assert approve(api, version).status_code == 409
    draft_return = step(api, version, "return", {"commentDesc": "x"}, who=SENIOR)
    assert (draft_return.status_code, code_of(draft_return)) == (409, "version-not-submitted")


def test_two_approvals_of_variants_of_one_version_run_one_after_the_other(
    api: Api, rm: dict[str, str]
) -> None:
    a = submitted(api, rm)
    b = variant(api, a)
    ok(step(api, b, "submit"))
    with ThreadPoolExecutor(max_workers=2) as pool:
        results = list(pool.map(lambda v: approve(api, v), (a, b)))
    statuses = sorted(r.status_code for r in results)
    assert statuses == [200, 409]
    loser = next(r for r in results if r.status_code == 409)
    assert code_of(loser) == "version-not-submitted"
    states = sorted(v["versionStatusCode"] for v in formula_of(api, a)["versions"])
    assert states == ["approved", "not_selected"]


def test_marketing_sees_only_the_approval_of_the_new_history(api: Api, rm: dict[str, str]) -> None:
    version = submitted(api, rm, extra=[("S-006", "0.2")])
    ok(approve(api, version, [api.ingredient_uid("Parfum")]))
    seen = formula_of(api, version, who=MARKETING)["versions"]
    assert [v["versionStatusCode"] for v in seen] == ["approved"]
    assert [e["versionEventTypeCode"] for e in seen[0]["history"]] == ["approved"]
    assert seen[0]["history"][0]["acknowledged"] == []
    assert seen[0]["acknowledgements"] == []
    assert seen[0]["deviations"] == []
    assert seen[0]["editors"] == []
