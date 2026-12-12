"""The outputs of an approved version (US-14; FR-17, FR-31, FR-38; research R1, R3, R4, R7 to R10):
the formula sheet for a batch size, its PDF through report-service and the marketing INCI list.

Every operation reads the version (404 when unknown or discarded, as the composition does), then
refuses one that is not approved or superseded with 409 `version-not-approved` (BR-19, BR-20). The
export then refuses, before any call to report-service, a line of 0.0 g (`batch-mass-zero`, #79 P5)
and a total that is not exactly 100 % (`sheet-total-not-exact`, FR-015), hands report-service the
card, waits for it up to the export wait and answers its PDF, or 502 / 504. Nothing is stored.
"""

from __future__ import annotations

import logging
import time
import uuid
from collections.abc import Callable
from dataclasses import dataclass
from decimal import Decimal
from http import HTTPStatus
from typing import Annotated

from fastapi import Depends, HTTPException

from app.accounts import repository as accounts
from app.accounts.schemas import UserRef
from app.compositions import repository as compositions
from app.compositions import rules as composition_rules
from app.compositions.schemas import PhaseLetter
from app.compositions.service import not_found, totals_from
from app.core.audit import AuditedSession
from app.core.problems import DomainError
from app.core.settings import get_settings
from app.formulas.models import FormulaVersion
from app.formulas.schemas import VersionStatus
from app.ingredients.limits import LimitKind, ProductType
from app.integrations.report_service.client import Cards, ReportServiceError
from app.integrations.report_service.records import Report
from app.outputs import repository, rules, schemas

logger = logging.getLogger(__name__)

SHEET_STATES = frozenset({VersionStatus.APPROVED, VersionStatus.SUPERSEDED})
FAST_POLL, SLOW_POLL, FAST_FOR = 0.5, 2.0, 5.0


@dataclass(frozen=True)
class Waiting:
    """The clock and the sleep of the export's wait (R9); tests replace them."""

    clock: Callable[[], float] = time.monotonic
    sleep: Callable[[float], None] = time.sleep


def waiting() -> Waiting:
    return Waiting()


@dataclass(frozen=True)
class Pdf:
    content: bytes
    file_name: str


