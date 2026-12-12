"""The formula sheet data of an approved version for a batch size (US-14 spec US1; FR-001 to FR-004;
BR-17, BR-20; SC-001)."""

from __future__ import annotations

from typing import Any

import pytest

from tests.api_support import Api
from tests.approval_support import HEAD, approve, draft, ok, step
from tests.formula_support import MARKETING, READER, TECH, catalogue, code_of
from tests.output_support import (
    after_rejection_and_lapse,
    approved,
    not_selected,
    short_of_100,
    variant,
    with_deviation,
)

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


def sheet(api: Api, version: str, size: str = "5000", who: dict[str, Any] = TECH) -> Any:
    return api.call("GET", f"/v1/formula-versions/{version}/formula-sheet?batchSizeGramQty={size}", **who)


def lines(found: dict[str, Any]) -> list[tuple[str, str, str, str, bool]]:
    return [
        (
            phase["phaseLetterCode"],
            line["rawMaterialCode"],
            line["lineSharePct"],
            line["massGramQty"],
            line["qsFlag"],
        )
        for phase in found["phases"]
        for line in phase["lines"]
    ]


def test_the_sheet_scales_the_approved_version_to_5_kg(api: Api, rm: dict[str, str]) -> None:
    version = approved(api, rm, extra=[("S-007", "25")])
    found = ok(sheet(api, version))
    assert (found["formulaNum"], found["formulaName"], found["versionSeqNum"]) == (
        "KN-08",
        "Krem nawilżający",
        1,
    )
    assert (found["productTypeCode"], found["batchSizeGramQty"]) == ("leave_on", "5000")
    assert lines(found) == [
        ("a", "S-001", "70", "3500", True),  # water q.s. with its computed share
        ("b", "S-002", "5", "250", False),
        ("c", "S-007", "25", "1250", False),
    ]
    assert (found["totalSharePct"], found["totalMassGramQty"]) == ("100", "5000")
    assert found["supersededBy"] is None
    assert found["deviations"] == []
    assert found["approvedBy"]["userName"] == "senior-1"
    assert found["approvalTs"]
    assert [p["phaseDesc"] for p in found["phases"]] == ["wodna", "olejowa", "chłodzenia (cool-down)"]
    assert found["phases"][2]["lines"][0]["inciNames"] == ["Cetearyl Alcohol"]


@pytest.mark.parametrize(
    ("size", "masses", "total"),
    [
        ("1", ["0.7", "0.1", "0.3"], "1.1"),  # 0.05 g and 0.25 g round half up to 0.1 g
        ("10000", ["7000", "500", "2500"], "10000"),
        ("10000.1", ["7000", "500", "2500"], "10000"),  # above 10 kg: 1 g
        ("250000", ["175000", "12500", "62500"], "250000"),
        ("1000000", ["700000", "50000", "250000"], "1000000"),
    ],
)
def test_masses_follow_the_rounding_of_br_17(
    api: Api, rm: dict[str, str], size: str, masses: list[str], total: str
) -> None:
    version = approved(api, rm, extra=[("S-007", "25")])
    found = ok(sheet(api, version, size))
    assert [line[3] for line in lines(found)] == masses
    assert found["totalMassGramQty"] == total


def test_a_superseded_version_names_the_version_that_replaced_it(api: Api, rm: dict[str, str]) -> None:
    v1 = approved(api, rm)
    v2 = variant(api, v1)
    ok(step(api, v2, "submit"))
    ok(approve(api, v2))
    old = ok(sheet(api, v1))
    assert old["supersededBy"]["versionSeqNum"] == 2
    assert old["supersededBy"]["approvalTs"]
    assert ok(sheet(api, v2))["supersededBy"] is None


def test_the_accepted_deviation_is_listed(api: Api, rm: dict[str, str]) -> None:
    version = with_deviation(api, rm)
    found = ok(sheet(api, version))
    assert [
        (d["inciName"], d["ingredientTotalSharePct"], d["decidedBy"]["userName"]) for d in found["deviations"]
    ] == [("Phenoxyethanol", "0.9", HEAD["subject"])]
    assert found["deviations"][0]["decisionTs"]


def test_a_total_within_the_tolerance_is_answered_as_it_is(api: Api, rm: dict[str, str]) -> None:
    found = ok(sheet(api, short_of_100(api, rm)))
    assert found["totalSharePct"] == "99.99"


def test_a_version_that_is_not_approved_is_refused(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm)
    refused = sheet(api, version)
    assert (refused.status_code, code_of(refused)) == (409, "version-not-approved")
    ok(step(api, version, "submit"))
    assert code_of(sheet(api, version)) == "version-not-approved"


def test_an_unknown_or_discarded_version_is_not_found(api: Api, rm: dict[str, str]) -> None:
    assert sheet(api, "00000000-0000-4000-8000-000000000000").status_code == 404
    version = draft(api, rm)
    ok(step(api, version, "discard"))
    assert sheet(api, version).status_code == 404


def test_marketing_never_reads_a_sheet(api: Api, rm: dict[str, str]) -> None:
    version = approved(api, rm)
    assert sheet(api, version, who=MARKETING).status_code == 403
    assert sheet(api, version, who=READER).status_code == 200


@pytest.mark.parametrize(
    ("size", "code"),
    [
        ("0.9", "batch-size-below-minimum"),
        ("1000000.1", "batch-size-above-maximum"),
        ("12.34", "batch-size-format"),
        ("5kg", "batch-size-format"),
    ],
)
def test_an_invalid_batch_size_names_the_vectors_code(
    api: Api, rm: dict[str, str], size: str, code: str
) -> None:
    version = approved(api, rm)
    refused = sheet(api, version, size)
    assert refused.status_code == 422
    assert code_of(refused) == code
    assert refused.json()["errors"][0]["pointer"] == "/batchSizeGramQty"


def test_a_rejected_or_lapsed_request_is_not_listed(api: Api, rm: dict[str, str]) -> None:
    found = ok(sheet(api, after_rejection_and_lapse(api, rm)))
    assert [(d["inciName"], d["ingredientTotalSharePct"]) for d in found["deviations"]] == [
        ("Phenoxyethanol", "0.95")
    ]


def test_a_not_selected_variant_is_refused(api: Api, rm: dict[str, str]) -> None:
    refused = sheet(api, not_selected(api, rm))
    assert (refused.status_code, code_of(refused)) == (409, "version-not-approved")
