"""The client of report-service over httpx2.MockTransport, in report-service's contract 0.5.0 shapes
(US-14 research R2, R12): the upstream entry of `contracts/upstreams.yaml`, its paths, the token for
its audience, and every answer the export maps to 502 or 504."""

from __future__ import annotations

import asyncio
import json
from collections.abc import Callable, Iterator

import httpx2
import pytest

from app.core import oidc_client, upstream
from app.core.settings import get_settings
from app.integrations.report_service.client import ReportServiceClient, ReportServiceError
from app.integrations.report_service.records import BatchSize, Phase, PhaseItem, RecipeCardInput
from tests.oidc_issuer import Issuer

BASE = "https://report-service.example.com"
REPORT_ID = "3f1d2c4b-5a69-4f70-8e9d-0a1b2c3d4e5f"


def report(status: str = "queued", **extra: object) -> dict[str, object]:
    return {
        "id": REPORT_ID,
        "reportTypeCode": "recipe_card",
        "formatCode": "pdf",
        "templateVersionNum": "2",
        "acceptanceTs": "2026-12-11T10:00:00Z",
        "reportStatusCode": status,
        "generationTs": None,
        "expiryTs": None,
        "pageCnt": None,
        "fileName": "KN-07-v3.pdf",
        "errorCode": None,
        **extra,
    }


CARD = RecipeCardInput(
    code="KN-07",
    name="Krem nawilżający",
    version="3",
    product_type="leave_on",
    approved_at="2026-12-05",
    batch_size=BatchSize(value="5"),
    phases=[
        Phase(
            phase="a",
            name="Faza wodna",
            items=[
                PhaseItem(
                    inci="Aqua",
                    trade_name="Woda",
                    percent="100",
                    mass_grams="5000.0",
                    raw_material_code="S-001",
                )
            ],
        )
    ],
    approver_name="Anna Nowak",
    superseded_by=None,
    deviations=None,
)


@pytest.fixture(autouse=True)
def configured(monkeypatch: pytest.MonkeyPatch) -> Iterator[Issuer]:
    monkeypatch.setenv("UPSTREAMS_FILE", "")
    monkeypatch.setenv("REPORT_SERVICE_URL", BASE)
    get_settings.cache_clear()
    upstream.upstreams.cache_clear()
    issuer = Issuer()
    source = issuer.token_source(issuer.client("formula-maker", roles=["RecipeCard.Writer", "Report.Reader"]))
    monkeypatch.setattr(oidc_client, "token_source", lambda: source)
    yield issuer
    get_settings.cache_clear()
    upstream.upstreams.cache_clear()


def serving(
    answer: Callable[[httpx2.Request], httpx2.Response], seen: list[httpx2.Request]
) -> ReportServiceClient:
    def handler(request: httpx2.Request) -> httpx2.Response:
        seen.append(request)
        return answer(request)

    return ReportServiceClient(httpx2.MockTransport(handler))


def test_a_card_is_posted_with_a_token_for_report_services_audience(configured: Issuer) -> None:
    seen: list[httpx2.Request] = []
    client = serving(lambda _: httpx2.Response(202, json=report()), seen)
    found = client.create_recipe_card(CARD)
    assert found.id == REPORT_ID
    assert found.report_status_code == "queued"
    request = seen[0]
    assert (request.method, str(request.url)) == ("POST", f"{BASE}/v1/recipe-cards")
    body = json.loads(request.content)
    assert body["batchSize"] == {"value": "5", "unit": "kg"}
    assert body["allergens"] == []
    assert body["phases"][0]["items"][0] == {
        "inci": "Aqua",
        "tradeName": "Woda",
        "percent": "100",
        "massGrams": "5000.0",
        "rawMaterialCode": "S-001",
    }
    assert "allergenHeading" not in body
    token = request.headers["authorization"].removeprefix("Bearer ")
    caller = asyncio.run(configured.validator_for("api://report-service").validate(token))
    assert caller.roles == {"RecipeCard.Writer", "Report.Reader"}


def test_the_report_and_its_file_are_read() -> None:
    seen: list[httpx2.Request] = []

    def answer(request: httpx2.Request) -> httpx2.Response:
        if request.url.path.endswith("/file"):
            return httpx2.Response(200, content=b"%PDF-1.7\n%", headers={"content-type": "application/pdf"})
        return httpx2.Response(200, json=report("available", pageCnt=1))

    client = serving(answer, seen)
    assert client.get_report(REPORT_ID).report_status_code == "available"
    assert client.download(REPORT_ID).startswith(b"%PDF")
    assert [r.url.path for r in seen] == [f"/v1/reports/{REPORT_ID}", f"/v1/reports/{REPORT_ID}/file"]


@pytest.mark.parametrize(
    ("status", "busy"),
    [(422, False), (413, False), (401, False), (403, False), (500, False), (429, True)],
)
def test_a_refused_card_names_its_status(status: int, busy: bool) -> None:
    client = serving(lambda _: httpx2.Response(status, json={"status": status}), [])
    with pytest.raises(ReportServiceError) as raised:
        client.create_recipe_card(CARD)
    assert raised.value.status == status
    assert raised.value.busy is busy
    assert raised.value.timed_out is False


def test_an_answer_of_another_shape_is_rejected() -> None:
    client = serving(lambda _: httpx2.Response(202, json={**report(), "unexpected": 1}), [])
    with pytest.raises(ReportServiceError, match="shape"):
        client.create_recipe_card(CARD)


def test_a_file_that_is_not_a_pdf_is_rejected() -> None:
    client = serving(
        lambda _: httpx2.Response(200, content=b"<html>", headers={"content-type": "text/html"}), []
    )
    with pytest.raises(ReportServiceError, match="not a PDF"):
        client.download(REPORT_ID)


def test_a_timeout_and_a_transport_error_are_told_apart() -> None:
    def timeout(request: httpx2.Request) -> httpx2.Response:
        raise httpx2.ReadTimeout("slow", request=request)

    def refused(request: httpx2.Request) -> httpx2.Response:
        raise httpx2.ConnectError("refused", request=request)

    with pytest.raises(ReportServiceError) as slow:
        serving(timeout, []).get_report(REPORT_ID)
    assert slow.value.timed_out is True
    with pytest.raises(ReportServiceError) as down:
        serving(refused, []).get_report(REPORT_ID)
    assert down.value.timed_out is False
    assert down.value.busy is False


def test_a_missing_address_is_a_failure_of_the_upstream(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.delenv("REPORT_SERVICE_URL")
    with pytest.raises(ReportServiceError, match="REPORT_SERVICE_URL"):
        serving(lambda _: httpx2.Response(202, json=report()), []).create_recipe_card(CARD)
