"""The PDF export of the formula sheet through report-service (US-14 spec US2; FR-005 to FR-010,
FR-015; P5, P6; research R3, R7 to R10; SC-002 to SC-004)."""

from __future__ import annotations

import logging
from typing import Any

import pytest
from sqlalchemy import func, select, table

from app.integrations.report_service.client import ReportServiceError
from tests.api_support import TABLES, Api
from tests.approval_support import approve, draft, ok, step
from tests.formula_support import MARKETING, READER, TECH, catalogue, code_of
from tests.output_support import (
    PDF,
    FakeCards,
    after_rejection_and_lapse,
    approved,
    cards,
    not_selected,
    short_of_100,
    variant,
    with_deviation,
)

__all__ = ["cards"]  # the fixture

pytestmark = pytest.mark.db


@pytest.fixture
def rm(api: Api) -> dict[str, str]:
    return catalogue(api)


def export(api: Api, version: str, size: Any = "5000", who: dict[str, Any] = TECH) -> Any:
    return api.call(
        "POST", f"/v1/formula-versions/{version}/formula-sheet/export", {"batchSizeGramQty": size}, **who
    )


def test_the_export_answers_the_pdf_report_service_rendered(
    api: Api, rm: dict[str, str], cards: FakeCards
) -> None:
    version = approved(api, rm)
    answered = export(api, version)
    assert answered.status_code == 200, answered.text
    assert answered.headers["content-type"] == "application/pdf"
    assert answered.content == PDF
    assert answered.headers["content-disposition"] == "attachment; filename*=UTF-8''KN-08-v1-5000g.pdf"
    assert cards.reads == 2  # queued, then available
    assert cards.clock.slept == [0.5, 0.5]


def test_the_card_carries_the_sheet(api: Api, rm: dict[str, str], cards: FakeCards) -> None:
    v1 = approved(api, rm, extra=[("S-007", "25")])
    v2 = variant(api, v1)
    ok(step(api, v2, "submit"))
    ok(approve(api, v2))
    assert export(api, v1, "5000").status_code == 200
    card = cards.cards[0].model_dump(mode="json", by_alias=True)
    approved_on = card.pop("approvedAt")
    superseded = card.pop("supersededBy")
    assert approved_on.count("-") == 2
    assert superseded.startswith("v2 z ")
    assert card == {
        "code": "KN-08",
        "name": "Krem nawilżający",
        "version": "1",
        "productType": "leave_on",
        "batchSize": {"value": "5", "unit": "kg"},
        "phases": [
            {
                "phase": "A",
                "name": "wodna",
                "items": [
                    {
                        "inci": "Aqua",
                        "tradeName": card["phases"][0]["items"][0]["tradeName"],
                        "percent": "70",
                        "massGrams": "3500",
                        "rawMaterialCode": "S-001",
                    }
                ],
            },
            {
                "phase": "B",
                "name": "olejowa",
                "items": [
                    {
                        "inci": "Glycerin",
                        "tradeName": card["phases"][1]["items"][0]["tradeName"],
                        "percent": "5",
                        "massGrams": "250",
                        "rawMaterialCode": "S-002",
                    }
                ],
            },
            {
                "phase": "C",
                "name": "chłodzenia (cool-down)",
                "items": [
                    {
                        "inci": "Cetearyl Alcohol",
                        "tradeName": card["phases"][2]["items"][0]["tradeName"],
                        "percent": "25",
                        "massGrams": "1250",
                        "rawMaterialCode": "S-007",
                    }
                ],
            },
        ],
        "allergens": [],
        "approverName": "senior-1",
        "deviations": None,
    }


def test_an_accepted_deviation_is_printed_with_the_limit_applied(
    api: Api, rm: dict[str, str], cards: FakeCards
) -> None:
    version = with_deviation(api, rm)
    assert export(api, version).status_code == 200
    deviations = cards.cards[0].deviations
    assert deviations is not None
    assert [d.subject for d in deviations] == ["Phenoxyethanol"]
    description = deviations[0].description
    assert description.startswith(
        "Udział łączny 0,9 % w/w powyżej limitu wewnętrznego 0,8 %; zaakceptował(a) "
    )
    assert "head-1" in description


@pytest.mark.parametrize(
    ("size", "code"),
    [
        ("0.5", "export-batch-size-format"),
        ("5000.0", "export-batch-size-format"),
        (5000, "export-batch-size-format"),
        ("0", "batch-size-below-minimum"),
        ("1000001", "batch-size-above-maximum"),
    ],
)
def test_an_invalid_batch_size_is_refused_before_report_service(
    api: Api, rm: dict[str, str], cards: FakeCards, size: Any, code: str
) -> None:
    version = approved(api, rm)
    refused = export(api, version, size)
    assert (refused.status_code, code_of(refused)) == (422, code)
    assert refused.json()["errors"][0]["pointer"] == "/batchSizeGramQty"
    assert cards.cards == []


def test_a_line_of_zero_grams_is_refused_naming_the_raw_material(
    api: Api, rm: dict[str, str], cards: FakeCards
) -> None:
    version = approved(api, rm, extra=[("S-007", "1")])
    refused = export(api, version, "1")
    assert (refused.status_code, code_of(refused)) == (409, "batch-mass-zero")
    assert "S-007" in refused.json()["detail"]
    assert cards.cards == []
    assert export(api, version, "5").status_code == 200


