"""The approval steps of a formula version (US-13; FR-12 to FR-15, FR-22, FR-23, FR-29, FR-32,
FR-35; spec Q1 to Q4, T1 to T7; research R1 to R10).

Every step ensures the caller's account, locks what it changes (research R6) and checks in the
order of research R2: the object (404), the per-object rule of `app/authz.py` (403), then the
version's state and the step's own preconditions (409, each code in the operation's
`x-preconditions`). Every step is recorded in the version's history (NFR-02). The answers are the
formulas slice's, so a version reads the same in every answer.
"""

from __future__ import annotations

import uuid
from decimal import Decimal
from typing import Annotated

from fastapi import Depends

from app import authz
from app.accounts import repository as accounts
from app.accounts.models import UserAccount
from app.accounts.service import AccountService
from app.approvals import repository, rules, schemas
from app.compositions import repository as compositions
from app.compositions.rules import ShareLine, total_of
from app.compositions.service import not_found, rule_checks, totals_of
from app.core.audit import AuditedSession
from app.core.auth import Principal, current_principal
from app.core.problems import DomainError
from app.formulas import repository as formulas
from app.formulas import schemas as formula_schemas
from app.formulas.models import (
    AppliedLimit,
    Deviation,
    Formula,
    FormulaVersion,
    FormulaVersionEditor,
    ReservedFormulaNum,
    VersionEvent,
    WarningAcknowledgement,
)
from app.formulas.rules import OPEN
from app.formulas.schemas import VersionStatus
from app.formulas.service import DISCARDED as FORMULA_DISCARDED
from app.formulas.service import FormulaService
from app.ingredients import repository as ingredients
from app.ingredients.limits import LimitKind


def not_draft() -> DomainError:
    return DomainError("version-not-draft", "The version is not a draft.")


def not_submitted() -> DomainError:
    return DomainError(
        "version-not-submitted", "The version is not submitted; it may have been decided or withdrawn."
    )


def not_open() -> DomainError:
    return DomainError("version-not-open", "Deviations belong to a draft or a submitted version only.")


