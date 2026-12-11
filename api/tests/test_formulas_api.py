"""Formulas, versions and variants: create, list, read, the marketing view and variants (US-12 spec
US1, US3, US4; FR-001, FR-002, FR-012 to FR-015, FR-017).

Versions in states that later stories' operations write (approved, superseded, submitted,
discarded) and their deviations and acknowledgements are placed straight into the database.
"""

from __future__ import annotations

import uuid
from concurrent.futures import ThreadPoolExecutor
from typing import Any

import pytest

from tests.api_support import Api
from tests.approval_support import approve, draft, ok, step
from tests.formula_support import (
    MARKETING,
    READER,
    TECH,
    add,
    catalogue,
    code_of,
    composition,
    create,
    execute,
    line,
    lines_of,
)

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


def rm_key(api: Api, code: str) -> int:
    return int(api.scalar("SELECT raw_material_key FROM raw_material WHERE raw_material_code = :c", c=code))


def formula_uid(api: Api, num: str) -> str:
    return str(api.scalar("SELECT formula_uid FROM formula WHERE formula_num = :n", n=num))


def version_uid(api: Api, num: str, number: int, letter: str) -> str:
    return str(
        api.scalar(
            "SELECT formula_version_uid FROM formula_version v JOIN formula f USING (formula_key) "
            "WHERE f.formula_num = :n AND v.version_seq_num = :s AND v.variant_letter_code = :l",
            n=num,
            s=number,
            l=letter,
        )
    )


def variant(api: Api, num: str, source: str, who: dict[str, Any] = TECH) -> Any:
    return api.call(
        "POST", f"/v1/formulas/{formula_uid(api, num)}/variants", {"sourceFormulaVersionId": source}, **who
    )


def in_force(api: Api, num: str = "KN-07", lines: list[tuple[int, str | None]] | None = None) -> str:
    """A formula with v1 approved (by System), its uid."""
    api.approved_version(num, "leave_on", lines or [])
    return version_uid(api, num, 1, "A")


# ---------------------------------------------------------------------- US1: create a formula


def test_a_new_formula_is_draft_v1_a_of_its_creator(api: Api, rm: dict[str, str]) -> None:
    created = create(api)
    assert {k: created[k] for k in ("formulaNum", "formulaName", "formulaStatusCode", "copiedFrom")} == {
        "formulaNum": "KN-08",
        "formulaName": "Krem nawilżający",
        "formulaStatusCode": "in_use",
        "copiedFrom": None,
    }
    [version] = created["versions"]
    author = version["author"]
    assert author["userName"] == "tech-1"
    assert {
        k: version[k]
        for k in (
            "versionSeqNum",
            "variantLetterCode",
            "versionStatusCode",
            "productTypeCode",
            "approvedBy",
            "approvalTs",
            "notCompliantFlag",
            "editors",
            "deviations",
            "acknowledgements",
            "sourceFormulaVersionId",
        )
    } == {
        "versionSeqNum": 1,
        "variantLetterCode": "A",
        "versionStatusCode": "draft",
        "productTypeCode": "leave_on",
        "approvedBy": None,
        "approvalTs": None,
        "notCompliantFlag": False,
        "editors": [author],
        "deviations": [],
        "acknowledgements": [],
        "sourceFormulaVersionId": None,
    }
    [event] = version["history"]
    assert (event["versionEventTypeCode"], event["performedBy"], event["relatedFormulaVersion"]) == (
        "created",
        author,
        None,
    )


def test_a_number_is_never_reused(api: Api, rm: dict[str, str]) -> None:
    create(api, "KN-08")
    taken = api.call(
        "POST",
        "/v1/formulas",
        {"formulaNum": "KN-08", "formulaName": "x", "productTypeCode": "leave_on"},
        **TECH,
    )
    assert (taken.status_code, code_of(taken)) == (409, "formula-number-taken")
    api.formula("TS-1", [(1, "A", "discarded", [])])
    execute(api, "UPDATE formula SET formula_status_code = 'discarded' WHERE formula_num = 'TS-1'")
    reserved = api.call(
        "POST",
        "/v1/formulas",
        {"formulaNum": "TS-1", "formulaName": "x", "productTypeCode": "leave_on"},
        **TECH,
    )
    assert (reserved.status_code, code_of(reserved)) == (409, "formula-number-taken")


def test_a_name_is_trimmed_and_never_blank(api: Api) -> None:
    blank = api.call(
        "POST",
        "/v1/formulas",
        {"formulaNum": "KN-09", "formulaName": "  ", "productTypeCode": "leave_on"},
        **TECH,
    )
    assert blank.status_code == 422
    assert blank.json()["errors"][0] == {
        **blank.json()["errors"][0],
        "pointer": "/formulaName",
        "code": "formula-name-blank",
    }
    lower = api.call(
        "POST",
        "/v1/formulas",
        {"formulaNum": "kn-09", "formulaName": "x", "productTypeCode": "leave_on"},
        **TECH,
    )
    assert lower.status_code == 422
    trimmed = api.call(
        "POST",
        "/v1/formulas",
        {"formulaNum": "KN-09", "formulaName": " Serum ", "productTypeCode": "rinse_off"},
        **TECH,
    )
    assert trimmed.json()["formulaName"] == "Serum"


