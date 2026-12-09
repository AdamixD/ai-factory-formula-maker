"""The signed-in user and how records name a user (canon schemas CurrentUser, UserRef, Role)."""

from __future__ import annotations

import uuid
from collections.abc import Iterable
from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

from app.accounts import models


class Role(StrEnum):
    """An application role, a scope of the `oauth2` scheme (ADR-0002)."""

    FORMULA_VIEWER = "Formula.Viewer"
    FORMULA_READER = "Formula.Reader"
    FORMULA_AUTHOR = "Formula.Author"
    FORMULA_REVIEWER = "Formula.Reviewer"
    DEVIATION_DECIDER = "Deviation.Decider"
    RAW_MATERIAL_READER = "RawMaterial.Reader"
    RAW_MATERIAL_EDITOR = "RawMaterial.Editor"
    INGREDIENT_READER = "Ingredient.Reader"
    INGREDIENT_EDITOR = "Ingredient.Editor"


def known_roles(roles: Iterable[str]) -> list[Role]:
    """The roles the canon names, in its order; any other role of a token is left out (R2)."""
    held = set(roles)
    return [role for role in Role if role.value in held]


class UserRef(BaseModel):
    """A user as a record names them (table user_account)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    user_name: str = Field(alias="userName", min_length=1, max_length=200)

    @classmethod
    def from_row(cls, row: models.UserAccount) -> UserRef:
        # Every account the API shows has a name: the request that creates it fills it (R1).
        return cls(id=row.user_account_uid, user_name=row.user_name or row.subject_id)


class CurrentUser(BaseModel):
    """The signed-in user with the application roles their token carries (ADR-0002)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    user_name: str = Field(alias="userName", min_length=1, max_length=200)
    roles: list[Role] = Field(alias="roles", min_length=1, json_schema_extra={"uniqueItems": True})

    @classmethod
    def from_row(cls, row: models.UserAccount, roles: Iterable[str]) -> CurrentUser:
        return cls(
            id=row.user_account_uid,
            user_name=row.user_name or row.subject_id,
            roles=known_roles(roles),
        )
