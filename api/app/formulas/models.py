"""Formulas, versions and what hangs off them (ten tables); US-12 and US-13 build their operations, US-10's compliance rule reads them.

Typed models of docs/generated/schema.sql: names, types, keys, constraints and indexes as there
(core af-fastapi; scripts.db_checks compares them with the migrations)."""

from __future__ import annotations

import datetime
import uuid
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    Boolean,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    Numeric,
    PrimaryKeyConstraint,
    String,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.accounts.models import UserAccount
from app.core.db import Base
from app.ingredients.models import Ingredient
from app.raw_materials.models import RawMaterial


class Formula(Base):
    __tablename__ = "formula"
    __table_args__ = (
        PrimaryKeyConstraint("formula_key", name="pk_formula"),
        UniqueConstraint("formula_num", name="ak1_formula"),
        UniqueConstraint("formula_uid", name="ak2_formula"),
        CheckConstraint("formula_num ~ '^[A-ZĄĆĘŁŃÓŚŹŻ]{1,4}-[0-9]{1,4}$'", name="ck_formula_formula_num"),
        CheckConstraint("char_length(formula_name) BETWEEN 1 AND 120", name="ck_formula_formula_name"),
        CheckConstraint(
            "formula_status_code IN ('in_use', 'discarded')", name="ck_formula_formula_status_code"
        ),
        Index("if1_formula", "source_formula_version_key"),
        Index("if2_formula", "audit_create_by_user_account_key"),
        Index("if3_formula", "audit_update_by_user_account_key"),
    )

    formula_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    formula_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    formula_num: Mapped[str] = mapped_column(String(200), nullable=False)
    formula_name: Mapped[str] = mapped_column(String(200), nullable=False)
    formula_status_code: Mapped[str] = mapped_column(String(20), nullable=False)
    source_formula_version_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key",
            name="fk_formula_version_formula_source",
            ondelete="RESTRICT",
            use_alter=True,  # formula and formula_version refer to each other
        ),
        nullable=True,
    )
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_formula_audit_create_by", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    audit_update_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_update_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_formula_audit_update_by", ondelete="RESTRICT"
        ),
        nullable=False,
    )


