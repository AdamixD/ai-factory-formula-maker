"""Take over, discard and copy (US-13 spec US4, US5; FR-011 to FR-013; BR-12, BR-26; Q3)."""

from __future__ import annotations

from typing import Any

import pytest

from tests.api_support import Api
from tests.approval_support import (
    SENIOR,
    approve,
    draft,
    events,
    formula_of,
    ok,
    request,
    step,
    submitted,
    version_in,
)
from tests.formula_support import OTHER, TECH, catalogue, code_of, composition, create, lines_of

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


def copy(api: Api, version: str, num: str, who: dict[str, Any] = OTHER) -> Any:
    body = {"formulaNum": num, "formulaName": "Kopia - Krem", "productTypeCode": "leave_on"}
    return step(api, version, "copy", body, who)


# ---------------------------------------------------------------------- US4: take over and discard


def test_another_technologist_takes_a_draft_over(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm, extra=[("S-004", "0.9")])
    ok(request(api, version, "Phenoxyethanol"), 201)
    taken = ok(step(api, version, "take-over", who=OTHER))
    assert taken["author"]["userName"] == "tech-2"
    assert [e["userName"] for e in taken["editors"]] == ["tech-1", "tech-2"]
    assert taken["history"][-1]["versionEventTypeCode"] == "taken_over"
    assert taken["history"][-1]["previousAuthor"]["userName"] == "tech-1"
    assert [d["deviationStatusCode"] for d in taken["deviations"]] == ["requested"]
    old_author = step(api, version, "submit")
    assert old_author.status_code == 403


def test_a_take_over_needs_someone_elses_draft(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm)
    own = step(api, version, "take-over")
    assert (own.status_code, code_of(own)) == (409, "version-own")
    ok(step(api, version, "submit"))
    submitted_version = step(api, version, "take-over", who=OTHER)
    assert (submitted_version.status_code, code_of(submitted_version)) == (409, "version-not-draft")


def test_the_author_discards_a_draft_variant_and_its_letter_stays_taken(api: Api, rm: dict[str, str]) -> None:
    a = submitted(api, rm)
    ok(approve(api, a))
    formula = formula_of(api, a)
    body = {"sourceFormulaVersionId": a}
    b = ok(api.call("POST", f"/v1/formulas/{formula['id']}/variants", body, **TECH), 201)["id"]
    other = step(api, b, "discard", who=OTHER)
    assert other.status_code == 403
    after = ok(step(api, b, "discard"))
    assert after["formulaStatusCode"] == "in_use"
    discarded = version_in(after, b)
    assert (discarded["versionStatusCode"], discarded["discardedBy"]["userName"]) == ("discarded", "tech-1")
    assert events(discarded) == ["created", "discarded"]
    assert version_in(after, a)["versionStatusCode"] == "approved"
    gone = api.call("GET", f"/v1/formula-versions/{b}/composition", **TECH)
    assert gone.status_code == 404
    assert (
        api.scalar(
            "SELECT count(*) FROM phase p JOIN formula_version v USING (formula_version_key) WHERE v.formula_version_uid = :u",
            u=b,
        )
        == 0
    )
    c = ok(api.call("POST", f"/v1/formulas/{formula['id']}/variants", body, **TECH), 201)
    assert (discarded["versionSeqNum"], discarded["variantLetterCode"]) == (2, "A")
    assert (c["versionSeqNum"], c["variantLetterCode"]) == (2, "B")
    again = step(api, a, "discard")
    assert (again.status_code, code_of(again)) == (409, "version-not-draft")


def test_discarding_the_only_version_discards_the_formula_and_reserves_its_number(
    api: Api, rm: dict[str, str]
) -> None:
    version = draft(api, rm, num="TN-03")
    after = ok(step(api, version, "discard"))
    assert after["formulaStatusCode"] == "discarded"
    listed = api.call("GET", "/v1/formulas", **TECH).json()
    assert [f["formulaNum"] for f in listed] == []
    assert api.call("GET", f"/v1/formulas/{after['id']}", **TECH).status_code == 404
    again = api.call(
        "POST",
        "/v1/formulas",
        {"formulaNum": "TN-03", "formulaName": "Nowa", "productTypeCode": "leave_on"},
        **OTHER,
    )
    assert (again.status_code, code_of(again)) == (409, "formula-number-taken")
    assert "discarded" in again.json()["detail"]
    assert "tech-1" in again.json()["detail"]


