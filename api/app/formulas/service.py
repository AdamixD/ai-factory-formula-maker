"""Formulas, their versions and variants (US-12; FR-05, FR-06, FR-27, FR-32; spec Q1, Q2, Q7 to Q10;
research R5, R6, R8, R9).

The reads compute every field of the canon from what is stored, so they stay right when US-13 adds
the approval steps; a caller without `Formula.Reader` (a marketing viewer) gets only approved and
superseded versions and no work detail (BR-19). Refusals are `DomainError`s with stable codes.
"""

from __future__ import annotations

import datetime
import uuid
from collections.abc import Sequence
from http import HTTPStatus
from typing import Annotated

from fastapi import Depends
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.accounts import repository as accounts
from app.accounts.models import UserAccount
from app.accounts.schemas import UserRef
from app.accounts.service import AccountService
from app.approvals import repository as approvals
from app.compliance.service import ComplianceService
from app.compositions import repository as compositions
from app.compositions.rules import NEW_PHASES
from app.compositions.service import ensure_changeable, not_found, touch
from app.core.audit import AuditedSession
from app.core.auth import Principal, current_principal
from app.core.problems import DomainError
from app.formulas import repository, rules, schemas
from app.formulas.models import Formula, FormulaVersion, FormulaVersionEditor, Phase, VersionEvent
from app.formulas.repository import MaybeNamed
from app.formulas.versions import version_name
from app.ingredients import repository as ingredients
from app.ingredients.limits import ProductType

READER = "Formula.Reader"
Status = schemas.VersionStatus
DRAFT = Status.DRAFT
APPROVED = Status.APPROVED
SHOWN_TO_MARKETING = frozenset({Status.APPROVED, Status.SUPERSEDED})
OPEN = frozenset({Status.DRAFT, Status.SUBMITTED})
DISCARDED = "discarded"
"""A formula's status code, not a version's (table formula)."""
WORK_STATES: tuple[schemas.WorkState, ...] = ("deviation", "submitted", "draft")


def formula_not_found() -> DomainError:
    return DomainError("formula-not-found", "No such formula.", HTTPStatus.NOT_FOUND)


def number_taken(session: Session, number: str) -> DomainError:
    """`formula-number-taken`, naming the discard when a discarded formula holds the number
    (BR-12; US-13 Q3, research R10)."""
    holder = repository.by_number(session, number)
    reservation = approvals.reservation_of(session, holder.formula_key) if holder is not None else None
    if reservation is not None:
        detail = (
            f"The number {number} is reserved: its formula was discarded on "
            f"{reservation.reservation_ts.date().isoformat()} by {reservation.user_name}; numbers are never reused (BR-12)."
        )
    else:
        detail = f"A formula already holds the number {number}; numbers are never reused (BR-12)."
    return DomainError("formula-number-taken", detail)


