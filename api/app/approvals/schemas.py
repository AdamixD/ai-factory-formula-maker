"""The requests of the approval steps in the canon's schemas (tag approval; US-13 research R12, R13).

A refusal of the invariants `approval-text` and `decision-comment` is a `PydanticCustomError` whose
type is the vector's error code, raised at the field: core's problems turn it into `errors[].code`
and its pointer. The answers are the formulas slice's `FormulaVersion` and `Formula`.
"""

from __future__ import annotations

import uuid
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field, ValidationInfo, field_validator

from app.core.jsontypes import JsonBool, Uuid
from app.ingredients.schemas import not_blank, refused

__all__ = [
    "ApprovalInput",
    "ApprovalText",
    "CommentInput",
    "DeviationDecisionInput",
    "DeviationInput",
]

# ---------------------------------------------------------------- invariant `approval-text` (R12)

ApprovalText = Annotated[str, Field(min_length=1, max_length=500), not_blank("approval-text-blank")]
"""A return's comment or a deviation's justification: stored without outer whitespace, never blank."""

TEXT = "Stored without outer whitespace; a text of whitespace only is refused (`approval-text-blank`)."


class CommentInput(BaseModel):
    """A reviewer's comment on a return (FR-13)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    comment_desc: ApprovalText = Field(alias="commentDesc", description=TEXT)


class ApprovalInput(BaseModel):
    """The ingredients whose warnings the approver acknowledges; every warning must be acknowledged (FR-29)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    acknowledged_ingredient_ids: list[Uuid] = Field(
        alias="acknowledgedIngredientIds", json_schema_extra={"uniqueItems": True}
    )

    @field_validator("acknowledged_ingredient_ids")
    @classmethod
    def unique(cls, value: list[uuid.UUID]) -> list[uuid.UUID]:
        if len(set(value)) != len(value):
            raise refused("acknowledgement-repeated", "an ingredient is acknowledged at most once")
        return value


class DeviationInput(BaseModel):
    """A deviation request for one ingredient over its internal limit (FR-15)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    ingredient_id: Uuid = Field(alias="ingredientId")
    justification_desc: ApprovalText = Field(alias="justificationDesc", description=TEXT)


# ---------------------------------------------------------------- invariant `decision-comment` (FR-15)


class DeviationDecisionInput(BaseModel):
    """A rejection needs a comment (FR-15). A refusal of `decision-comment` points to `/decisionCommentDesc`."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    accepted: JsonBool = Field(alias="accepted")
    decision_comment_desc: str | None = Field(
        default=None, alias="decisionCommentDesc", min_length=1, max_length=500, validate_default=True
    )

    @field_validator("decision_comment_desc")
    @classmethod
    def comment_on_rejection(cls, value: str | None, info: ValidationInfo) -> str | None:
        """Stored without outer whitespace, none when blank; a rejection needs one."""
        trimmed = value.strip() if value is not None else ""
        if info.data.get("accepted") is False and not trimmed:
            raise refused("decision-comment-missing", "a rejection needs a comment")
        return trimmed or None
