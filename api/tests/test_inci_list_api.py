"""The marketing INCI list of an approved version (US-14 spec US3; FR-011, FR-003; BR-19; SC-005)."""

from __future__ import annotations

from decimal import Decimal
from typing import Any

import pytest

from tests.api_support import Api
from tests.approval_support import approve, draft, ok, step
from tests.formula_support import MARKETING, READER, TECH, catalogue, code_of, composition
from tests.output_support import approved, not_selected, variant

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


def inci(api: Api, version: str, who: dict[str, Any] = MARKETING) -> Any:
    return api.call("GET", f"/v1/formula-versions/{version}/inci-list", **who)


def test_marketing_reads_the_names_by_total_with_water_and_one_ingredient_once(
    api: Api, rm: dict[str, str]
) -> None:
    # Glycerin from two raw materials (S-002 5 % in phase B, S-003 7 % in phase C) counts once, at 12 %.
    version = approved(api, rm, extra=[("S-003", "7"), ("S-007", "12"), ("S-004", "0.5")])
    found = ok(inci(api, version))
    assert found == {
        "formulaVersionId": version,
        "inciNames": ["Aqua", "Cetearyl Alcohol", "Glycerin", "Phenoxyethanol"],
    }


def test_equal_totals_stand_in_alphabetical_order(api: Api, rm: dict[str, str]) -> None:
    version = approved(api, rm, extra=[("S-007", "5"), ("S-004", "0.5")])
    assert ok(inci(api, version))["inciNames"] == ["Aqua", "Cetearyl Alcohol", "Glycerin", "Phenoxyethanol"]


def test_a_superseded_version_has_its_list(api: Api, rm: dict[str, str]) -> None:
    v1 = approved(api, rm)
    v2 = variant(api, v1)
    ok(step(api, v2, "submit"))
    ok(approve(api, v2))
    assert ok(inci(api, v1))["inciNames"] == ["Aqua", "Glycerin"]


def test_a_version_that_is_not_approved_is_refused_to_everyone(api: Api, rm: dict[str, str]) -> None:
    version = draft(api, rm)
    for who in (MARKETING, TECH):
        refused = inci(api, version, who)
        assert (refused.status_code, code_of(refused)) == (409, "version-not-approved")
    ok(step(api, version, "discard"))
    assert inci(api, version).status_code == 404


def test_every_role_reads_the_same_list(api: Api, rm: dict[str, str]) -> None:
    version = approved(api, rm, extra=[("S-007", "12")])
    lists = [ok(inci(api, version, who))["inciNames"] for who in (MARKETING, TECH, READER)]
    assert lists[0] == lists[1] == lists[2]


def test_the_list_follows_the_ingredient_totals_of_the_limit_check(api: Api, rm: dict[str, str]) -> None:
    """SC-005: the order agrees with the composition's ingredient totals."""
    version = approved(api, rm, extra=[("S-003", "3"), ("S-007", "20"), ("S-004", "0.7")])
    checks = composition(api, version)["checks"]
    by_total = sorted(
        checks, key=lambda c: (-Decimal(c["ingredientTotalSharePct"]), c["inciName"].casefold())
    )
    assert ok(inci(api, version))["inciNames"] == [c["inciName"] for c in by_total]


def test_a_not_selected_variant_has_no_list(api: Api, rm: dict[str, str]) -> None:
    refused = inci(api, not_selected(api, rm))
    assert (refused.status_code, code_of(refused)) == (409, "version-not-approved")
