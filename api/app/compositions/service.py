"""The draft composition: phases, lines, the live total and the limit check (US-12; FR-07 to FR-10,
FR-29; spec Q1 to Q6, Q10; research R2 to R7).

Every change ensures the caller's account, locks the version's row, then checks in the order of
research R5: the author (403), the draft (409 `version-not-draft`), the change's own rules. It
answers the whole composition, computed on every read and never stored.
"""

from __future__ import annotations

import uuid
from decimal import Decimal
from http import HTTPStatus
from typing import Annotated

from fastapi import Depends
from sqlalchemy.orm import Session

from app import authz
from app.accounts import repository as accounts
from app.accounts.service import AccountService
from app.approvals import repository as approvals
from app.compliance import repository as compliance
from app.compliance.rules import Line, ingredient_totals
from app.compositions import repository, rules, schemas
from app.compositions.repository import Part
from app.core.audit import AuditedSession
from app.core.auth import Principal, current_principal
from app.core.problems import DomainError
from app.formulas.models import FormulaLine, FormulaVersion, Phase
from app.formulas.schemas import VersionStatus
from app.ingredients import repository as ingredients
from app.ingredients.schemas import EffectiveLimit, RawMaterialStatus
from app.raw_materials.models import RawMaterial

DRAFT = VersionStatus.DRAFT
DISCARDED = VersionStatus.DISCARDED


def not_found(what: str) -> DomainError:
    return DomainError(f"{what}-not-found", f"No such {what.replace('-', ' ')}.", HTTPStatus.NOT_FOUND)


def ensure_changeable(session: Session, principal: Principal, version: FormulaVersion) -> None:
    """Only the draft's author changes it (403, Q1), and only while it is a draft (409, Q2)."""
    author = accounts.get(session, version.author_user_account_key)
    authz.ensure(principal, authz.CHANGE_DRAFT, authz.DraftAuthor(author.subject_id))
    if version.version_status_code != DRAFT:
        raise DomainError(
            "version-not-draft", "Only a draft is changed; this version is not a draft any more."
        )


def touch(session: Session, version: FormulaVersion) -> None:
    """The version's last change is now (NFR-02); its audit columns record who."""
    version.last_change_ts = ingredients.now(session)


