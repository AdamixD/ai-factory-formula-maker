"""Per-object authorisation: the product's one `authorize()` (ADR-0045, OWASP API1).

`require_role("<Object>.<Role>")` (app.core.auth) decides per operation; this function decides
per object: ownership, state, four-eyes approval. It refuses by default - add a rule per
action and resource type, each with unit tests in tests/test_authz.py. A service calls it
before it returns or changes an object, and a refusal answers 403 (`Forbidden`).
"""

from __future__ import annotations

from dataclasses import dataclass
from http import HTTPStatus

from app.core.auth import Principal
from app.core.problems import DomainError


class Forbidden(DomainError):
    def __init__(self, action: str) -> None:
        super().__init__(
            "forbidden", f"The action {action} is not allowed on this object.", HTTPStatus.FORBIDDEN
        )


CHANGE_DRAFT = "change-draft"


@dataclass(frozen=True)
class DraftAuthor:
    """A formula version as the rule `change-draft` reads it: the subject of its author."""

    author_subject: str


def authorize(principal: Principal, action: str, resource: object) -> bool:
    """True when `principal` may do `action` on `resource`; deny by default.

    `change-draft` on a `DraftAuthor`: only the draft's author changes its composition, phases and
    product type (US-12 Q1, BR-09); another author takes it over instead (US-13).
    """
    if action == CHANGE_DRAFT and isinstance(resource, DraftAuthor):
        return principal.subject == resource.author_subject
    return False


def ensure(principal: Principal, action: str, resource: object) -> None:
    if not authorize(principal, action, resource):
        raise Forbidden(action)
