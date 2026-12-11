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
AUTHOR_STEP = "author-step"
FOUR_EYES = "four-eyes"


@dataclass(frozen=True)
class DraftAuthor:
    """A formula version as the rules `change-draft` and `author-step` read it: the subject of its
    author."""

    author_subject: str


@dataclass(frozen=True)
class VersionEditors:
    """A formula version as the rule `four-eyes` reads it: the subjects of its editors (BR-09)."""

    editor_subjects: frozenset[str]


def authorize(principal: Principal, action: str, resource: object) -> bool:
    """True when `principal` may do `action` on `resource`; deny by default.

    - `change-draft` on a `DraftAuthor`: only the draft's author changes its composition, phases
      and product type (US-12 Q1, BR-09); another author takes it over instead (US-13).
    - `author-step` on a `DraftAuthor`: only the version's author submits, withdraws, requests a
      deviation for or discards it (US-13 research R3).
    - `four-eyes` on `VersionEditors`: nobody who edited the version approves, returns it or
      decides its deviations, whatever roles they hold (BR-09; US-13 research R3, R4).
    """
    if action in (CHANGE_DRAFT, AUTHOR_STEP) and isinstance(resource, DraftAuthor):
        return principal.subject == resource.author_subject
    if action == FOUR_EYES and isinstance(resource, VersionEditors):
        return principal.subject not in resource.editor_subjects
    return False


def ensure(principal: Principal, action: str, resource: object) -> None:
    if not authorize(principal, action, resource):
        raise Forbidden(action)