class CompositionService:
    def __init__(
        self,
        session: AuditedSession,
        accounts: Annotated[AccountService, Depends()],
        principal: Annotated[Principal, Depends(current_principal)],
    ) -> None:
        self.session = session
        self.accounts = accounts
        self.principal = principal

    # ------------------------------------------------------------------ reads

    def get(self, version_uid: uuid.UUID) -> schemas.Composition:
        version = repository.version_by_uid(self.session, version_uid)
        if version is None or version.version_status_code == DISCARDED:
            raise not_found("formula-version")
        return self.composition(version)

    # ------------------------------------------------------------------ phases (FR-07, BR-13, Q5)

    def add_phase(self, version_uid: uuid.UUID, data: schemas.PhaseInput) -> schemas.Composition:
        version = self.changeable(version_uid)
        letter = rules.next_phase_letter(
            p.phase_letter_code for p in repository.phases_of(self.session, version.formula_version_key)
        )
        if letter is None:
            raise DomainError("phase-limit-reached", "A version has at most five phases, A to E.")
        self.session.add(
            Phase(
                formula_version_key=version.formula_version_key,
                phase_letter_code=letter,
                phase_desc=data.phase_desc,
            )
        )
        return self.finish(version)

    def update_phase(self, phase_uid: uuid.UUID, data: schemas.PhaseInput) -> schemas.Composition:
        phase, version = self.phase_of(phase_uid)
        phase.phase_desc = data.phase_desc
        return self.finish(version)

    def delete_phase(self, phase_uid: uuid.UUID) -> schemas.Composition:
        phase, version = self.phase_of(phase_uid)
        if repository.line_count(self.session, phase.phase_key) > 0:
            raise DomainError(
                "phase-not-empty", "Only an empty phase is removed; remove or move its lines first."
            )
        if len(repository.phases_of(self.session, version.formula_version_key)) == 1:
            raise DomainError("phase-last", "A version keeps at least one phase.")
        repository.delete_phase(self.session, phase)
        return self.finish(version)

    # ------------------------------------------------------------------ lines (FR-08, FR-09, BR-24, Q3, Q4, Q6)

    def add_line(self, version_uid: uuid.UUID, data: schemas.FormulaLineInput) -> schemas.Composition:
        version = self.changeable(version_uid)
        phase = self.phase_named(version, data.phase_letter_code)
        raw_material = self.usable_raw_material(data.raw_material_id)
        self.check_lines(version, None, phase, raw_material, data.qs_flag)
        self.session.add(
            FormulaLine(
                phase_key=phase.phase_key,
                raw_material_key=raw_material.raw_material_key,
                line_share_pct=data.line_share_pct,
                qs_flag=data.qs_flag,
                position_seq_num=repository.last_position(self.session, phase.phase_key) + 1,
            )
        )
        return self.finish(version)

    def update_line(self, line_uid: uuid.UUID, data: schemas.FormulaLineInput) -> schemas.Composition:
        line, current_phase, version = self.line_of(line_uid)
        phase = self.phase_named(version, data.phase_letter_code)
        raw_material = self.line_raw_material(line, data.raw_material_id)
        self.check_lines(version, line, phase, raw_material, data.qs_flag)
        if phase.phase_key != current_phase.phase_key:
            line.position_seq_num = repository.last_position(self.session, phase.phase_key) + 1
            line.phase_key = phase.phase_key
        line.raw_material_key = raw_material.raw_material_key
        line.line_share_pct = data.line_share_pct
        line.qs_flag = data.qs_flag
        return self.finish(version)

    def delete_line(self, line_uid: uuid.UUID) -> schemas.Composition:
        line, _, version = self.line_of(line_uid)
        repository.delete_line(self.session, line)
        return self.finish(version)

    def move_line(self, line_uid: uuid.UUID, data: schemas.MoveInput) -> schemas.Composition:
        """Swap the line with its neighbour in the phase; past an end nothing changes (Q6, R7)."""
        line, phase, version = self.line_of(line_uid)
        siblings = [
            other
            for other, _ in repository.lines_of(self.session, version.formula_version_key)
            if other.phase_key == phase.phase_key
        ]
        index = next(i for i, other in enumerate(siblings) if other.formula_line_key == line.formula_line_key)
        target = index - 1 if data.direction == "up" else index + 1
        if not 0 <= target < len(siblings):
            self.session.commit()
            return self.composition(version)
        neighbour = siblings[target]
        line.position_seq_num, neighbour.position_seq_num = neighbour.position_seq_num, line.position_seq_num
        return self.finish(version)

    # ------------------------------------------------------------------ helpers

    def changeable(self, version_uid: uuid.UUID) -> FormulaVersion:
        self.accounts.ensure(signed_in=False)
        version = repository.version_by_uid(self.session, version_uid, lock=True)
        if version is None:
            raise not_found("formula-version")
        ensure_changeable(self.session, self.principal, version)
        return version

    def phase_of(self, phase_uid: uuid.UUID) -> tuple[Phase, FormulaVersion]:
        self.accounts.ensure(signed_in=False)
        phase = repository.phase_by_uid(self.session, phase_uid)
        if phase is None:
            raise not_found("phase")
        version = repository.version_by_key(self.session, phase.formula_version_key, lock=True)
        ensure_changeable(self.session, self.principal, version)
        return phase, version

    def line_of(self, line_uid: uuid.UUID) -> tuple[FormulaLine, Phase, FormulaVersion]:
        self.accounts.ensure(signed_in=False)
        found = repository.line_by_uid(self.session, line_uid)
        if found is None:
            raise not_found("formula-line")
        line, phase = found
        version = repository.version_by_key(self.session, phase.formula_version_key, lock=True)
        ensure_changeable(self.session, self.principal, version)
        return line, phase, version

    def phase_named(self, version: FormulaVersion, letter: schemas.PhaseLetter) -> Phase:
        for phase in repository.phases_of(self.session, version.formula_version_key):
            if phase.phase_letter_code == letter:
                return phase
        raise DomainError("phase-unknown", "The version has no such phase; it may have been removed.")

    def usable_raw_material(self, uid: uuid.UUID) -> RawMaterial:
        """A raw material for a new line: it exists and is active (BR-14, Q3)."""
        raw_material = repository.raw_material_by_uid(self.session, uid)
        if raw_material is None:
            raise raw_material_unknown()
        if raw_material.raw_material_status_code != RawMaterialStatus.ACTIVE:
            raise DomainError(
                "raw-material-inactive", "An inactive raw material is not chosen for a line (BR-14)."
            )
        return raw_material

    def line_raw_material(self, line: FormulaLine, uid: uuid.UUID) -> RawMaterial:
        """The line's own raw material may be inactive; another one must be usable (Q3)."""
        raw_material = repository.raw_material_by_uid(self.session, uid)
        if raw_material is not None and raw_material.raw_material_key == line.raw_material_key:
            return raw_material
        return self.usable_raw_material(uid)

    def check_lines(
        self,
        version: FormulaVersion,
        changed: FormulaLine | None,
        phase: Phase,
        raw_material: RawMaterial,
        qs: bool,
    ) -> None:
        """The version's lines as they would be after the change: BR-24, then BR-02 (R4)."""
        lines = [
            (line.phase_key, line.raw_material_key, line.qs_flag)
            for line, _ in repository.lines_of(self.session, version.formula_version_key)
            if changed is None or line.formula_line_key != changed.formula_line_key
        ]
        lines.append((phase.phase_key, raw_material.raw_material_key, qs))
        if rules.twice_in_phase((str(p), rm) for p, rm, _ in lines):
            raise DomainError(
                "raw-material-twice-in-phase", "A raw material appears at most once in a phase (BR-24)."
            )
        parts = repository.parts_of(self.session, [rm for _, rm, _ in lines])
        code = rules.qs_refusal(rules.QsLine(tuple(p.inci_name for p in parts[rm]), q) for _, rm, q in lines)
        if code == "qs-line-not-water":
            raise DomainError(code, "Only a water (Aqua) line may be q.s. (BR-02).")
        if code == "qs-line-second":
            raise DomainError(
                code, "A version has at most one q.s. line; unmark the other one first (BR-02)."
            )

    def finish(self, version: FormulaVersion) -> schemas.Composition:
        """Record the change, lapse the accepted deviations whose ingredient's total rose above
        theirs (BR-07; US-13 research R7) and commit. A raw material of the change cannot vanish
        meanwhile: its row is share-locked when it is read (research R6)."""
        touch(self.session, version)
        self.session.flush()
        approvals.lapse(self.session, version.formula_version_key, totals_of(self.session, version))
        self.session.commit()
        return self.composition(version)

    def composition(self, version: FormulaVersion) -> schemas.Composition:
        return build(self.session, version)


