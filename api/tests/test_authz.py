"""The product's per-object rules (app/authz.py): deny by default until a rule allows."""

from __future__ import annotations

import pytest

from app.authz import CHANGE_DRAFT, DraftAuthor, Forbidden, authorize, ensure
from app.core.auth import Principal


def test_deny_by_default() -> None:
    principal = Principal(subject="someone", roles=frozenset({"Example.Author"}))
    assert not authorize(principal, "read", object())
    with pytest.raises(Forbidden):
        ensure(principal, "read", object())


def test_only_the_author_changes_a_draft() -> None:
    author = Principal(subject="tech-1", roles=frozenset({"Formula.Author"}))
    other = Principal(subject="tech-2", roles=frozenset({"Formula.Author", "Formula.Reviewer"}))
    draft = DraftAuthor(author_subject="tech-1")
    assert authorize(author, CHANGE_DRAFT, draft)
    assert not authorize(other, CHANGE_DRAFT, draft)
    with pytest.raises(Forbidden):
        ensure(other, CHANGE_DRAFT, draft)


def test_change_draft_needs_a_draft_author_resource() -> None:
    author = Principal(subject="tech-1", roles=frozenset({"Formula.Author"}))
    assert not authorize(author, CHANGE_DRAFT, object())
    assert not authorize(author, "read", DraftAuthor(author_subject="tech-1"))