class FormulaService:
    def __init__(
        self,
        session: AuditedSession,
        accounts: Annotated[AccountService, Depends()],
        principal: Annotated[Principal, Depends(current_principal)],
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.principal = principal

    @property
    def reader(self) -> bool:
        """Whether the caller sees formulas' work; otherwise the marketing view (BR-19)."""
        return READER in self.principal.roles

    # ------------------------------------------------------------------ reads (FR-05, Q9)

    def all(self) -> list[schemas.FormulaSummary]:
        formulas = repository.in_use(self.session)
        versions = repository.versions_of(self.session, [f.formula_key for f in formulas])
        visible = {f.formula_key: self.visible(versions[f.formula_key]) for f in formulas}
        keys = [v.formula_version_key for found in visible.values() for v in found]
        flags = self.flags(keys)
        pending = self.pending_deviations(keys)
        users = accounts.by_keys(
            self.session, {v.author_user_account_key for found in visible.values() for v in found}
        )
        return [
            self.summary(formula, visible[formula.formula_key], flags, pending, users)
            for formula in formulas
            if visible[formula.formula_key]
        ]

    def get(self, uid: uuid.UUID) -> schemas.Formula:
        formula = repository.by_uid(self.session, uid)
        if formula is None or formula.formula_status_code == DISCARDED:
            raise formula_not_found()
        return self.formula_of(formula)

    # ------------------------------------------------------------------ writes

    def create(self, data: schemas.FormulaInput) -> schemas.Formula:
        """Draft v1 A with phases A, B, C, its author as editor and `created` (FR-06, Q8)."""
        account = self.accounts.ensure(signed_in=False)
        formula, version = self.add_formula(data, account)
        for letter, desc in NEW_PHASES:
            self.session.add(
                Phase(
                    formula_version_key=version.formula_version_key, phase_letter_code=letter, phase_desc=desc
                )
            )
        self.session.commit()
        return self.formula_of(formula)

    def start_variant(self, uid: uuid.UUID, data: schemas.VariantInput) -> schemas.FormulaVersion:
        """The next number with the next never-used letter, copied from its source (FR-32, Q7)."""
        account = self.accounts.ensure(signed_in=False)
        formula = repository.by_uid(self.session, uid, lock=True)
        if formula is None or formula.formula_status_code == DISCARDED:
            raise formula_not_found()
        versions = repository.versions_of(self.session, [formula.formula_key])[formula.formula_key]
        source = next((v for v in versions if v.formula_version_uid == data.source_formula_version_id), None)
        in_force = next((v for v in versions if v.version_status_code == APPROVED), None)
        allowed = source is not None and (
            source is in_force if in_force is not None else source.version_status_code in OPEN
        )
        if source is None or not allowed:
            raise DomainError(
                "variant-source-invalid",
                "A variant is copied from the version in force or, without one, from an open variant of the formula.",
            )
        number, letter = rules.next_variant(
            rules.VersionId(v.version_seq_num, v.variant_letter_code, v.version_status_code) for v in versions
        )
        if letter is None:
            raise DomainError("variant-letters-used", "The version number has used every letter from A to Z.")
        variant = self.new_version(
            formula, number, letter, ProductType(source.product_type_code), account, source=source
        )
        repository.copy_composition(self.session, source.formula_version_key, variant.formula_version_key)
        self.session.commit()
        return self.versions_of(formula, [variant])[0]

    def update_version(self, uid: uuid.UUID, data: schemas.FormulaVersionInput) -> schemas.FormulaVersion:
        """The product type of a draft; the type it already has records nothing (FR-27, Q10)."""
        self.accounts.ensure(signed_in=False)
        version = compositions.version_by_uid(self.session, uid, lock=True)
        if version is None:
            raise not_found("formula-version")
        ensure_changeable(self.session, self.principal, version)
        if version.product_type_code != data.product_type_code:
            version.product_type_code = data.product_type_code
            touch(self.session, version)
            # Its accepted deviations were decided on the other product type's limits (BR-07, Q2).
            approvals.lapse(self.session, version.formula_version_key, None)
        self.session.commit()
        formula = self.session.get_one(Formula, version.formula_key)
        return self.versions_of(formula, [version])[0]

    # ------------------------------------------------------------------ helpers

    def add_formula(
        self, data: schemas.FormulaInput, author: UserAccount, *, copied_from: FormulaVersion | None = None
    ) -> tuple[Formula, FormulaVersion]:
        """A formula with draft v1 A of `author`, refusing a number any formula holds (BR-12); a copy
        records its source (FR-22, US-13). Its composition is the caller's to add."""
        if rules.number_taken(data.formula_num, repository.numbers_equal_to(self.session, data.formula_num)):
            raise number_taken(self.session, data.formula_num)
        formula = Formula(
            formula_num=data.formula_num,
            formula_name=data.formula_name,
            formula_status_code="in_use",
            source_formula_version_key=copied_from.formula_version_key if copied_from is not None else None,
        )
        self.session.add(formula)
        try:
            self.session.flush()
        except IntegrityError as exc:
            self.session.rollback()
            if "ak1_formula" in str(exc.orig):
                raise number_taken(self.session, data.formula_num) from exc
            raise
        version = self.new_version(
            formula, 1, "A", data.product_type_code, author, source=None, copied_from=copied_from
        )
        return formula, version

    def new_version(
        self,
        formula: Formula,
        number: int,
        letter: str,
        product_type: ProductType,
        author: UserAccount,
        source: FormulaVersion | None,
        *,
        copied_from: FormulaVersion | None = None,
    ) -> FormulaVersion:
        """A draft authored by `author`, its only editor, with the history entry `created` naming
        its source (R8), or `copied` naming the version a new formula is copied from (US-13)."""
        now = ingredients.now(self.session)
        related = copied_from or source
        version = FormulaVersion(
            formula_key=formula.formula_key,
            version_seq_num=number,
            variant_letter_code=letter,
            version_status_code=DRAFT,
            product_type_code=product_type,
            author_user_account_key=author.user_account_key,
            source_formula_version_key=source.formula_version_key if source is not None else None,
            last_change_ts=now,
        )
        self.session.add(version)
        self.session.flush()
        self.session.add(
            FormulaVersionEditor(
                formula_version_key=version.formula_version_key,
                user_account_key=author.user_account_key,
                first_edit_ts=now,
            )
        )
        self.session.add(
            VersionEvent(
                formula_version_key=version.formula_version_key,
                version_event_type_code="copied" if copied_from is not None else "created",
                performed_by_user_account_key=author.user_account_key,
                event_ts=now,
                related_formula_version_key=related.formula_version_key if related is not None else None,
            )
        )
        self.session.flush()
        return version

    def visible(self, versions: Sequence[FormulaVersion]) -> list[FormulaVersion]:
        """Every version for a reader; only approved and superseded ones for marketing (BR-19)."""
        if self.reader:
            return list(versions)
        return [v for v in versions if v.version_status_code in SHOWN_TO_MARKETING]

    def flags(self, version_keys: Sequence[int]) -> dict[int, bool]:
        return ComplianceService(self.session).flags(version_keys)

    def pending_deviations(self, version_keys: Sequence[int]) -> set[int]:
        deviations = repository.deviations_of(self.session, version_keys)
        return {
            key
            for key, found in deviations.items()
            if any(row.deviation_status_code == "requested" for row, _ in found)
        }

    def summary(
        self,
        formula: Formula,
        versions: list[FormulaVersion],
        flags: dict[int, bool],
        pending: set[int],
        users: dict[int, UserAccount],
    ) -> schemas.FormulaSummary:
        """The formula list's row (prototype `summaryOf`, research R9)."""
        approved = next((v for v in versions if v.version_status_code == APPROVED), None)
        all_open = sorted(
            (v for v in versions if v.version_status_code in OPEN),
            key=lambda v: (v.last_change_ts, v.variant_letter_code),
            reverse=True,
        )
        open_variants = all_open if self.reader else []
        current = (
            schemas.FormulaInForce(
                version_seq_num=approved.version_seq_num,
                approval_ts=approved.approval_ts,
                not_compliant_flag=flags.get(approved.formula_version_key, False),
            )
            if approved is not None and approved.approval_ts is not None
            else None
        )

        def work(v: FormulaVersion) -> set[str]:
            states = {"submitted" if v.version_status_code == Status.SUBMITTED else "draft"}
            return states | ({"deviation"} if v.formula_version_key in pending else set())

        states = [s for s in WORK_STATES if any(s in work(v) for v in open_variants)]
        first = open_variants[0] if open_variants else None
        in_progress = (
            schemas.FormulaInProgress(
                version_seq_num=first.version_seq_num,
                variant_letter_code=first.variant_letter_code if len(open_variants) == 1 else None,
                count=len(open_variants),
                version_status_code=(
                    "submitted"
                    if any(v.version_status_code == Status.SUBMITTED for v in open_variants)
                    else "draft"
                ),
                work_states=states,
            )
            if first is not None
            else None
        )
        authors = list(dict.fromkeys(name_of(users[v.author_user_account_key]) for v in open_variants))
        author: str | None = None
        if self.reader:
            author = ", ".join(authors) or (
                name_of(users[approved.author_user_account_key]) if approved else None
            )
        shown = [v for v in versions if v.version_status_code != Status.DISCARDED]
        typed = approved or (all_open[0] if all_open else None) or (shown[0] if shown else versions[0])
        last_change: datetime.datetime | None = (
            first.last_change_ts if first else (current.approval_ts if current else None)
        )
        return schemas.FormulaSummary(
            id=formula.formula_uid,
            formula_num=formula.formula_num,
            formula_name=formula.formula_name,
            product_type_code=ProductType(typed.product_type_code),
            current=current,
            in_progress=in_progress,
            author=author,
            last_change_ts=last_change,
            deviation_pending="deviation" in states,
        )

    def formula_of(self, formula: Formula) -> schemas.Formula:
        versions = self.visible(
            repository.versions_of(self.session, [formula.formula_key])[formula.formula_key]
        )
        if not versions:
            raise formula_not_found()
        copied_from = None
        if formula.source_formula_version_key is not None:
            source, num = repository.versions_by_keys(self.session, [formula.source_formula_version_key])[
                formula.source_formula_version_key
            ]
            copied_from = schemas.FormulaCopySource(formula_num=num, version_name=name_of_version(source))
        return schemas.Formula(
            id=formula.formula_uid,
            formula_num=formula.formula_num,
            formula_name=formula.formula_name,
            formula_status_code=schemas.FORMULA_STATUS.validate_python(formula.formula_status_code),
            copied_from=copied_from,
            versions=self.versions_of(formula, versions),
        )

    def versions_of(
        self, formula: Formula, versions: Sequence[FormulaVersion]
    ) -> list[schemas.FormulaVersion]:
        """The canon's FormulaVersion of each version, as the caller may see it (BR-19)."""
        keys = [v.formula_version_key for v in versions]
        editors = repository.editors_of(self.session, keys)
        deviations = repository.deviations_of(self.session, keys)
        acknowledgements = repository.acknowledgements_of(self.session, keys)
        events = repository.events_of(self.session, keys)
        related = repository.versions_by_keys(
            self.session,
            [
                row.related_formula_version_key
                for found in events.values()
                for row, _ in found
                if row.related_formula_version_key
            ]
            + [v.source_formula_version_key for v in versions if v.source_formula_version_key is not None],
        )
        flags = self.flags(keys)
        user_keys: set[int] = set()
        for v in versions:
            user_keys |= {v.author_user_account_key, *editors[v.formula_version_key]}
            user_keys |= {
                k for k in (v.approved_by_user_account_key, v.discarded_by_user_account_key) if k is not None
            }
        for found_deviations in deviations.values():
            for deviation, _ in found_deviations:
                user_keys |= {
                    k
                    for k in (deviation.requested_by_user_account_key, deviation.decided_by_user_account_key)
                    if k is not None
                }
        for found_acks in acknowledgements.values():
            user_keys |= {ack.given_by_user_account_key for ack, _ in found_acks}
        for found_events in events.values():
            for step, _ in found_events:
                user_keys |= {
                    k
                    for k in (step.performed_by_user_account_key, step.previous_author_user_account_key)
                    if k is not None
                }
        users = {key: UserRef.from_row(row) for key, row in accounts.by_keys(self.session, user_keys).items()}

        def ref(key: int | None) -> UserRef | None:
            return users[key] if key is not None else None

        def event(row: VersionEvent, named: MaybeNamed, acknowledged: list[str]) -> schemas.VersionEvent:
            other = related.get(row.related_formula_version_key) if row.related_formula_version_key else None
            return schemas.VersionEvent(
                version_event_type_code=schemas.EVENT_TYPE.validate_python(row.version_event_type_code),
                performed_by=users[row.performed_by_user_account_key],
                event_ts=row.event_ts,
                comment_desc=row.comment_desc,
                ingredient_id=named.ingredient_uid,
                inci_name=named.inci_name,
                ingredient_total_share_pct=row.ingredient_total_share_pct,
                related_formula_version=(
                    schemas.RelatedFormulaVersion(
                        id=other[0].formula_version_uid,
                        formula_num=other[1],
                        version_name=name_of_version(other[0]),
                    )
                    if other is not None
                    else None
                ),
                previous_author=ref(row.previous_author_user_account_key),
                acknowledged=acknowledged if row.version_event_type_code == APPROVED else [],
            )

        found: list[schemas.FormulaVersion] = []
        for v in versions:
            key = v.formula_version_key
            acks = acknowledgements[key]
            acknowledged = [named.inci_name for _, named in acks if named.inci_name is not None]
            history = [event(row, named, acknowledged) for row, named in events[key]]
            source = related.get(v.source_formula_version_key) if v.source_formula_version_key else None
            entry = schemas.FormulaVersion(
                id=v.formula_version_uid,
                version_seq_num=v.version_seq_num,
                variant_letter_code=v.variant_letter_code,
                version_status_code=schemas.VersionStatus(v.version_status_code),
                product_type_code=ProductType(v.product_type_code),
                author=users[v.author_user_account_key],
                audit_create_ts=v.audit_create_ts,
                last_change_ts=v.last_change_ts,
                approved_by=ref(v.approved_by_user_account_key),
                approval_ts=v.approval_ts,
                discarded_by=ref(v.discarded_by_user_account_key),
                discard_ts=v.discard_ts,
                source_formula_version_id=source[0].formula_version_uid if source is not None else None,
                not_compliant_flag=flags.get(key, False),
                editors=[users[k] for k in editors[key]],
                deviations=[
                    schemas.Deviation(
                        id=row.deviation_uid,
                        ingredient_id=named.ingredient_uid,
                        inci_name=named.inci_name,
                        deviation_status_code=schemas.DEVIATION_STATUS.validate_python(
                            row.deviation_status_code
                        ),
                        ingredient_total_share_pct=row.ingredient_total_share_pct,
                        justification_desc=row.justification_desc,
                        requested_by=users[row.requested_by_user_account_key],
                        request_ts=row.request_ts,
                        decided_by=ref(row.decided_by_user_account_key),
                        decision_ts=row.decision_ts,
                        decision_comment_desc=row.decision_comment_desc,
                    )
                    for row, named in deviations[key]
                ],
                acknowledgements=[
                    schemas.Acknowledgement(
                        ingredient_id=named.ingredient_uid,
                        inci_name=named.inci_name,
                        given_by=users[row.given_by_user_account_key],
                        acknowledgement_ts=row.acknowledgement_ts,
                    )
                    for row, named in acks
                ],
                history=history,
            )
            found.append(entry if self.reader else marketing_view(entry))
        return found


def marketing_view(version: schemas.FormulaVersion) -> schemas.FormulaVersion:
    """What a marketing viewer sees of an approved or superseded version (BR-19, Q9): no letter,
    editors, deviations, acknowledgements or discard data; of the history only the approval,
    without the acknowledged names (prototype `visibleVersions`)."""
    return version.model_copy(
        update={
            "variant_letter_code": None,
            "discarded_by": None,
            "discard_ts": None,
            "source_formula_version_id": None,
            "editors": [],
            "deviations": [],
            "acknowledgements": [],
            "history": [
                event.model_copy(update={"acknowledged": []})
                for event in version.history
                if event.version_event_type_code == APPROVED
            ],
        }
    )


def name_of(account: UserAccount) -> str:
    return account.user_name or account.subject_id


def name_of_version(version: FormulaVersion) -> str:
    return version_name(version.version_seq_num, version.variant_letter_code, version.version_status_code)