def raw_material_unknown() -> DomainError:
    return DomainError(
        "raw-material-unknown", "The raw material is not in the catalogue; it may have been deleted."
    )


def build(session: Session, version: FormulaVersion) -> schemas.Composition:
    """The composition of a version with its total and limit check (FR-08 to FR-10, R2, R3)."""
    key = version.formula_version_key
    phases = repository.phases_of(session, key)
    lines = repository.lines_of(session, key)
    parts = repository.parts_of(session, [raw_material.raw_material_key for _, raw_material in lines])
    total = rules.total_of(rules.ShareLine(line.line_share_pct, line.qs_flag) for line, _ in lines)
    by_phase: dict[int, list[schemas.FormulaLine]] = {phase.phase_key: [] for phase in phases}
    for line, raw_material in lines:
        by_phase[line.phase_key].append(
            schemas.FormulaLine(
                id=line.formula_line_uid,
                raw_material=schemas.LineRawMaterial(
                    id=raw_material.raw_material_uid,
                    raw_material_code=raw_material.raw_material_code,
                    trade_name=raw_material.trade_name,
                    inci_name=", ".join(part.inci_name for part in parts[raw_material.raw_material_key]),
                    function_desc=raw_material.function_desc,
                    raw_material_status_code=RawMaterialStatus(raw_material.raw_material_status_code),
                ),
                line_share_pct=total.qs_share if line.qs_flag else line.line_share_pct,
                qs_flag=line.qs_flag,
            )
        )
    return schemas.Composition(
        formula_version_id=version.formula_version_uid,
        phases=[
            schemas.Phase(
                id=phase.phase_uid,
                phase_letter_code=schemas.PhaseLetter(phase.phase_letter_code),
                phase_desc=phase.phase_desc,
                lines=by_phase[phase.phase_key],
            )
            for phase in phases
        ],
        total=schemas.Total(
            total_share_pct=total.total,
            status=total.status.value,
            difference_share_pct=total.difference,
            qs_share_pct=total.qs_share,
        ),
        checks=checks_of(session, version, lines, parts),
        applied_limits=applied_limits(session, version),
    )


