"""Approved versions and a scripted report-service for the tests of the outputs (US-14 research R12).

Versions are built through the API of US-12 and US-13 with the catalogue of
`tests/formula_support.py`: Aqua (S-001, water), Glycerin (S-002), Phenoxyethanol (S-004, legal 1 %,
internal 0.8 % for leave-on) and Cetearyl Alcohol (S-007, not restricted).
"""

from __future__ import annotations

from collections.abc import Callable, Iterator
from dataclasses import dataclass, field
from typing import Any

import pytest
from fastapi import FastAPI

from app.integrations.report_service.client import ReportServiceError, recipe_cards
from app.integrations.report_service.records import RecipeCardInput, Report
from app.outputs.service import Waiting, waiting
from tests.api_support import Api
from tests.approval_support import approve, decide, draft, ok, request, step
from tests.formula_support import TECH, add, line

PDF = b"%PDF-1.7\n% formula sheet\n"


def report(status: str, **extra: Any) -> Report:
    return Report.model_validate(
        {
            "id": "3f1d2c4b-5a69-4f70-8e9d-0a1b2c3d4e5f",
            "reportTypeCode": "recipe_card",
            "formatCode": "pdf",
            "templateVersionNum": "2",
            "acceptanceTs": "2026-12-11T10:00:00Z",
            "reportStatusCode": status,
            "generationTs": None,
            "expiryTs": None,
            "pageCnt": 1 if status == "available" else None,
            "fileName": "card.pdf",
            "errorCode": "generation_failed" if status == "failed" else None,
            **extra,
        }
    )


@dataclass
class Clock:
    """Virtual time: a sleep moves the clock, so no test waits."""

    now: float = 1000.0
    slept: list[float] = field(default_factory=list)

    def clock(self) -> float:
        return self.now

    def sleep(self, seconds: float) -> None:
        self.slept.append(seconds)
        self.now += seconds


@dataclass
class FakeCards:
    """report-service as a script: the states `get_report` answers in turn (the last one repeats),
    or an error at a step. It records every card it receives."""

    states: list[str] = field(default_factory=lambda: ["queued", "available"])
    on_create: ReportServiceError | None = None
    on_read: Callable[[int], ReportServiceError | None] = lambda _: None
    on_download: ReportServiceError | None = None
    cards: list[RecipeCardInput] = field(default_factory=list)
    reads: int = 0
    clock: Clock = field(default_factory=Clock)

    def create_recipe_card(self, card: RecipeCardInput) -> Report:
        self.cards.append(card)
        if self.on_create is not None:
            raise self.on_create
        return report("queued")

    def get_report(self, report_id: str) -> Report:
        self.reads += 1
        error = self.on_read(self.reads)
        if error is not None:
            raise error
        return report(self.states[min(self.reads - 1, len(self.states) - 1)])

    def download(self, report_id: str) -> bytes:
        if self.on_download is not None:
            raise self.on_download
        return PDF


@pytest.fixture
def cards(api: Api) -> Iterator[FakeCards]:
    """The scripted report-service and virtual time for the app under test."""
    fake = FakeCards()
    clock = fake.clock
    app = api.client.app
    assert isinstance(app, FastAPI)
    app.dependency_overrides[recipe_cards] = lambda: fake
    app.dependency_overrides[waiting] = lambda: Waiting(clock=clock.clock, sleep=clock.sleep)
    yield fake
    app.dependency_overrides.pop(recipe_cards, None)
    app.dependency_overrides.pop(waiting, None)


def approved(
    api: Api, rm: dict[str, str], num: str = "KN-08", extra: list[tuple[str, str]] | None = None
) -> str:
    """An approved version of `num`: Aqua q.s. in phase A, Glycerin 5 % in phase B, the `extra`
    lines in phase C; its version id."""
    version = draft(api, rm, num, extra)
    ok(step(api, version, "submit"))
    ok(approve(api, version))
    return version


def with_deviation(api: Api, rm: dict[str, str], num: str = "KN-09") -> str:
    """An approved version with Phenoxyethanol 0.9 % over its internal limit of 0.8 %, accepted."""
    version = draft(api, rm, num, [("S-004", "0.9")])
    deviation = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    ok(decide(api, deviation, accepted=True))
    ok(step(api, version, "submit"))
    ok(approve(api, version))
    return version


def short_of_100(api: Api, rm: dict[str, str], num: str = "KN-10") -> str:
    """An approved version without water q.s. at 99.99 % (BR-01's tolerance)."""
    from tests.formula_support import create

    version = str(create(api, num)["versions"][0]["id"])
    ok(add(api, version, line("a", rm["S-007"], "94.99")), 201)
    ok(add(api, version, line("b", rm["S-002"], "5")), 201)
    ok(step(api, version, "submit"))
    ok(approve(api, version))
    return version


def variant(api: Api, version: str, who: dict[str, Any] = TECH) -> str:
    uid = api.scalar(
        "SELECT f.formula_uid FROM formula f JOIN formula_version v USING (formula_key) "
        "WHERE v.formula_version_uid = :u",
        u=version,
    )
    body = {"sourceFormulaVersionId": version}
    return str(ok(api.call("POST", f"/v1/formulas/{uid}/variants", body, **who), 201)["id"])


def after_rejection_and_lapse(api: Api, rm: dict[str, str], num: str = "KN-11") -> str:
    """An approved version whose Phenoxyethanol requests went: rejected at 0.9 %, accepted at 0.9 %
    and lapsed when the share rose to 0.95 %, then accepted at 0.95 %. Only the last is accepted."""
    from tests.formula_support import composition, line_id

    def set_share(share: str) -> None:
        target = line_id(composition(api, version), "S-004")
        ok(api.call("PUT", f"/v1/formula-lines/{target}", line("c", rm["S-004"], share), **TECH))

    version = draft(api, rm, num, [("S-004", "0.9")])
    rejected = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    ok(decide(api, rejected, accepted=False, comment="Brak certyfikatu"))
    lapsing = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    ok(decide(api, lapsing, accepted=True))
    set_share("0.95")
    kept = ok(request(api, version, "Phenoxyethanol"), 201)["deviations"][0]["id"]
    ok(decide(api, kept, accepted=True))
    ok(step(api, version, "submit"))
    ok(approve(api, version))
    return version


def not_selected(api: Api, rm: dict[str, str], num: str = "KN-12") -> str:
    """A variant that another variant's approval closed (BR-25); its version id."""
    chosen = draft(api, rm, num)
    other = variant(api, chosen)
    ok(step(api, chosen, "submit"))
    ok(approve(api, chosen))
    return other
