"""The raw material catalogue (tables raw_material, composition); US-11 builds its operations, US-10 reads it.

Typed models of docs/generated/schema.sql: names, types, keys, constraints and indexes as there
(core af-fastapi; scripts.db_checks compares them with the migrations)."""

from __future__ import annotations

import datetime
import uuid
from decimal import Decimal

from sqlalchemy import (
    BigInteger,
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


class RawMaterial(Base):
    __tablename__ = "raw_material"
    __table_args__ = (
        PrimaryKeyConstraint("raw_material_key", name="pk_raw_material"),
        UniqueConstraint("raw_material_code", name="ak1_raw_material"),
        UniqueConstraint("raw_material_uid", name="ak2_raw_material"),
        CheckConstraint("raw_material_code ~ '^S-[0-9]{3,}$'", name="ck_raw_material_raw_material_code"),
        CheckConstraint("char_length(trade_name) BETWEEN 1 AND 120", name="ck_raw_material_trade_name"),
        CheckConstraint("char_length(function_desc) BETWEEN 1 AND 80", name="ck_raw_material_function_desc"),
        CheckConstraint("char_length(supplier_name) BETWEEN 1 AND 120", name="ck_raw_material_supplier_name"),
        CheckConstraint(
            "raw_material_status_code IN ('active', 'inactive')",
            name="ck_raw_material_raw_material_status_code",
        ),
        Index("if1_raw_material", "changed_by_user_account_key"),
        Index("if2_raw_material", "audit_create_by_user_account_key"),
        Index("if3_raw_material", "audit_update_by_user_account_key"),
    )

    raw_material_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    raw_material_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    raw_material_code: Mapped[str] = mapped_column(String(20), nullable=False)
    trade_name: Mapped[str] = mapped_column(String(200), nullable=False)
    function_desc: Mapped[str] = mapped_column(String(4000), nullable=False)
    supplier_name: Mapped[str] = mapped_column(String(200), nullable=False)
    raw_material_status_code: Mapped[str] = mapped_column(String(20), nullable=False)
    changed_by_user_account_key: Mapped[int | None] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key, name="fk_user_account_raw_material_changed_by", ondelete="RESTRICT"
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
            name="fk_user_account_raw_material_audit_create_by",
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
            name="fk_user_account_raw_material_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )


class Composition(Base):
    __tablename__ = "composition"
    __table_args__ = (
        PrimaryKeyConstraint("raw_material_key", "ingredient_key", name="pk_composition"),
        CheckConstraint(
            "composition_share_pct > 0 AND composition_share_pct <= 100",
            name="ck_composition_composition_share_pct",
        ),
        Index("if1_composition", "raw_material_key"),
        Index("if2_composition", "ingredient_key"),
        Index("if3_composition", "audit_create_by_user_account_key"),
        Index("if4_composition", "audit_update_by_user_account_key"),
    )

    raw_material_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey("raw_material.raw_material_key", name="fk_raw_material_composition", ondelete="CASCADE"),
        nullable=False,
    )
    ingredient_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(Ingredient.ingredient_key, name="fk_ingredient_composition", ondelete="RESTRICT"),
        nullable=False,
    )
    composition_share_pct: Mapped[Decimal] = mapped_column(Numeric(6, 3), nullable=False)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            UserAccount.user_account_key,
            name="fk_user_account_composition_audit_create_by",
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
            name="fk_user_account_composition_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
