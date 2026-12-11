"""The client of report-service (US-14 research R2, R9): create a recipe card, read its report,
download its file, each through `upstream.client("report_service")` with formula-maker's own
client credentials (GR-AUTH-001, GR-AUTH-007).

Every failure becomes a `ReportServiceError` that says whether it was a timeout or a busy service
(the export answers 504) or anything else (502); its reason is for the log, never for the caller.
The service takes the client through the dependency `recipe_cards`, which tests and gate 3 replace.
"""

from __future__ import annotations

from typing import Annotated, Protocol

import httpx2
from fastapi import Depends

from app.core import upstream
from app.core.adapters import SourceRejected, parse_source
from app.core.oidc_client import TokenError
from app.core.upstream import UpstreamError
from app.integrations.report_service.records import RecipeCardInput, Report

NAME = "report_service"
PDF = "application/pdf"


class ReportServiceError(Exception):
    """report-service did not deliver: `timed_out` and `busy` answer 504, anything else 502."""

    def __init__(
        self, reason: str, *, status: int | None = None, timed_out: bool = False, busy: bool = False
    ) -> None:
        super().__init__(reason)
        self.reason = reason
        self.status = status
        self.timed_out = timed_out
        self.busy = busy


class RecipeCards(Protocol):
    """What the export needs of report-service; the client below, or a fake in tests."""

    def create_recipe_card(self, card: RecipeCardInput) -> Report: ...

    def get_report(self, report_id: str) -> Report: ...

    def download(self, report_id: str) -> bytes: ...


class ReportServiceClient:
    def __init__(self, transport: httpx2.BaseTransport | None = None) -> None:
        self.transport = transport

    def create_recipe_card(self, card: RecipeCardInput) -> Report:
        response = self.call("POST", "/v1/recipe-cards", json=card.model_dump(mode="json", by_alias=True))
        if response.status_code != 202:
            raise refusal("create", response)
        return report_of(response)

    def get_report(self, report_id: str) -> Report:
        response = self.call("GET", f"/v1/reports/{report_id}")
        if response.status_code != 200:
            raise refusal("read", response)
        return report_of(response)

    def download(self, report_id: str) -> bytes:
        response = self.call("GET", f"/v1/reports/{report_id}/file")
        if response.status_code != 200:
            raise refusal("download", response)
        if response.headers.get("content-type", "").split(";")[
            0
        ].strip() != PDF or not response.content.startswith(b"%PDF"):
            raise ReportServiceError("download: the file is not a PDF", status=200)
        return response.content

    def call(self, method: str, path: str, json: object | None = None) -> httpx2.Response:
        try:
            with upstream.client(NAME, transport=self.transport) as client:
                return client.request(method, path, json=json)
        except httpx2.TimeoutException as exc:
            raise ReportServiceError(f"{method} {path}: timed out", timed_out=True) from exc
        except httpx2.HTTPError as exc:
            raise ReportServiceError(f"{method} {path}: {type(exc).__name__}") from exc
        except TokenError as exc:
            raise ReportServiceError(f"{method} {path}: no token ({exc.error})") from exc
        except UpstreamError as exc:
            raise ReportServiceError(f"{method} {path}: {exc}") from exc


def refusal(step: str, response: httpx2.Response) -> ReportServiceError:
    """A status report-service's contract gives for the step, other than its success."""
    status = response.status_code
    return ReportServiceError(f"{step}: report-service answered {status}", status=status, busy=status == 429)


def report_of(response: httpx2.Response) -> Report:
    try:
        return parse_source(NAME, Report, response.json())
    except (SourceRejected, ValueError) as exc:
        raise ReportServiceError(
            "the report is not of report-service's shape", status=response.status_code
        ) from exc


def recipe_cards() -> RecipeCards:
    """The dependency the export takes; tests and gate 3 override it."""
    return ReportServiceClient()


Cards = Annotated[RecipeCards, Depends(recipe_cards)]
