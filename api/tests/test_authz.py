"""The product's per-object rules (app/authz.py): deny by default until a rule allows."""

from __future__ import annotations

import pytest

from app.authz import (
    AUTHOR_STEP,
    CHANGE_DRAFT,
    FOUR_EYES,
    DraftAuthor,
    Forbidden,
    VersionEditors,
    authorize,
    ensure,
)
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


def test_only_the_author_takes_an_author_step() -> None:
    author = Principal(subject="tech-1", roles=frozenset({"Formula.Author"}))
    other = Principal(subject="tech-2", roles=frozenset({"Formula.Author"}))
    version = DraftAuthor(author_subject="tech-1")
    assert authorize(author, AUTHOR_STEP, version)
    assert not authorize(other, AUTHOR_STEP, version)
    assert not authorize(author, AUTHOR_STEP, VersionEditors(frozenset()))


def test_no_editor_approves_or_decides_whatever_roles_they_hold() -> None:
    editors = VersionEditors(frozenset({"tech-1", "senior-1"}))
    reviewer = Principal(subject="senior-2", roles=frozenset({"Formula.Reviewer"}))
    editor = Principal(subject="senior-1", roles=frozenset({"Formula.Reviewer", "Deviation.Decider"}))
    assert authorize(reviewer, FOUR_EYES, editors)
    assert not authorize(editor, FOUR_EYES, editors)
    with pytest.raises(Forbidden):
        ensure(editor, FOUR_EYES, editors)
    assert not authorize(reviewer, FOUR_EYES, DraftAuthor(author_subject="tech-1"))