def test_a_formula_with_another_open_variant_stays_in_use(api: Api, rm: dict[str, str]) -> None:
    a = draft(api, rm)
    formula = formula_of(api, a)
    body = {"sourceFormulaVersionId": a}
    ok(api.call("POST", f"/v1/formulas/{formula['id']}/variants", body, **OTHER), 201)
    assert ok(step(api, a, "discard"))["formulaStatusCode"] == "in_use"


# ---------------------------------------------------------------------- US5: copy


def test_a_technologist_copies_an_approved_version_into_a_new_formula(api: Api, rm: dict[str, str]) -> None:
    source = submitted(api, rm, num="KN-07", extra=[("S-006", "0.2")])
    ok(approve(api, source, [api.ingredient_uid("Parfum")]))
    copied = ok(copy(api, source, "KN-10"), 201)
    assert (copied["formulaNum"], copied["formulaName"]) == ("KN-10", "Kopia - Krem")
    assert copied["copiedFrom"] == {"formulaNum": "KN-07", "versionName": "v1"}
    [version] = copied["versions"]
    assert (version["versionSeqNum"], version["variantLetterCode"], version["versionStatusCode"]) == (
        1,
        "A",
        "draft",
    )
    assert version["author"]["userName"] == "tech-2"
    assert version["deviations"] == []
    assert version["acknowledgements"] == []
    assert events(version) == ["copied"]
    assert version["history"][0]["relatedFormulaVersion"]["formulaNum"] == "KN-07"
    assert lines_of(composition(api, version["id"])) == lines_of(composition(api, source))


def test_a_copy_needs_a_free_number_and_a_source_with_a_composition(api: Api, rm: dict[str, str]) -> None:
    source = draft(api, rm, num="KN-07")
    taken = copy(api, source, "KN-07")
    assert (taken.status_code, code_of(taken)) == (409, "formula-number-taken")
    other = draft(api, rm, num="KN-11", who=OTHER)
    ok(step(api, other, "discard", who=OTHER))
    reserved = copy(api, source, "KN-11")
    assert (reserved.status_code, code_of(reserved)) == (409, "formula-number-taken")
    discarded = copy(api, other, "KN-12")
    assert (discarded.status_code, code_of(discarded)) == (409, "version-discarded")


def test_a_copy_outlives_the_discard_of_its_source(api: Api, rm: dict[str, str]) -> None:
    source = draft(api, rm, num="KN-07")
    copied = ok(copy(api, source, "KN-10"), 201)
    ok(step(api, source, "discard"))
    again = ok(api.call("GET", f"/v1/formulas/{copied['id']}", **OTHER))
    assert again["copiedFrom"] == {"formulaNum": "KN-07", "versionName": "v1 A"}
    created = create(api, "KN-13", who=OTHER)
    assert created["copiedFrom"] is None


def test_a_former_author_takes_the_draft_back_and_stays_one_editor(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm)
    ok(step(api, version, "take-over", who=OTHER))
    back = ok(step(api, version, "take-over"))
    assert back["author"]["userName"] == "tech-1"
    assert [e["userName"] for e in back["editors"]] == ["tech-1", "tech-2"]
    assert [e["versionEventTypeCode"] for e in back["history"]][-2:] == ["taken_over", "taken_over"]


def test_a_discard_deletes_the_variants_deviation_requests(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm, extra=[("S-004", "0.9")])
    ok(request(api, version, "Phenoxyethanol"), 201)
    discarded = version_in(ok(step(api, version, "discard")), version)
    assert discarded["deviations"] == []
    assert api.scalar("SELECT count(*) FROM deviation") == 0
    assert "deviation_requested" in events(discarded)


def test_a_copy_takes_the_requests_product_type_and_keeps_an_inactive_raw_material(
    api: Api, rm: dict[str, str]
) -> None:
    source = draft(api, rm, num="KN-07", extra=[("S-007", "1")])
    status = {"rawMaterialStatusCode": "inactive"}
    ok(api.call("PUT", f"/v1/raw-materials/{rm['S-007']}/status", status, **SENIOR))
    body = {"formulaNum": "KN-10", "formulaName": "Kopia - Krem", "productTypeCode": "rinse_off"}
    copied = ok(step(api, source, "copy", body, OTHER), 201)
    [version] = copied["versions"]
    assert version["productTypeCode"] == "rinse_off"
    copied_lines = lines_of(composition(api, version["id"]))
    assert ("c", "S-007", "1", False) in copied_lines
    assert copied_lines == lines_of(composition(api, source))
