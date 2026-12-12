"""The local personas of `idp/local.json` hold the roles of their directory group (T-11, FR-005).

Each of the five business roles has one persona with exactly the application roles ADR-0002 maps
to its directory group, in both issuers of the local identity provider, and every one of those
roles is declared in `contracts/idp.yaml`. `viewer` and `service` are the stack's own personas for
its managed smoke test (`tests/test_oidc_smoke.py`) and hold no formula-maker role.
"""

from __future__ import annotations

import json
from pathlib import Path
from typing import Any

import pytest
import yaml

API = Path(__file__).resolve().parents[1]
PERSONAS = API / "idp" / "local.json"
MANIFEST = API.parent / "contracts" / "idp.yaml"

# ADR-0002, Decision Outcome: the application roles of each directory group.
GROUPS = {
    "technologist": {
        "Formula.Viewer",
        "Formula.Reader",
        "Formula.Author",
        "RawMaterial.Reader",
        "Ingredient.Reader",
    },
    "senior-technologist": {
        "Formula.Viewer",
        "Formula.Reader",
        "Formula.Author",
        "Formula.Reviewer",
        "RawMaterial.Reader",
        "RawMaterial.Editor",
        "Ingredient.Reader",
    },
    "head-of-rd": {
        "Formula.Viewer",
        "Formula.Reader",
        "Formula.Reviewer",
        "Deviation.Decider",
        "RawMaterial.Reader",
        "Ingredient.Reader",
    },
    "regulatory": {
        "Formula.Viewer",
        "Formula.Reader",
        "RawMaterial.Reader",
        "Ingredient.Reader",
        "Ingredient.Editor",
    },
    "marketing": {"Formula.Viewer"},
}
STACK_PERSONAS = {"viewer", "service"}


def issuers() -> list[dict[str, Any]]:
    found = json.loads(PERSONAS.read_text(encoding="utf-8"))["tokenCallbacks"]
    assert isinstance(found, list)
    return found


def roles_of(issuer: dict[str, Any]) -> dict[str, set[str]]:
    return {m["match"]: set(m["claims"]["roles"]) for m in issuer["requestMappings"]}


@pytest.mark.parametrize("issuer", issuers(), ids=lambda issuer: str(issuer["issuerId"]))
def test_each_business_role_has_one_persona_with_its_groups_roles(issuer: dict[str, Any]) -> None:
    found = roles_of(issuer)
    assert set(found) == set(GROUPS) | STACK_PERSONAS
    assert {name: found[name] for name in GROUPS} == GROUPS
    business_roles = set().union(*GROUPS.values())
    assert {name: found[name] & business_roles for name in STACK_PERSONAS} == {
        name: set() for name in STACK_PERSONAS
    }


def test_every_persona_role_is_declared_in_the_manifest() -> None:
    manifest = yaml.safe_load(MANIFEST.read_text(encoding="utf-8"))
    declared = {role["name"] for role in manifest["roles"]}
    assert set().union(*GROUPS.values()) == declared