def test_two_formulas_with_one_number_at_once(api: Api) -> None:
    body = {"formulaNum": "KN-10", "formulaName": "x", "productTypeCode": "leave_on"}
    with ThreadPoolExecutor(max_workers=2) as pool:
        statuses = sorted(
            pool.map(lambda _: api.call("POST", "/v1/formulas", body, **TECH).status_code, range(2))
        )
    assert statuses == [201, 409]


def test_creating_needs_the_author_role(api: Api) -> None:
    body = {"formulaNum": "KN-11", "formulaName": "x", "productTypeCode": "leave_on"}
    assert api.call("POST", "/v1/formulas", body, **READER).status_code == 403


# ---------------------------------------------------------------------- US3: variants


def test_a_variant_copies_the_version_in_force(api: Api, rm: dict[str, str]) -> None:
    source = in_force(api, lines=[(rm_key(api, "S-002"), "5"), (rm_key(api, "S-001"), None)])
    response = variant(api, "KN-07", source)
    assert response.status_code == 201, response.text
    found = response.json()
    assert (found["versionSeqNum"], found["variantLetterCode"], found["versionStatusCode"]) == (
        2,
        "A",
        "draft",
    )
    assert (found["productTypeCode"], found["sourceFormulaVersionId"], found["author"]["userName"]) == (
        "leave_on",
        source,
        "tech-1",
    )
    assert (found["editors"], found["deviations"], found["acknowledgements"], found["approvedBy"]) == (
        [found["author"]],
        [],
        [],
        None,
    )
    [event] = found["history"]
    assert event["versionEventTypeCode"] == "created"
    assert event["relatedFormulaVersion"] == {"id": source, "formulaNum": "KN-07", "versionName": "v1"}
    assert lines_of(composition(api, found["id"])) == [
        ("a", "S-002", "5", False),
        ("a", "S-001", "95", True),
    ]


def test_a_variant_comes_from_the_version_in_force_while_there_is_one(api: Api, rm: dict[str, str]) -> None:
    source = in_force(api)
    first = variant(api, "KN-07", source).json()
    open_source = variant(api, "KN-07", first["id"])
    assert (open_source.status_code, code_of(open_source)) == (409, "variant-source-invalid")
    second = variant(api, "KN-07", source).json()
    assert (second["versionSeqNum"], second["variantLetterCode"]) == (2, "B")


def test_without_a_version_in_force_a_variant_comes_from_an_open_one(api: Api, rm: dict[str, str]) -> None:
    created = create(api)
    v1a = created["versions"][0]["id"]
    add(api, v1a, line("b", rm["S-007"], "3"))
    v1b = variant(api, "KN-08", v1a).json()
    assert (v1b["versionSeqNum"], v1b["variantLetterCode"]) == (1, "B")
    v1c = variant(api, "KN-08", v1b["id"]).json()
    assert v1c["variantLetterCode"] == "C"
    assert lines_of(composition(api, v1c["id"])) == [("b", "S-007", "3", False)]


def test_letters_are_never_reused_and_end_at_z(api: Api, rm: dict[str, str]) -> None:
    v1a = create(api)["versions"][0]["id"]
    v1b = variant(api, "KN-08", v1a).json()["id"]
    execute(
        api,
        "UPDATE formula_version SET version_status_code = 'discarded' WHERE formula_version_uid = :u",
        u=v1b,
    )
    assert variant(api, "KN-08", v1a).json()["variantLetterCode"] == "C"
    execute(api, "UPDATE formula_version SET variant_letter_code = 'Z' WHERE formula_version_uid = :u", u=v1b)
    past_z = variant(api, "KN-08", v1a)
    assert (past_z.status_code, code_of(past_z)) == (409, "variant-letters-used")


def test_other_sources_are_refused(api: Api, rm: dict[str, str]) -> None:
    source = in_force(api)
    execute(
        api,
        "UPDATE formula_version SET version_status_code = 'superseded' WHERE formula_version_uid = :u",
        u=source,
    )
    other = create(api, "KN-09")["versions"][0]["id"]
    for bad in (source, other, str(uuid.uuid4())):
        response = variant(api, "KN-07", bad)
        assert (response.status_code, code_of(response)) == (409, "variant-source-invalid")
    unknown = api.call(
        "POST", f"/v1/formulas/{uuid.uuid4()}/variants", {"sourceFormulaVersionId": source}, **TECH
    )
    assert (unknown.status_code, code_of(unknown)) == (404, "formula-not-found")