def totals_of(session: Session, version: FormulaVersion) -> dict[int, Decimal]:
    """Each ingredient's total over the version's lines (BR-04)."""
    lines = repository.lines_of(session, version.formula_version_key)
    parts = repository.parts_of(session, [raw_material.raw_material_key for _, raw_material in lines])
    return totals_from(lines, parts)


def totals_from(
    lines: list[tuple[FormulaLine, RawMaterial]], parts: dict[int, list[Part]]
) -> dict[int, Decimal]:
    return ingredient_totals(
        Line(
            share=line.line_share_pct,
            qs=line.qs_flag,
            composition={
                part.ingredient_key: part.composition_share_pct
                for part in parts[raw_material.raw_material_key]
            },
        )
        for line, raw_material in lines
    )


def rule_checks(session: Session, version: FormulaVersion) -> list[rules.Check]:
    """The limit check of a version as the rules read it; the approval steps refuse on it (US-13)."""
    lines = repository.lines_of(session, version.formula_version_key)
    parts = repository.parts_of(session, [raw_material.raw_material_key for _, raw_material in lines])
    return judged(session, version, lines, parts)


def judged(
    session: Session,
    version: FormulaVersion,
    lines: list[tuple[FormulaLine, RawMaterial]],
    parts: dict[int, list[Part]],
) -> list[rules.Check]:
    """Each ingredient's total judged against its current limits, in the prototype's order (R3)."""
    totals = totals_from(lines, parts)
    known = {part.ingredient_key: part for found in parts.values() for part in found}
    limits = compliance.limits_of(session, sorted(totals))
    return rules.ordered(
        rules.judge(key, known[key].inci_name, total, limits.get(key, []), version.product_type_code)
        for key, total in totals.items()
    )


def checks_of(
    session: Session,
    version: FormulaVersion,
    lines: list[tuple[FormulaLine, RawMaterial]],
    parts: dict[int, list[Part]],
) -> list[schemas.IngredientCheck]:
    """One row per ingredient of the lines, ordered as the prototype (R3)."""
    checks = judged(session, version, lines, parts)
    known = {part.ingredient_key: part for found in parts.values() for part in found}
    return [
        schemas.IngredientCheck(
            ingredient_id=known[check.ingredient_key].ingredient_uid,
            inci_name=check.inci_name,
            ingredient_total_share_pct=check.total,
            limit=EffectiveLimit.of(check.limit),
            exceeded=(
                schemas.ExceededLimit(
                    limit_kind_code=check.exceeded.limit_kind_code,
                    max_share_pct=check.exceeded.max_share_pct,
                    excess_share_pct=check.exceeded.excess_share_pct,
                )
                if check.exceeded is not None
                else None
            ),
            limit_warning_code=check.warning.value if check.warning is not None else None,
        )
        for check in checks
    ]


def applied_limits(session: Session, version: FormulaVersion) -> list[schemas.AppliedLimit] | None:
    """The limits applied at approval; None for a version never approved (BR-16)."""
    if version.approval_ts is None:
        return None
    found = []
    for applied in repository.applied_of(session, version.formula_version_key):
        row = applied.row
        conditions = [
            {"limitKindCode": kind, "conditionDesc": text}
            for kind, text in (("legal", row.legal_condition_desc), ("internal", row.internal_condition_desc))
            if text is not None
        ]
        found.append(
            schemas.AppliedLimit(
                ingredient_id=applied.ingredient_uid,
                inci_name=applied.inci_name,
                limit=EffectiveLimit.model_validate(
                    {
                        "appliedLimitStateCode": row.applied_limit_state_code,
                        "maxSharePct": row.max_share_pct,
                        "limitKindCode": row.limit_kind_code,
                        "conditions": conditions,
                    }
                ),
            )
        )
    return found