class OutputService:
    def __init__(
        self, session: AuditedSession, cards: Cards, wait: Annotated[Waiting, Depends(waiting)]
    ) -> None:
        self.session = session
        self.cards = cards
        self.wait = wait

    # ------------------------------------------------------------------ reads (US1, US3)

    def sheet(self, version_uid: uuid.UUID, size: Decimal) -> schemas.FormulaSheet:
        return self.sheet_of(self.approved(version_uid), size)

    def sheet_of(self, version: FormulaVersion, size: Decimal) -> schemas.FormulaSheet:
        formula = repository.formula_of(self.session, version)
        key = version.formula_version_key
        phases = compositions.phases_of(self.session, key)
        lines = compositions.lines_of(self.session, key)
        parts = compositions.parts_of(self.session, [raw.raw_material_key for _, raw in lines])
        total = composition_rules.total_of(
            composition_rules.ShareLine(line.line_share_pct, line.qs_flag) for line, _ in lines
        )
        by_phase: dict[int, list[schemas.SheetLine]] = {phase.phase_key: [] for phase in phases}
        for line, raw in lines:
            share = (total.qs_share if line.qs_flag else line.line_share_pct) or Decimal(0)
            by_phase[line.phase_key].append(
                schemas.SheetLine(
                    raw_material_code=raw.raw_material_code,
                    trade_name=raw.trade_name,
                    inci_names=[part.inci_name for part in parts[raw.raw_material_key]],
                    line_share_pct=share,
                    qs_flag=line.qs_flag,
                    mass_gram_qty=rules.mass(share, size),
                )
            )
        deviations = repository.accepted_deviations(self.session, key)
        replacing = (
            repository.superseding(self.session, version)
            if version.version_status_code == VersionStatus.SUPERSEDED
            else None
        )
        users = self.users(
            {
                version.approved_by_user_account_key,
                *(row.decided_by_user_account_key for row, _ in deviations),
            }
        )
        if version.approved_by_user_account_key is None or version.approval_ts is None:
            raise not_found("formula-version")  # an approved version always has both (ck_formula_version_*)
        return schemas.FormulaSheet(
            formula_num=formula.formula_num,
            formula_name=formula.formula_name,
            version_seq_num=version.version_seq_num,
            product_type_code=ProductType(version.product_type_code),
            batch_size_gram_qty=size,
            superseded_by=(
                schemas.SheetSupersession(
                    version_seq_num=replacing.version_seq_num, approval_ts=replacing.approval_ts
                )
                if replacing is not None and replacing.approval_ts is not None
                else None
            ),
            phases=[
                schemas.SheetPhase(
                    phase_letter_code=PhaseLetter(phase.phase_letter_code),
                    phase_desc=phase.phase_desc,
                    lines=by_phase[phase.phase_key],
                )
                for phase in phases
            ],
            total_share_pct=total.total,
            total_mass_gram_qty=rules.total_mass(
                line.mass_gram_qty for found in by_phase.values() for line in found
            ),
            deviations=[
                schemas.SheetDeviation(
                    inci_name=inci,
                    ingredient_total_share_pct=row.ingredient_total_share_pct,
                    decided_by=users[row.decided_by_user_account_key],
                    decision_ts=row.decision_ts,
                )
                for row, inci in deviations
                if row.decided_by_user_account_key is not None and row.decision_ts is not None
            ],
            approved_by=users[version.approved_by_user_account_key],
            approval_ts=version.approval_ts,
        )

    def inci_list(self, version_uid: uuid.UUID) -> schemas.InciList:
        version = self.approved(version_uid)
        lines = compositions.lines_of(self.session, version.formula_version_key)
        parts = compositions.parts_of(self.session, [raw.raw_material_key for _, raw in lines])
        names = {part.ingredient_key: part.inci_name for found in parts.values() for part in found}
        totals = totals_from(lines, parts)
        return schemas.InciList(
            formula_version_id=version.formula_version_uid,
            inci_names=rules.inci_order((names[key], total) for key, total in totals.items()),
        )

    # ------------------------------------------------------------------ the export (US2)

    def export(self, version_uid: uuid.UUID, size: Decimal) -> Pdf:
        version = self.approved(version_uid)
        sheet = self.sheet_of(version, size)
        zero = rules.first_zero_line(sheet)
        if zero is not None:
            raise DomainError(
                "batch-mass-zero",
                f"The batch mass of {zero.raw_material_code} {zero.trade_name} rounds to 0.0 g for a batch of "
                f"{rules.plain(size)} g; choose a larger batch.",
            )
        if not rules.exact_total(sheet.total_share_pct):
            raise DomainError(
                "sheet-total-not-exact",
                f"The shares total {rules.plain(sheet.total_share_pct)} %; the formula sheet needs exactly 100 %.",
            )
        card = rules.card(sheet, self.deviation_texts(version, sheet))
        started = self.wait.clock()
        report: Report | None = None
        try:
            report = self.cards.create_recipe_card(card)
            report = self.until_done(report, started)
            content = self.cards.download(report.id)
        except ReportServiceError as exc:
            failed(report, exc.reason, exc.status)
            status = HTTPStatus.GATEWAY_TIMEOUT if exc.timed_out or exc.busy else HTTPStatus.BAD_GATEWAY
            raise HTTPException(status) from exc
        logger.info(
            "formula_sheet_exported",
            extra={
                "report_id": report.id,
                "page_cnt": report.page_cnt,
                "seconds": round(self.wait.clock() - started, 1),
            },
        )
        return Pdf(content, f"{sheet.formula_num}-v{sheet.version_seq_num}-{rules.plain(size)}g.pdf")

    def until_done(self, report: Report, started: float) -> Report:
        """Reads the report until it is available, or fails it (R9): every 0.5 s for the first 5 s,
        then every 2 s, until the export wait has passed."""
        limit = get_settings().report_service_export_wait_seconds
        while True:
            if report.report_status_code == "available":
                return report
            if report.report_status_code in ("failed", "expired"):
                raise ReportServiceError(f"the card is {report.report_status_code} ({report.error_code})")
            elapsed = self.wait.clock() - started
            if elapsed >= limit:
                raise ReportServiceError(f"the card is still {report.report_status_code}", timed_out=True)
            self.wait.sleep(min(FAST_POLL if elapsed < FAST_FOR else SLOW_POLL, limit - elapsed))
            try:
                report = self.cards.get_report(report.id)
            except ReportServiceError as exc:
                if not exc.busy:
                    raise  # a busy report-service (429) is asked again at the next poll

    def deviation_texts(self, version: FormulaVersion, sheet: schemas.FormulaSheet) -> list[tuple[str, str]]:
        """The "Dotyczy" and "Opis" of each accepted deviation (Q3, R8)."""
        if not sheet.deviations:
            return []
        applied = {
            a.inci_name: a.row for a in compositions.applied_of(self.session, version.formula_version_key)
        }
        found = []
        for deviation in sheet.deviations:
            row = applied.get(deviation.inci_name)
            limit = rules.AppliedInternal(
                max_share_pct=row.max_share_pct
                if row is not None and row.limit_kind_code == LimitKind.INTERNAL
                else None,
                condition_desc=row.internal_condition_desc if row is not None else None,
            )
            text = rules.deviation_text(
                deviation.ingredient_total_share_pct,
                limit,
                deviation.decided_by.user_name,
                deviation.decision_ts,
            )
            found.append((deviation.inci_name, text))
        return found

    # ------------------------------------------------------------------ helpers

    def approved(self, version_uid: uuid.UUID) -> FormulaVersion:
        version = compositions.version_by_uid(self.session, version_uid)
        if version is None or version.version_status_code == VersionStatus.DISCARDED:
            raise not_found("formula-version")
        if version.version_status_code not in SHEET_STATES:
            raise DomainError(
                "version-not-approved",
                "Only an approved version, in force or superseded, has a formula sheet and an INCI list.",
            )
        return version

    def users(self, keys: set[int | None]) -> dict[int, UserRef]:
        wanted = {key for key in keys if key is not None}
        return {key: UserRef.from_row(row) for key, row in accounts.by_keys(self.session, wanted).items()}


def failed(report: Report | None, reason: str, status: int | None) -> None:
    logger.warning(
        "formula_sheet_export_failed",
        extra={
            "report_id": report.id if report is not None else None,
            "report_status": report.report_status_code if report is not None else None,
            "upstream_status": status,
            "reason": reason,
        },
    )