# ---------------------------------------------------------------------- US4: the list and the reads


def deviation(api: Api, version: str, inci: str, status: str = "requested") -> None:
    execute(
        api,
        "INSERT INTO deviation (formula_version_key, ingredient_key, deviation_status_code, ingredient_total_share_pct, "
        "justification_desc, requested_by_user_account_key, request_ts, audit_create_by_user_account_key, "
        "audit_update_by_user_account_key) SELECT formula_version_key, (SELECT ingredient_key FROM ingredient "
        "WHERE inci_name = :inci), :status, 0.9, 'potrzebne', 1, now(), 1, 1 FROM formula_version "
        "WHERE formula_version_uid = :u",
        u=version,
        inci=inci,
        status=status,
    )


def test_the_list_shows_the_version_in_force_and_the_open_variants(api: Api, rm: dict[str, str]) -> None:
    source = in_force(api)
    variant(api, "KN-07", source)
    second = variant(api, "KN-07", source).json()["id"]
    execute(
        api,
        "UPDATE formula_version SET version_status_code = 'submitted' WHERE formula_version_uid = :u",
        u=second,
    )
    deviation(api, second, "Phenoxyethanol")
    create(api, "KN-08", product_type="rinse_off")
    found = {row["formulaNum"]: row for row in api.call("GET", "/v1/formulas", **READER).json()}
    kn07, kn08 = found["KN-07"], found["KN-08"]
    assert kn07["current"]["versionSeqNum"] == 1
    assert kn07["current"]["notCompliantFlag"] is False
    assert kn07["inProgress"] == {
        "versionSeqNum": 2,
        "variantLetterCode": None,
        "count": 2,
        "versionStatusCode": "submitted",
        "workStates": ["deviation", "submitted", "draft"],
    }
    assert (kn07["author"], kn07["deviationPending"], kn07["productTypeCode"]) == ("tech-1", True, "leave_on")
    assert kn08["current"] is None
    assert kn08["inProgress"] == {
        "versionSeqNum": 1,
        "variantLetterCode": "A",
        "count": 1,
        "versionStatusCode": "draft",
        "workStates": ["draft"],
    }
    assert (kn08["productTypeCode"], kn08["deviationPending"]) == ("rinse_off", False)


def test_a_discarded_formula_leaves_every_screen(api: Api, rm: dict[str, str]) -> None:
    created = create(api, "KN-08")
    execute(api, "UPDATE formula SET formula_status_code = 'discarded' WHERE formula_num = 'KN-08'")
    assert api.call("GET", "/v1/formulas", **READER).json() == []
    gone = api.call("GET", f"/v1/formulas/{created['id']}", **READER)
    assert (gone.status_code, code_of(gone)) == (404, "formula-not-found")


def test_the_version_in_force_is_flagged_after_a_lowered_limit(api: Api, rm: dict[str, str]) -> None:
    api.approved_version(
        "KN-07", "leave_on", [(rm_key(api, "S-002"), "18")], applied={"Glycerin": ("number", "20")}
    )
    [row] = api.call("GET", "/v1/formulas", **READER).json()
    assert row["current"]["notCompliantFlag"] is True
    formula = api.call("GET", f"/v1/formulas/{row['id']}", **READER).json()
    assert formula["versions"][0]["notCompliantFlag"] is True


def test_a_reader_sees_every_version_newest_first(api: Api, rm: dict[str, str]) -> None:
    source = in_force(api)
    variant(api, "KN-07", source)
    variant(api, "KN-07", source)
    formula = api.call("GET", f"/v1/formulas/{formula_uid(api, 'KN-07')}", **READER).json()
    assert [
        (v["versionSeqNum"], v["variantLetterCode"], v["versionStatusCode"]) for v in formula["versions"]
    ] == [
        (2, "B", "draft"),
        (2, "A", "draft"),
        (1, "A", "approved"),
    ]


