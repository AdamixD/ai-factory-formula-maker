"""Queries of user accounts."""

from __future__ import annotations

import datetime

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.accounts.models import UserAccount


def get(session: Session, key: int) -> UserAccount:
    return session.execute(select(UserAccount).where(UserAccount.user_account_key == key)).scalar_one()


def by_keys(session: Session, keys: set[int]) -> dict[int, UserAccount]:
    """The accounts of `keys`, by key (the users that records name)."""
    if not keys:
        return {}
    rows = session.execute(select(UserAccount).where(UserAccount.user_account_key.in_(keys))).scalars()
    return {row.user_account_key: row for row in rows}


def now(session: Session) -> datetime.datetime:
    """The transaction's time (PostgreSQL `now()`): every change of one request shares it."""
    return session.execute(select(func.now())).scalar_one()