class ReservedFormulaNum(Base):
    __tablename__ = "reserved_formula_num"
    __table_args__ = (
        PrimaryKeyConstraint("reserved_formula_num_key", name="pk_reserved_formula_num"),
        UniqueConstraint("formula_key", name="ak1_reserved_formula_num"),
        Index("if1_reserved_formula_num", "formula_key"),
        Index("if2_reserved_formula_num", "reserved_by_user_account_key"),
        Index("if3_reserved_formula_num", "audit_create_by_user_account_key"),
    )

    reserved_formula_num_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    formula_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("formula.formula_key", name="fk_formula_reserved_formula_num", ondelete="RESTRICT"),
        nullable=False,
    )
    reserved_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_reserved_formula_num_reserved_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    reservation_ts: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_reserved_formula_num_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class FormulaVersion(Base):
    __tablename__ = "formula_version"
    __table_args__ = (
        PrimaryKeyConstraint("formula_version_key", name="pk_formula_version"),
        UniqueConstraint("formula_key", "version_seq_num", "variant_letter_code", name="ak1_formula_version"),
        UniqueConstraint("formula_version_uid", name="ak2_formula_version"),
        CheckConstraint("version_seq_num >= 1", name="ck_formula_version_version_seq_num"),
        CheckConstraint("variant_letter_code ~ '^[A-Z]$'", name="ck_formula_version_variant_letter_code"),
        CheckConstraint(
            "version_status_code IN ('draft', 'submitted', 'approved', 'superseded', 'not_selected', 'discarded')",
            name="ck_formula_version_version_status_code",
        ),
        CheckConstraint(
            "product_type_code IN ('leave_on', 'rinse_off')", name="ck_formula_version_product_type_code"
        ),
        CheckConstraint("approval_ts >= audit_create_ts", name="ck_formula_version_approval_ts"),
        CheckConstraint("discard_ts >= audit_create_ts", name="ck_formula_version_discard_ts"),
        CheckConstraint("last_change_ts >= audit_create_ts", name="ck_formula_version_last_change_ts"),
        Index("if1_formula_version", "formula_key"),
        Index("if2_formula_version", "source_formula_version_key"),
        Index("if3_formula_version", "author_user_account_key"),
        Index("if4_formula_version", "approved_by_user_account_key"),
        Index("if5_formula_version", "discarded_by_user_account_key"),
        Index("if6_formula_version", "audit_create_by_user_account_key"),
        Index("if7_formula_version", "audit_update_by_user_account_key"),
    )

    formula_version_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    formula_version_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    formula_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("formula.formula_key", name="fk_formula_formula_version", ondelete="RESTRICT"),
        nullable=False,
    )
    version_seq_num: Mapped[int] = mapped_column(BigInteger, nullable=False)
    variant_letter_code: Mapped[str] = mapped_column(String(20), nullable=False)
    version_status_code: Mapped[str] = mapped_column(String(20), nullable=False)
    product_type_code: Mapped[str] = mapped_column(String(20), nullable=False)
    author_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_formula_version_author", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    approved_by_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_version_approved_by",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )
    approval_ts: Mapped[datetime.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    discarded_by_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_version_discarded_by",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )
    discard_ts: Mapped[datetime.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    source_formula_version_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key",
            name="fk_formula_version_formula_version_source",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )
    last_change_ts: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_version_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    audit_update_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_update_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_version_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class FormulaVersionEditor(Base):
    __tablename__ = "formula_version_editor"
    __table_args__ = (
        PrimaryKeyConstraint("formula_version_key", "user_account_key", name="pk_formula_version_editor"),
        Index("if1_formula_version_editor", "formula_version_key"),
        Index("if2_formula_version_editor", "user_account_key"),
        Index("if3_formula_version_editor", "audit_create_by_user_account_key"),
        Index("if4_formula_version_editor", "audit_update_by_user_account_key"),
    )

    formula_version_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key",
            name="fk_formula_version_formula_version_editor",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_formula_version_editor", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    first_edit_ts: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_version_editor_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    audit_update_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_update_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_version_editor_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class Phase(Base):
    __tablename__ = "phase"
    __table_args__ = (
        PrimaryKeyConstraint("phase_key", name="pk_phase"),
        UniqueConstraint("formula_version_key", "phase_letter_code", name="ak1_phase"),
        UniqueConstraint("phase_uid", name="ak2_phase"),
        CheckConstraint("phase_letter_code IN ('a', 'b', 'c', 'd', 'e')", name="ck_phase_phase_letter_code"),
        CheckConstraint("char_length(phase_desc) BETWEEN 0 AND 60", name="ck_phase_phase_desc"),
        Index("if1_phase", "formula_version_key"),
        Index("if2_phase", "audit_create_by_user_account_key"),
        Index("if3_phase", "audit_update_by_user_account_key"),
    )

    phase_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    phase_uid: Mapped[uuid.UUID] = mapped_column(Uuid, nullable=False, server_default=func.gen_random_uuid())
    formula_version_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key", name="fk_formula_version_phase", ondelete="CASCADE"
        ),
        nullable=False,
    )
    phase_letter_code: Mapped[str] = mapped_column(String(20), nullable=False)
    phase_desc: Mapped[str] = mapped_column(String(4000), nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_phase_audit_create_by", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    audit_update_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_update_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_phase_audit_update_by", ondelete="RESTRICT"
        ),
        nullable=False,
    )