def test_marketing_sees_only_approved_work(api: Api, rm: dict[str, str]) -> None:
    """Q9 and its note: no draft, letter, editor, deviation, acknowledgement or work history."""
    source = in_force(api)
    execute(
        api,
        "INSERT INTO version_event (formula_version_key, version_event_type_code, performed_by_user_account_key, "
        "event_ts, audit_create_by_user_account_key) SELECT formula_version_key, t, 1, now(), 1 "
        "FROM formula_version, (VALUES ('submitted'), ('approved')) AS e(t) WHERE formula_version_uid = :u",
        u=source,
    )
    execute(
        api,
        "INSERT INTO formula_version_editor (formula_version_key, user_account_key, first_edit_ts, "
        "audit_create_by_user_account_key, audit_update_by_user_account_key) SELECT formula_version_key, 1, "
        "now(), 1, 1 FROM formula_version WHERE formula_version_uid = :u",
        u=source,
    )
    execute(
        api,
        "INSERT INTO warning_acknowledgement (formula_version_key, ingredient_key, given_by_user_account_key, "
        "acknowledgement_ts, audit_create_by_user_account_key) SELECT formula_version_key, (SELECT ingredient_key "
        "FROM ingredient WHERE inci_name = 'Parfum'), 1, now(), 1 FROM formula_version WHERE formula_version_uid = :u",
        u=source,
    )
    deviation(api, source, "Phenoxyethanol", status="accepted")
    draft = variant(api, "KN-07", source).json()["id"]
    deviation(api, draft, "Phenoxyethanol")
    create(api, "KN-08")

    [row] = api.call("GET", "/v1/formulas", **MARKETING).json()
    assert row["formulaNum"] == "KN-07"
    assert (row["inProgress"], row["author"], row["deviationPending"]) == (None, None, False)
    assert row["current"]["versionSeqNum"] == 1
    assert row["lastChangeTs"] == row["current"]["approvalTs"]

    formula = api.call("GET", f"/v1/formulas/{row['id']}", **MARKETING).json()
    [version] = formula["versions"]
    assert version["versionStatusCode"] == "approved"
    assert {
        k: version[k]
        for k in (
            "variantLetterCode",
            "editors",
            "deviations",
            "acknowledgements",
            "discardedBy",
            "discardTs",
            "sourceFormulaVersionId",
        )
    } == {
        "variantLetterCode": None,
        "editors": [],
        "deviations": [],
        "acknowledgements": [],
        "discardedBy": None,
        "discardTs": None,
        "sourceFormulaVersionId": None,
    }
    assert [(e["versionEventTypeCode"], e["acknowledged"]) for e in version["history"]] == [("approved", [])]
    reader = api.call("GET", f"/v1/formulas/{row['id']}", **READER).json()
    assert len(reader["versions"]) == 2
    approved = reader["versions"][1]
    assert [e["versionEventTypeCode"] for e in approved["history"]] == ["submitted", "approved"]
    assert approved["history"][1]["acknowledged"] == ["Parfum"]
    assert [d["deviationStatusCode"] for d in approved["deviations"]] == ["accepted"]
    only_drafts = api.call("GET", f"/v1/formulas/{formula_uid(api, 'KN-08')}", **MARKETING)
    assert (only_drafts.status_code, code_of(only_drafts)) == (404, "formula-not-found")
    composition_read = api.call("GET", f"/v1/formula-versions/{source}/composition", **MARKETING)
    assert composition_read.status_code == 403


def test_marketing_never_receives_a_version_in_work(api: Api) -> None:
    """Q9 note, SC-004: approved and superseded versions only, whatever else the formula holds."""
    api.formula(
        "KN-20",
        [
            (1, "A", "superseded", []),
            (2, "B", "approved", []),
            (2, "A", "not_selected", []),
            (3, "A", "submitted", []),
            (3, "B", "discarded", []),
            (3, "C", "draft", []),
        ],
    )
    execute(
        api,
        "UPDATE formula_version SET approved_by_user_account_key = 1, approval_ts = now() "
        "WHERE version_status_code IN ('approved', 'superseded')",
    )
    [row] = api.call("GET", "/v1/formulas", **MARKETING).json()
    assert (row["current"]["versionSeqNum"], row["inProgress"], row["author"], row["deviationPending"]) == (
        2,
        None,
        None,
        False,
    )
    formula = api.call("GET", f"/v1/formulas/{row['id']}", **MARKETING).json()
    assert [
        (v["versionSeqNum"], v["variantLetterCode"], v["versionStatusCode"]) for v in formula["versions"]
    ] == [
        (2, None, "approved"),
        (1, None, "superseded"),
    ]
    assert all(v["editors"] == [] and v["history"] == [] for v in formula["versions"])
    reader = api.call("GET", f"/v1/formulas/{row['id']}", **READER).json()
    assert len(reader["versions"]) == 6


def test_a_variant_is_never_started_from_a_not_selected_or_a_discarded_variant(
    api: Api, rm: dict[str, str]
) -> None:
    """#98 R2-2 (US-12 spec US3 scenario 5), with the states US-13's steps write."""
    a = draft(api, rm)
    b = ok(variant(api, "KN-08", a), 201)["id"]
    c = ok(variant(api, "KN-08", a), 201)["id"]
    ok(step(api, c, "discard"))
    discarded = variant(api, "KN-08", c)
    assert (discarded.status_code, code_of(discarded)) == (409, "variant-source-invalid")
    ok(step(api, a, "submit"))
    ok(approve(api, a))
    not_selected = variant(api, "KN-08", b)
    assert (not_selected.status_code, code_of(not_selected)) == (409, "variant-source-invalid")
