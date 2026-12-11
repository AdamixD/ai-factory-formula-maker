"""The product's overrides for gate 3 (the managed `tests/contract/conftest.py` calls `apply`):
a fake of each upstream, never a real URL or secret (af-fastapi; US-14 research R12).

report-service makes every card available at once and answers a minimal PDF, so gate 3 exercises
`exportFormulaSheet` without the network.
"""

from __future__ import annotations

from fastapi import FastAPI

from app.integrations.report_service.client import RecipeCards, recipe_cards
from app.integrations.report_service.records import RecipeCardInput, Report

PDF = b"%PDF-1.7\n% gate 3\n"


def report(status: str) -> Report:
    return Report.model_validate(
        {
            "id": "00000000-0000-4000-8000-000000000001",
            "reportTypeCode": "recipe_card",
            "formatCode": "pdf",
            "templateVersionNum": "1",
            "acceptanceTs": "2026-12-11T00:00:00Z",
            "reportStatusCode": status,
            "generationTs": None,
            "expiryTs": None,
            "pageCnt": None,
            "fileName": "card.pdf",
            "errorCode": None,
        }
    )


class AvailableAtOnce:
    """report-service, as its contract 0.5.0 answers a card that renders at once."""

    def create_recipe_card(self, card: RecipeCardInput) -> Report:
        return report("available")

    def get_report(self, report_id: str) -> Report:
        return report("available")

    def download(self, report_id: str) -> bytes:
        return PDF


def fake() -> RecipeCards:
    return AvailableAtOnce()


def apply(app: FastAPI) -> None:
    app.dependency_overrides[recipe_cards] = fake