class FormulaLine(Base):
    __tablename__ = "formula_line"
    __table_args__ = (
        PrimaryKeyConstraint("formula_line_key", name="pk_formula_line"),
        UniqueConstraint("phase_key", "raw_material_key", name="ak1_formula_line"),
        UniqueConstraint("formula_line_uid", name="ak2_formula_line"),
        CheckConstraint(
            "line_share_pct > 0 AND line_share_pct <= 100", name="ck_formula_line_line_share_pct"
        ),
        CheckConstraint("position_seq_num >= 1", name="ck_formula_line_position_seq_num"),
        Index("if1_formula_line", "phase_key"),
        Index("if2_formula_line", "raw_material_key"),
        Index("if3_formula_line", "audit_create_by_user_account_key"),
        Index("if4_formula_line", "audit_update_by_user_account_key"),
    )

    formula_line_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    formula_line_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    phase_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("phase.phase_key", name="fk_phase_formula_line", ondelete="CASCADE"),
        nullable=False,
    )
    raw_material_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(RawMaterial.raw_material_key, name="fk_raw_material_formula_line", ondelete="RESTRICT"),
        nullable=False,
    )
    line_share_pct: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)
    qs_flag: Mapped[bool] = mapped_column(Boolean, nullable=False)
    position_seq_num: Mapped[int] = mapped_column(BigInteger, nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_line_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    audit_update_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_update_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_formula_line_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class AppliedLimit(Base):
    __tablename__ = "applied_limit"
    __table_args__ = (
        PrimaryKeyConstraint("applied_limit_key", name="pk_applied_limit"),
        UniqueConstraint("formula_version_key", "ingredient_key", name="ak1_applied_limit"),
        CheckConstraint(
            "applied_limit_state_code IN ('missing', 'not_restricted', 'number', 'text')",
            name="ck_applied_limit_applied_limit_state_code",
        ),
        CheckConstraint("max_share_pct > 0 AND max_share_pct <= 100", name="ck_applied_limit_max_share_pct"),
        CheckConstraint("limit_kind_code IN ('legal', 'internal')", name="ck_applied_limit_limit_kind_code"),
        CheckConstraint(
            "char_length(legal_condition_desc) BETWEEN 1 AND 200",
            name="ck_applied_limit_legal_condition_desc",
        ),
        CheckConstraint(
            "char_length(internal_condition_desc) BETWEEN 1 AND 200",
            name="ck_applied_limit_internal_condition_desc",
        ),
        Index("if1_applied_limit", "formula_version_key"),
        Index("if2_applied_limit", "ingredient_key"),
        Index("if3_applied_limit", "audit_create_by_user_account_key"),
    )

    applied_limit_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    formula_version_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key",
            name="fk_formula_version_applied_limit",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    ingredient_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(Ingredient.ingredient_key, name="fk_ingredient_applied_limit", ondelete="RESTRICT"),
        nullable=False,
    )
    applied_limit_state_code: Mapped[str] = mapped_column(String(20), nullable=False)
    max_share_pct: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)
    limit_kind_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    legal_condition_desc: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    internal_condition_desc: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_applied_limit_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class Deviation(Base):
    __tablename__ = "deviation"
    __table_args__ = (
        PrimaryKeyConstraint("deviation_key", name="pk_deviation"),
        UniqueConstraint("deviation_uid", name="ak1_deviation"),
        CheckConstraint(
            "deviation_status_code IN ('requested', 'accepted', 'rejected', 'lapsed', 'expired')",
            name="ck_deviation_deviation_status_code",
        ),
        CheckConstraint("ingredient_total_share_pct >= 0", name="ck_deviation_ingredient_total_share_pct"),
        CheckConstraint(
            "char_length(justification_desc) BETWEEN 1 AND 500", name="ck_deviation_justification_desc"
        ),
        CheckConstraint("decision_ts >= request_ts", name="ck_deviation_decision_ts"),
        CheckConstraint(
            "char_length(decision_comment_desc) BETWEEN 1 AND 500", name="ck_deviation_decision_comment_desc"
        ),
        Index("if1_deviation", "formula_version_key"),
        Index("if2_deviation", "ingredient_key"),
        Index("if3_deviation", "requested_by_user_account_key"),
        Index("if4_deviation", "decided_by_user_account_key"),
        Index("if5_deviation", "audit_create_by_user_account_key"),
        Index("if6_deviation", "audit_update_by_user_account_key"),
    )

    deviation_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    deviation_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    formula_version_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key", name="fk_formula_version_deviation", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    ingredient_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(Ingredient.ingredient_key, name="fk_ingredient_deviation", ondelete="RESTRICT"),
        nullable=False,
    )
    deviation_status_code: Mapped[str] = mapped_column(String(20), nullable=False)
    ingredient_total_share_pct: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False)
    justification_desc: Mapped[str] = mapped_column(String(4000), nullable=False)
    requested_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_deviation_requested_by", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    request_ts: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    decided_by_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_deviation_decided_by", ondelete="RESTRICT"
        ),
        nullable=True,
    )
    decision_ts: Mapped[datetime.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    decision_comment_desc: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_deviation_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    audit_update_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_update_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_deviation_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class WarningAcknowledgement(Base):
    __tablename__ = "warning_acknowledgement"
    __table_args__ = (
        PrimaryKeyConstraint("warning_acknowledgement_key", name="pk_warning_acknowledgement"),
        UniqueConstraint("formula_version_key", "ingredient_key", name="ak1_warning_acknowledgement"),
        Index("if1_warning_acknowledgement", "formula_version_key"),
        Index("if2_warning_acknowledgement", "ingredient_key"),
        Index("if3_warning_acknowledgement", "given_by_user_account_key"),
        Index("if4_warning_acknowledgement", "audit_create_by_user_account_key"),
    )

    warning_acknowledgement_key: Mapped[int] = mapped_column(
        BigInteger, Identity(always=True), nullable=False
    )
    formula_version_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key",
            name="fk_formula_version_warning_acknowledgement",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    ingredient_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            Ingredient.ingredient_key, name="fk_ingredient_warning_acknowledgement", ondelete="RESTRICT"
        ),
        nullable=False,
    )
    given_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_warning_acknowledgement_given_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    acknowledgement_ts: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_warning_acknowledgement_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class VersionEvent(Base):
    __tablename__ = "version_event"
    __table_args__ = (
        PrimaryKeyConstraint("version_event_key", name="pk_version_event"),
        CheckConstraint(
            "version_event_type_code IN ('created', 'copied', 'submitted', 'withdrawn', 'returned', 'deviation_requested', 'deviation_accepted', 'deviation_rejected', 'deviation_expired', 'approved', 'superseded', 'not_selected', 'taken_over', 'discarded')",
            name="ck_version_event_version_event_type_code",
        ),
        CheckConstraint("char_length(comment_desc) BETWEEN 1 AND 500", name="ck_version_event_comment_desc"),
        CheckConstraint(
            "ingredient_total_share_pct >= 0", name="ck_version_event_ingredient_total_share_pct"
        ),
        Index("if1_version_event", "formula_version_key"),
        Index("if2_version_event", "ingredient_key"),
        Index("if3_version_event", "related_formula_version_key"),
        Index("if4_version_event", "performed_by_user_account_key"),
        Index("if5_version_event", "previous_author_user_account_key"),
        Index("if6_version_event", "audit_create_by_user_account_key"),
    )

    version_event_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    formula_version_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key",
            name="fk_formula_version_version_event",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    version_event_type_code: Mapped[str] = mapped_column(String(20), nullable=False)
    performed_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_version_event_performed_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
    event_ts: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    comment_desc: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    ingredient_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(Ingredient.ingredient_key, name="fk_ingredient_version_event", ondelete="RESTRICT"),
        nullable=True,
    )
    ingredient_total_share_pct: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)
    related_formula_version_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            "formula_version.formula_version_key",
            name="fk_formula_version_version_event_related",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )
    previous_author_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_version_event_previous_author",
            ondelete="RESTRICT",
        ),
        nullable=True,
    )
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_version_event_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