class ApprovalService:
    def __init__(
        self,
        session: AuditedSession,
        accounts: Annotated[AccountService, Depends()],
        principal: Annotated[Principal, Depends(current_principal)],
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.principal = principal
        self.formulas = FormulaService(session, accounts, principal)

    # ------------------------------------------------------------------ submit, withdraw (FR-12)

    def submit(self, uid: uuid.UUID) -> formula_schemas.FormulaVersion:
        """A draft whose total is 100 % ±0.01 % is submitted and locked (BR-01)."""
        account, version = self.locked(uid)
        self.ensure_author(version)
        if version.version_status_code != VersionStatus.DRAFT:
            raise not_draft()
        lines = compositions.lines_of(self.session, version.formula_version_key)
        code = rules.total_refusal(
            total_of(ShareLine(line.line_share_pct, line.qs_flag) for line, _ in lines)
        )
        if code is not None:
            raise DomainError(code, "Only a version whose total is 100 % ±0.01 % is submitted (BR-01).")
        version.version_status_code = VersionStatus.SUBMITTED
        self.record(version, "submitted", account)
        return self.finish(version)

    def withdraw(self, uid: uuid.UUID) -> formula_schemas.FormulaVersion:
        """The author takes a submitted version back to draft while no decision is made."""
        account, version = self.locked(uid)
        self.ensure_author(version)
        if version.version_status_code != VersionStatus.SUBMITTED:
            raise not_submitted()
        version.version_status_code = VersionStatus.DRAFT
        self.record(version, "withdrawn", account)
        return self.finish(version)

    # ------------------------------------------------------------------ return, approve (FR-13, FR-14, FR-29)

    def return_version(self, uid: uuid.UUID, data: schemas.CommentInput) -> formula_schemas.FormulaVersion:
        """A reviewer who did not edit it returns a submitted version with a comment."""
        account, version = self.locked(uid)
        self.ensure_four_eyes(version)
        if version.version_status_code != VersionStatus.SUBMITTED:
            raise not_submitted()
        version.version_status_code = VersionStatus.DRAFT
        self.record(version, "returned", account, comment=data.comment_desc)
        return self.finish(version)

    def approve(self, uid: uuid.UUID, data: schemas.ApprovalInput) -> formula_schemas.FormulaVersion:
        """Approve a submitted version under its limits with every warning acknowledged; supersede
        the version in force, close the other open variants and expire their requests (R5, R6)."""
        account, _, versions, version = self.with_formula_locked(uid)
        self.ensure_four_eyes(version)
        if version.version_status_code != VersionStatus.SUBMITTED:
            raise not_submitted()
        checks = rule_checks(self.session, version)
        deviations = repository.deviations_of(self.session, version.formula_version_key)
        if rules.approval_refused(checks, repository.as_rules(deviations)):
            raise DomainError(
                "limit-exceeded",
                "An ingredient exceeds a legal limit, or an internal one without an accepted deviation (FR-14).",
            )
        keys = repository.ingredient_keys(self.session, data.acknowledged_ingredient_ids)
        warned = rules.warnings(checks)
        code = rules.acknowledgement_refusal(
            warned, {keys.get(ingredient) for ingredient in data.acknowledged_ingredient_ids}
        )
        if code == "warning-not-acknowledged":
            raise DomainError(
                code, "Every warning of the version is acknowledged before its approval (FR-29)."
            )
        if code is not None:
            raise DomainError(code, "An acknowledged ingredient is no warning of the version.")
        now = ingredients.now(self.session)
        for check in checks:
            limit = check.limit
            conditions = {
                condition.limit_kind_code: condition.condition_desc for condition in limit.conditions
            }
            self.session.add(
                AppliedLimit(
                    formula_version_key=version.formula_version_key,
                    ingredient_key=check.ingredient_key,
                    applied_limit_state_code=limit.state,
                    max_share_pct=limit.max_share_pct,
                    limit_kind_code=limit.limit_kind_code,
                    legal_condition_desc=conditions.get(LimitKind.LEGAL),
                    internal_condition_desc=conditions.get(LimitKind.INTERNAL),
                )
            )
        for key in sorted(warned):
            self.session.add(
                WarningAcknowledgement(
                    formula_version_key=version.formula_version_key,
                    ingredient_key=key,
                    given_by_user_account_key=account.user_account_key,
                    acknowledgement_ts=now,
                )
            )
        version.version_status_code = VersionStatus.APPROVED
        version.approved_by_user_account_key = account.user_account_key
        version.approval_ts = now
        self.record(version, "approved", account)
        for other in versions:
            if other is version:
                continue
            if other.version_status_code == VersionStatus.APPROVED:
                other.version_status_code = VersionStatus.SUPERSEDED
                self.record(other, "superseded", account, related=version)
            elif other.version_status_code in OPEN:
                other.version_status_code = VersionStatus.NOT_SELECTED
                self.record(other, "not_selected", account, related=version)
                self.expire(other, account)
        return self.finish(version)

    # ------------------------------------------------------------------ deviations (FR-15)

    def request_deviation(
        self, uid: uuid.UUID, data: schemas.DeviationInput
    ) -> formula_schemas.FormulaVersion:
        """The author requests a deviation for an ingredient over its internal limit (R8)."""
        account, version = self.locked(uid)
        self.ensure_author(version)
        if version.version_status_code not in OPEN:
            raise not_open()
        ingredient = ingredients.by_uid(self.session, data.ingredient_id)
        check = next(
            (
                c
                for c in rule_checks(self.session, version)
                if ingredient is not None and c.ingredient_key == ingredient.ingredient_key
            ),
            None,
        )
        if check is None:
            raise DomainError("ingredient-not-in-version", REQUEST_DETAILS["ingredient-not-in-version"])
        deviations = repository.deviations_of(self.session, version.formula_version_key)
        code = rules.request_refusal(check, repository.as_rules(deviations))
        if code is not None:
            raise DomainError(code, REQUEST_DETAILS[code])
        now = ingredients.now(self.session)
        self.session.add(
            Deviation(
                formula_version_key=version.formula_version_key,
                ingredient_key=check.ingredient_key,
                deviation_status_code=rules.DeviationStatus.REQUESTED,
                ingredient_total_share_pct=check.total,
                justification_desc=data.justification_desc,
                requested_by_user_account_key=account.user_account_key,
                request_ts=now,
            )
        )
        self.record(
            version, "deviation_requested", account, ingredient_key=check.ingredient_key, total=check.total
        )
        return self.finish(version)

    def decide_deviation(
        self, uid: uuid.UUID, data: schemas.DeviationDecisionInput
    ) -> formula_schemas.FormulaVersion:
        """A decider who did not edit the version accepts a request, covering the ingredient's total
        now, or rejects it with a comment (BR-07, BR-09; R8)."""
        account = self.accounts.ensure(signed_in=False)
        deviation = repository.deviation_by_uid(self.session, uid)
        if deviation is None:
            raise not_found("deviation")
        version = compositions.version_by_key(self.session, deviation.formula_version_key, lock=True)
        self.session.refresh(deviation)  # read again under the version's lock: a decision may have won
        self.ensure_four_eyes(version)
        if version.version_status_code not in OPEN:
            raise not_open()
        if deviation.deviation_status_code != rules.DeviationStatus.REQUESTED:
            raise DomainError("deviation-not-requested", "The deviation waits for no decision.")
        deviation.decided_by_user_account_key = account.user_account_key
        deviation.decision_ts = ingredients.now(self.session)
        deviation.decision_comment_desc = data.decision_comment_desc
        if data.accepted:
            total = totals_of(self.session, version).get(deviation.ingredient_key, Decimal(0))
            deviation.deviation_status_code = rules.DeviationStatus.ACCEPTED
            deviation.ingredient_total_share_pct = total
            self.record(
                version, "deviation_accepted", account, ingredient_key=deviation.ingredient_key, total=total
            )
        else:
            deviation.deviation_status_code = rules.DeviationStatus.REJECTED
            self.record(
                version,
                "deviation_rejected",
                account,
                ingredient_key=deviation.ingredient_key,
                total=deviation.ingredient_total_share_pct,
                comment=data.decision_comment_desc,
            )
        return self.finish(version)

    # ------------------------------------------------------------------ take over, discard, copy (FR-22, FR-23, FR-35)

    def take_over(self, uid: uuid.UUID) -> formula_schemas.FormulaVersion:
        """Another author takes a draft over; the previous author stays among its editors (BR-26)."""
        account, version = self.locked(uid)
        if version.version_status_code != VersionStatus.DRAFT:
            raise not_draft()
        if version.author_user_account_key == account.user_account_key:
            raise DomainError("version-own", "The caller is the draft's author already.")
        previous = version.author_user_account_key
        now = ingredients.now(self.session)
        version.author_user_account_key = account.user_account_key
        version.last_change_ts = now
        if not repository.is_editor(self.session, version.formula_version_key, account.user_account_key):
            self.session.add(
                FormulaVersionEditor(
                    formula_version_key=version.formula_version_key,
                    user_account_key=account.user_account_key,
                    first_edit_ts=now,
                )
            )
        self.record(version, "taken_over", account, previous_author=previous)
        return self.finish(version)

    def discard(self, uid: uuid.UUID) -> formula_schemas.Formula:
        """The author discards a draft: its composition and deviations go, its record stays; with the
        formula's last version the formula goes too and its number stays reserved (BR-12, BR-26)."""
        account, formula, versions, version = self.with_formula_locked(uid)
        self.ensure_author(version)
        if version.version_status_code != VersionStatus.DRAFT:
            raise not_draft()
        now = ingredients.now(self.session)
        repository.remove_composition(self.session, version.formula_version_key)
        version.version_status_code = VersionStatus.DISCARDED
        version.discarded_by_user_account_key = account.user_account_key
        version.discard_ts = now
        version.last_change_ts = now
        self.record(version, "discarded", account)
        if all(v is version or v.version_status_code == VersionStatus.DISCARDED for v in versions):
            formula.formula_status_code = FORMULA_DISCARDED
            self.session.add(
                ReservedFormulaNum(
                    formula_key=formula.formula_key,
                    reserved_by_user_account_key=account.user_account_key,
                    reservation_ts=now,
                )
            )
        self.session.commit()
        return self.formulas.formula_of(formula)

    def copy(self, uid: uuid.UUID, data: formula_schemas.FormulaInput) -> formula_schemas.Formula:
        """A new formula with draft v1 A holding the source's phases and lines (FR-22, BR-26)."""
        account = self.accounts.ensure(signed_in=False)
        source = compositions.version_by_uid(self.session, uid, lock=True)
        if source is None:
            raise not_found("formula-version")
        if source.version_status_code == VersionStatus.DISCARDED:
            raise DomainError("version-discarded", "A discarded variant has no composition to copy.")
        formula, version = self.formulas.add_formula(data, account, copied_from=source)
        formulas.copy_composition(self.session, source.formula_version_key, version.formula_version_key)
        self.session.commit()
        return self.formulas.formula_of(formula)

    # ------------------------------------------------------------------ helpers

    def locked(self, uid: uuid.UUID) -> tuple[UserAccount, FormulaVersion]:
        """The caller's account and the version, its row locked (research R6)."""
        account = self.accounts.ensure(signed_in=False)
        version = compositions.version_by_uid(self.session, uid, lock=True)
        if version is None:
            raise not_found("formula-version")
        return account, version

    def with_formula_locked(
        self, uid: uuid.UUID
    ) -> tuple[UserAccount, Formula, list[FormulaVersion], FormulaVersion]:
        """The caller's account, the version's formula and all its versions, locked formula first
        and then the versions by key, and the version among them (research R6)."""
        account = self.accounts.ensure(signed_in=False)
        found = compositions.version_by_uid(self.session, uid)
        if found is None:
            raise not_found("formula-version")
        formula = repository.formula_by_key(self.session, found.formula_key, lock=True)
        versions = repository.versions_locked(self.session, formula.formula_key)
        version = next(v for v in versions if v.formula_version_key == found.formula_version_key)
        return account, formula, versions, version

    def ensure_author(self, version: FormulaVersion) -> None:
        author = accounts.get(self.session, version.author_user_account_key)
        authz.ensure(self.principal, authz.AUTHOR_STEP, authz.DraftAuthor(author.subject_id))

    def ensure_four_eyes(self, version: FormulaVersion) -> None:
        editors = repository.editor_subjects(self.session, version.formula_version_key)
        authz.ensure(self.principal, authz.FOUR_EYES, authz.VersionEditors(editors))

    def record(
        self,
        version: FormulaVersion,
        kind: str,
        by: UserAccount,
        *,
        comment: str | None = None,
        ingredient_key: int | None = None,
        total: Decimal | None = None,
        related: FormulaVersion | None = None,
        previous_author: int | None = None,
    ) -> None:
        """One step in the version's history, now (NFR-02)."""
        self.session.add(
            VersionEvent(
                formula_version_key=version.formula_version_key,
                version_event_type_code=kind,
                performed_by_user_account_key=by.user_account_key,
                event_ts=ingredients.now(self.session),
                comment_desc=comment,
                ingredient_key=ingredient_key,
                ingredient_total_share_pct=total,
                related_formula_version_key=related.formula_version_key if related is not None else None,
                previous_author_user_account_key=previous_author,
            )
        )

    def expire(self, version: FormulaVersion, by: UserAccount) -> None:
        """The requests of a variant not selected expire undecided (BR-25)."""
        for deviation in repository.deviations_of(self.session, version.formula_version_key):
            if deviation.deviation_status_code == rules.DeviationStatus.REQUESTED:
                deviation.deviation_status_code = rules.DeviationStatus.EXPIRED
                self.record(
                    version,
                    "deviation_expired",
                    by,
                    ingredient_key=deviation.ingredient_key,
                    total=deviation.ingredient_total_share_pct,
                )

    def finish(self, version: FormulaVersion) -> formula_schemas.FormulaVersion:
        self.session.commit()
        formula = self.session.get_one(Formula, version.formula_key)
        return self.formulas.versions_of(formula, [version])[0]


REQUEST_DETAILS = {
    "ingredient-not-in-version": "The version does not contain the ingredient.",
    "deviation-legal-limit": "The ingredient exceeds its legal limit; no deviation is possible (BR-06).",
    "deviation-not-needed": "The ingredient is within its internal limit, or an accepted deviation covers it.",
    "deviation-pending": "A deviation request for the ingredient waits for a decision.",
}
