"""The ingredient dictionary, its limits and their history (tables ingredient, ingredient_limit, limit_change; US-10).

Typed models of docs/generated/schema.sql: names, types, keys, constraints and indexes as there
(core af-fastapi; scripts.db_checks compares them with the migrations)."""

from __future__ import annotations

import datetime
import uuid
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    Date,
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


class Ingredient(Base):
    __tablename__ = "ingredient"
    __table_args__ = (
        PrimaryKeyConstraint("ingredient_key", name="pk_ingredient"),
        UniqueConstraint("inci_name", name="ak1_ingredient"),
        UniqueConstraint("ingredient_uid", name="ak2_ingredient"),
        CheckConstraint("char_length(inci_name) BETWEEN 1 AND 120", name="ck_ingredient_inci_name"),
        Index("if1_ingredient", "changed_by_user_account_key"),
        Index("if2_ingredient", "audit_create_by_user_account_key"),
        Index("if3_ingredient", "audit_update_by_user_account_key"),
    )

    ingredient_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    ingredient_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    inci_name: Mapped[str] = mapped_column(String(200), nullable=False)
    changed_by_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_ingredient_changed_by", ondelete="RESTRICT"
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
            name="fk_user_account_ingredient_audit_create_by",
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
            name="fk_user_account_ingredient_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class IngredientLimit(Base):
    __tablename__ = "ingredient_limit"
    __table_args__ = (
        PrimaryKeyConstraint("ingredient_limit_key", name="pk_ingredient_limit"),
        UniqueConstraint(
            "ingredient_key", "limit_kind_code", "product_type_code", name="ak1_ingredient_limit"
        ),
        CheckConstraint(
            "limit_kind_code IN ('legal', 'internal')", name="ck_ingredient_limit_limit_kind_code"
        ),
        CheckConstraint(
            "product_type_code IN ('leave_on', 'rinse_off')", name="ck_ingredient_limit_product_type_code"
        ),
        CheckConstraint(
            "limit_form_code IN ('number', 'text', 'not_restricted')",
            name="ck_ingredient_limit_limit_form_code",
        ),
        CheckConstraint(
            "max_share_pct > 0 AND max_share_pct <= 100", name="ck_ingredient_limit_max_share_pct"
        ),
        CheckConstraint(
            "char_length(condition_desc) BETWEEN 1 AND 200", name="ck_ingredient_limit_condition_desc"
        ),
        CheckConstraint("char_length(source_desc) BETWEEN 1 AND 200", name="ck_ingredient_limit_source_desc"),
        Index("if1_ingredient_limit", "ingredient_key"),
        Index("if2_ingredient_limit", "changed_by_user_account_key"),
        Index("if3_ingredient_limit", "audit_create_by_user_account_key"),
        Index("if4_ingredient_limit", "audit_update_by_user_account_key"),
    )

    ingredient_limit_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    ingredient_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("ingredient.ingredient_key", name="fk_ingredient_ingredient_limit", ondelete="CASCADE"),
        nullable=False,
    )
    limit_kind_code: Mapped[str] = mapped_column(String(20), nullable=False)
    product_type_code: Mapped[str] = mapped_column(String(20), nullable=False)
    limit_form_code: Mapped[str] = mapped_column(String(20), nullable=False)
    max_share_pct: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)
    condition_desc: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    source_desc: Mapped[str] = mapped_column(String(4000), nullable=False)
    verification_date: Mapped[datetime.date | None] = mapped_column(Date, nullable=True)
    changed_by_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_ingredient_limit_changed_by",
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
            name="fk_user_account_ingredient_limit_audit_create_by",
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
            name="fk_user_account_ingredient_limit_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class LimitChange(Base):
    __tablename__ = "limit_change"
    __table_args__ = (
        PrimaryKeyConstraint("limit_change_key", name="pk_limit_change"),
        UniqueConstraint("limit_change_uid", name="ak1_limit_change"),
        CheckConstraint("limit_kind_code IN ('legal', 'internal')", name="ck_limit_change_limit_kind_code"),
        CheckConstraint(
            "product_type_code IN ('leave_on', 'rinse_off')", name="ck_limit_change_product_type_code"
        ),
        CheckConstraint(
            "change_type_code IN ('saved', 'verified', 'removed')", name="ck_limit_change_change_type_code"
        ),
        CheckConstraint(
            "previous_limit_form_code IN ('number', 'text', 'not_restricted')",
            name="ck_limit_change_previous_limit_form_code",
        ),
        CheckConstraint(
            "previous_max_share_pct > 0 AND previous_max_share_pct <= 100",
            name="ck_limit_change_previous_max_share_pct",
        ),
        CheckConstraint(
            "char_length(previous_condition_desc) BETWEEN 1 AND 200",
            name="ck_limit_change_previous_condition_desc",
        ),
        CheckConstraint(
            "new_limit_form_code IN ('number', 'text', 'not_restricted')",
            name="ck_limit_change_new_limit_form_code",
        ),
        CheckConstraint(
            "new_max_share_pct > 0 AND new_max_share_pct <= 100", name="ck_limit_change_new_max_share_pct"
        ),
        CheckConstraint(
            "char_length(new_condition_desc) BETWEEN 1 AND 200", name="ck_limit_change_new_condition_desc"
        ),
        CheckConstraint("char_length(source_desc) BETWEEN 1 AND 200", name="ck_limit_change_source_desc"),
        Index("if1_limit_change", "ingredient_key"),
        Index("if2_limit_change", "changed_by_user_account_key"),
        Index("if3_limit_change", "audit_create_by_user_account_key"),
    )

    limit_change_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    limit_change_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    ingredient_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("ingredient.ingredient_key", name="fk_ingredient_limit_change", ondelete="CASCADE"),
        nullable=False,
    )
    limit_kind_code: Mapped[str] = mapped_column(String(20), nullable=False)
    product_type_code: Mapped[str] = mapped_column(String(20), nullable=False)
    change_type_code: Mapped[str] = mapped_column(String(20), nullable=False)
    previous_limit_form_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    previous_max_share_pct: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)
    previous_condition_desc: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    new_limit_form_code: Mapped[str | None] = mapped_column(String(20), nullable=True)
    new_max_share_pct: Mapped[Decimal | None] = mapped_column(Numeric(6, 3), nullable=True)
    new_condition_desc: Mapped[str | None] = mapped_column(String(4000), nullable=True)
    source_desc: Mapped[str] = mapped_column(String(4000), nullable=False)
    verification_date: Mapped[datetime.date | None] = mapped_column(Date, nullable=True)
    changed_by_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_limit_change_changed_by", ondelete="RESTRICT"
        ),
        nullable=True,
    )
    change_ts: Mapped[datetime.datetime] = mapped_column(DateTime(timezone=True), nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_limit_change_audit_create_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