def test_a_total_that_is_not_exactly_100_is_refused_with_the_total(
    api: Api, rm: dict[str, str], cards: FakeCards
) -> None:
    version = short_of_100(api, rm)
    refused = export(api, version)
    assert (refused.status_code, code_of(refused)) == (409, "sheet-total-not-exact")
    assert "99.99 %" in refused.json()["detail"]
    assert cards.cards == []


def test_a_failed_card_answers_502(
    api: Api, rm: dict[str, str], cards: FakeCards, caplog: pytest.LogCaptureFixture
) -> None:
    version = approved(api, rm)
    cards.states = ["generating", "failed"]
    with caplog.at_level(logging.WARNING):
        refused = export(api, version)
    assert refused.status_code == 502
    assert set(refused.json()) == {"type", "title", "status", "trace_id"}
    assert any(r.message == "formula_sheet_export_failed" for r in caplog.records)


def test_a_card_not_ready_within_the_wait_answers_504(api: Api, rm: dict[str, str], cards: FakeCards) -> None:
    version = approved(api, rm)
    cards.states = ["generating"]
    refused = export(api, version)
    assert refused.status_code == 504
    assert set(refused.json()) == {"type", "title", "status", "trace_id"}
    clock = cards.clock
    assert sum(clock.slept) == pytest.approx(60)  # the default export wait
    assert clock.slept[:10] == [0.5] * 10
    assert set(clock.slept[10:-1]) == {2.0}


def test_the_wait_is_a_setting(
    api: Api, rm: dict[str, str], cards: FakeCards, monkeypatch: pytest.MonkeyPatch
) -> None:
    from app.core.settings import get_settings

    monkeypatch.setenv("REPORT_SERVICE_EXPORT_WAIT_SECONDS", "3")
    get_settings.cache_clear()
    try:
        version = approved(api, rm)
        cards.states = ["queued"]
        assert export(api, version).status_code == 504
        assert sum(cards.clock.slept) == pytest.approx(3)
    finally:
        get_settings.cache_clear()


@pytest.mark.parametrize(
    ("error", "status"),
    [
        (ReportServiceError("refused", status=422), 502),
        (ReportServiceError("no token", status=None), 502),
        (ReportServiceError("down"), 502),
        (ReportServiceError("busy", status=429, busy=True), 504),
        (ReportServiceError("slow", timed_out=True), 504),
    ],
)
def test_a_refused_or_unreachable_report_service(
    api: Api, rm: dict[str, str], cards: FakeCards, error: ReportServiceError, status: int
) -> None:
    version = approved(api, rm)
    cards.on_create = error
    assert export(api, version).status_code == status


def test_a_busy_report_service_is_asked_again_while_the_card_renders(
    api: Api, rm: dict[str, str], cards: FakeCards
) -> None:
    version = approved(api, rm)
    cards.on_read = lambda n: ReportServiceError("busy", status=429, busy=True) if n == 1 else None
    cards.states = ["queued", "available"]
    assert export(api, version).status_code == 200


def test_a_file_that_cannot_be_read_answers_502(api: Api, rm: dict[str, str], cards: FakeCards) -> None:
    version = approved(api, rm)
    cards.on_download = ReportServiceError("download: the file is not a PDF", status=200)
    assert export(api, version).status_code == 502


def test_only_approved_versions_and_readers_export(api: Api, rm: dict[str, str], cards: FakeCards) -> None:
    version = draft(api, rm)
    assert code_of(export(api, version)) == "version-not-approved"
    done = approved(api, rm, num="KN-09")
    assert export(api, done, who=MARKETING).status_code == 403
    assert export(api, done, who=READER).status_code == 200
    assert export(api, "00000000-0000-4000-8000-000000000000").status_code == 404
    assert len(cards.cards) == 1


def test_an_export_stores_nothing(api: Api, rm: dict[str, str], cards: FakeCards) -> None:
    version = approved(api, rm)
    tables = [name.strip() for name in TABLES.split(",")]

    def counts() -> dict[str, int]:
        with api.engine.connect() as connection:
            return {
                name: int(connection.execute(select(func.count()).select_from(table(name))).scalar_one())
                for name in [*tables, "user_account"]
            }

    before = counts()
    for size in ("1000", "5000", "250000"):
        ok_answer = export(api, version, size)
        assert ok_answer.status_code == 200
    cards.states = ["failed"]
    assert export(api, version).status_code == 502
    assert counts() == before


def test_only_the_accepted_deviation_reaches_the_card(api: Api, rm: dict[str, str], cards: FakeCards) -> None:
    assert export(api, after_rejection_and_lapse(api, rm)).status_code == 200
    deviations = cards.cards[0].deviations
    assert deviations is not None
    assert len(deviations) == 1
    assert deviations[0].description.startswith("Udział łączny 0,95 % w/w")


def test_a_not_selected_variant_is_not_exported(api: Api, rm: dict[str, str], cards: FakeCards) -> None:
    assert code_of(export(api, not_selected(api, rm))) == "version-not-approved"
    assert cards.cards == []
