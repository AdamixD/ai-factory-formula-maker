"""The caller's account: created at their sign-in or first write, with a name and a last sign-in.

Spec Q1, Q2; research R1. Core's audit session inserts a missing account from the subject alone
(`audit.user_key`); this service then fills what the subject cannot: the name and the last
sign-in. Until core gives `Principal` the sign-in's name, the name is the directory identifier
(the subject) as a stand-in; `account_name` is the one place to change then.
"""

from __future__ import annotations

from typing import Annotated

from fastapi import Depends

from app.accounts import repository
from app.accounts.models import UserAccount
from app.accounts.schemas import CurrentUser
from app.core import audit
from app.core.audit import AuditedSession
from app.core.auth import Principal, current_principal


def account_name(principal: Principal) -> str:
    """The name an account gets from the sign-in: the subject until core provides a name (Q1)."""
    return principal.subject


class AccountService:
    def __init__(
        self,
        session: AuditedSession,
        principal: Annotated[Principal, Depends(current_principal)],
    ) -> None:
        self.session = session
        self.principal = principal

    def ensure(self, *, signed_in: bool) -> UserAccount:
        """The caller's account, created when missing.

        `signed_in` moves its last sign-in to now and refreshes its name from the sign-in (Q1:
        the name at the latest sign-in); a write fills only a missing name.
        """
        account = repository.get(self.session, audit.user_key(self.session))
        if signed_in or account.user_name is None:
            account.user_name = account_name(self.principal)
        if signed_in or account.last_sign_in_ts is None:
            # The transaction's time, never before the account's audit_create_ts.
            account.last_sign_in_ts = repository.now(self.session)
        self.session.flush()
        return account

    def sign_in(self) -> CurrentUser:
        """`getCurrentUser`: the caller, signed in now (Q2)."""
        account = self.ensure(signed_in=True)
        self.session.commit()
        return CurrentUser.from_row(account, self.principal.roles)
