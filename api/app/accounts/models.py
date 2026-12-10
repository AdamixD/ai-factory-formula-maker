"""The user account (table user_account): the caller's record, created on their first sign-in or write (US-10).

Typed models of docs/generated/schema.sql: names, types, keys, constraints and indexes as there
(core af-fastapi; scripts.db_checks compares them with the migrations)."""

from __future__ import annotations

import datetime
import uuid

from sqlalchemy import (
    BigInteger,
    CheckConstraint,
    DateTime,
    ForeignKey,
    Identity,
    Index,
    PrimaryKeyConstraint,
    String,
    UniqueConstraint,
    Uuid,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base


class UserAccount(Base):
    __tablename__ = "user_account"
    __table_args__ = (
        PrimaryKeyConstraint("user_account_key", name="pk_user_account"),
        UniqueConstraint("subject_id", name="ak1_user_account"),
        UniqueConstraint("user_account_uid", name="ak2_user_account"),
        CheckConstraint("char_length(user_name) BETWEEN 1 AND 200", name="ck_user_account_user_name"),
        CheckConstraint("last_sign_in_ts >= audit_create_ts", name="ck_user_account_last_sign_in_ts"),
        Index("if1_user_account", "audit_create_by_user_account_key"),
        Index("if2_user_account", "audit_update_by_user_account_key"),
    )

    user_account_key: Mapped[int] = mapped_column(BigInteger, Identity(always=True), nullable=False)
    user_account_uid: Mapped[uuid.UUID] = mapped_column(
        Uuid, nullable=False, server_default=func.gen_random_uuid()
    )
    subject_id: Mapped[str] = mapped_column(String(100), nullable=False)
    user_name: Mapped[str | None] = mapped_column(String(200), nullable=True)
    last_sign_in_ts: Mapped[datetime.datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    audit_create_ts: Mapped[datetime.datetime] = mapped_column(
        DateTime(timezone=True), nullable=False, server_default=func.now()
    )
    audit_create_by_user_account_key: Mapped[int] = mapped_column(
        BigInteger,
        ForeignKey(
            "user_account.user_account_key",
            name="fk_user_account_user_account_audit_create_by",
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
            "user_account.user_account_key",
            name="fk_user_account_user_account_audit_update_by",
            ondelete="RESTRICT",
        ),
        nullable=False,
    )
