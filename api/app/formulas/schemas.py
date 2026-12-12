"""Formulas, their versions and variants in the canon's schemas (tag formulas; US-12 research R9-R11).

A refusal of the invariant `formula-name` is a `PydanticCustomError` whose type is the vector's
error code, raised at the field: core's problems turn it into `errors[].code` and its pointer.
"""

from __future__ import annotations

import datetime
import uuid
from enum import StrEnum
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

from app.accounts.schemas import UserRef
from app.common.types import SharePercent
from app.ingredients.limits import ProductType
from app.ingredients.schemas import FormulaNumber, not_blank

__all__ = [
    "DEVIATION_STATUS",
    "EVENT_TYPE",
    "FORMULA_STATUS",
    "Acknowledgement",
    "Deviation",
    "DeviationStatus",
    "EventType",
    "Formula",
    "FormulaCopySource",
    "FormulaInForce",
    "FormulaInProgress",
    "FormulaInput",
    "FormulaName",
    "FormulaStatus",
    "FormulaSummary",
    "FormulaVersion",
    "FormulaVersionInput",
    "RelatedFormulaVersion",
    "VariantInput",
    "VersionEvent",
    "VersionStatus",
]


FormulaStatus = Literal["in_use", "discarded"]
DeviationStatus = Literal["requested", "accepted", "rejected", "lapsed", "expired"]


class VersionStatus(StrEnum):
    DRAFT = "draft"
    SUBMITTED = "submitted"
    APPROVED = "approved"
    SUPERSEDED = "superseded"
    NOT_SELECTED = "not_selected"
    DISCARDED = "discarded"


# ---------------------------------------------------------------- invariant `formula-name` (Q8)

FormulaName = Annotated[str, Field(min_length=1, max_length=120), not_blank("formula-name-blank")]
"""A formula's name: stored without outer whitespace, never blank."""

# ---------------------------------------------------------------- requests


class FormulaInput(BaseModel):
    """A new formula (table formula; FR-06)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    formula_num: FormulaNumber = Field(alias="formulaNum")
    formula_name: FormulaName = Field(
        alias="formulaName",
        description="Stored without outer whitespace; a name of whitespace only is refused (`formula-name-blank`).",
    )
    product_type_code: ProductType = Field(alias="productTypeCode")


class FormulaVersionInput(BaseModel):
    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    product_type_code: ProductType = Field(alias="productTypeCode")


class VariantInput(BaseModel):
    """The version a new variant is copied from (FR-32)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    source_formula_version_id: uuid.UUID = Field(alias="sourceFormulaVersionId")


# ---------------------------------------------------------------- the formula list


class FormulaInForce(BaseModel):
    """The version in force of a formula as the list shows it."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    version_seq_num: int = Field(alias="versionSeqNum", ge=1)
    approval_ts: datetime.datetime = Field(alias="approvalTs")
    not_compliant_flag: bool = Field(
        alias="notCompliantFlag", description="The compliance flag (FR-37, BR-16)."
    )


WorkState = Literal["deviation", "submitted", "draft"]


class FormulaInProgress(BaseModel):
    """The open variants of a formula as the list shows them (FR-32)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    version_seq_num: int = Field(alias="versionSeqNum", ge=1)
    variant_letter_code: str | None = Field(
        alias="variantLetterCode",
        pattern=r"^[A-Z]$",
        description="The letter of a single open variant; null when there are several.",
    )
    count: int = Field(alias="count", ge=1)
    version_status_code: Literal["draft", "submitted"] = Field(alias="versionStatusCode")
    work_states: list[WorkState] = Field(alias="workStates", min_length=1)


class FormulaSummary(BaseModel):
    """A formula as the formula list shows it (tables formula, formula_version; compliance flag)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    formula_num: FormulaNumber = Field(alias="formulaNum")
    formula_name: str = Field(alias="formulaName")
    product_type_code: ProductType = Field(alias="productTypeCode")
    current: FormulaInForce | None = Field(alias="current")
    in_progress: FormulaInProgress | None = Field(alias="inProgress")
    author: str | None = Field(alias="author")
    last_change_ts: datetime.datetime | None = Field(alias="lastChangeTs")
    deviation_pending: bool = Field(alias="deviationPending")


# ---------------------------------------------------------------- a formula and its versions


class Deviation(BaseModel):
    """A deviation request and its decision (table deviation; requested in US-13)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    ingredient_id: uuid.UUID = Field(alias="ingredientId")
    inci_name: str = Field(alias="inciName")
    deviation_status_code: DeviationStatus = Field(alias="deviationStatusCode")
    ingredient_total_share_pct: SharePercent = Field(alias="ingredientTotalSharePct")
    justification_desc: str = Field(alias="justificationDesc", min_length=1, max_length=500)
    requested_by: UserRef = Field(alias="requestedBy")
    request_ts: datetime.datetime = Field(alias="requestTs")
    decided_by: UserRef | None = Field(alias="decidedBy")
    decision_ts: datetime.datetime | None = Field(alias="decisionTs")
    decision_comment_desc: str | None = Field(alias="decisionCommentDesc", min_length=1, max_length=500)


class Acknowledgement(BaseModel):
    """A warning acknowledgement (table warning_acknowledgement; given in US-13)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    ingredient_id: uuid.UUID = Field(alias="ingredientId")
    inci_name: str = Field(alias="inciName")
    given_by: UserRef = Field(alias="givenBy")
    acknowledgement_ts: datetime.datetime = Field(alias="acknowledgementTs")


class RelatedFormulaVersion(BaseModel):
    """A version a history entry refers to, with its formula number and version name."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id")
    formula_num: FormulaNumber = Field(alias="formulaNum")
    version_name: str = Field(alias="versionName")


EventType = Literal[
    "created",
    "copied",
    "submitted",
    "withdrawn",
    "returned",
    "deviation_requested",
    "deviation_accepted",
    "deviation_rejected",
    "deviation_expired",
    "approved",
    "superseded",
    "not_selected",
    "taken_over",
    "discarded",
]

# A status code read from the database (a `str` column whose CHECK constraint holds the same codes),
# checked against the canon's codes and typed for the response models.
FORMULA_STATUS: TypeAdapter[FormulaStatus] = TypeAdapter(FormulaStatus)
DEVIATION_STATUS: TypeAdapter[DeviationStatus] = TypeAdapter(DeviationStatus)
EVENT_TYPE: TypeAdapter[EventType] = TypeAdapter(EventType)


class VersionEvent(BaseModel):
    """One step in the life of a version (table version_event; NFR-02)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    version_event_type_code: EventType = Field(alias="versionEventTypeCode")
    performed_by: UserRef = Field(alias="performedBy")
    event_ts: datetime.datetime = Field(alias="eventTs")
    comment_desc: str | None = Field(default=None, alias="commentDesc", max_length=500)
    ingredient_id: uuid.UUID | None = Field(default=None, alias="ingredientId")
    inci_name: str | None = Field(default=None, alias="inciName")
    ingredient_total_share_pct: SharePercent | None = Field(default=None, alias="ingredientTotalSharePct")
    related_formula_version: RelatedFormulaVersion | None = Field(default=None, alias="relatedFormulaVersion")
    previous_author: UserRef | None = Field(default=None, alias="previousAuthor")
    acknowledged: list[str] = Field(
        default_factory=list,
        alias="acknowledged",
        description="The INCI names acknowledged with an approval.",
    )


class FormulaVersion(BaseModel):
    """One formula version or variant (tables formula_version, formula_version_editor, deviation,
    warning_acknowledgement, version_event; compliance flag)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    version_seq_num: int = Field(alias="versionSeqNum", ge=1)
    variant_letter_code: str | None = Field(alias="variantLetterCode", pattern=r"^[A-Z]$")
    version_status_code: VersionStatus = Field(alias="versionStatusCode")
    product_type_code: ProductType = Field(alias="productTypeCode")
    author: UserRef = Field(alias="author")
    audit_create_ts: datetime.datetime = Field(alias="auditCreateTs")
    last_change_ts: datetime.datetime = Field(alias="lastChangeTs")
    approved_by: UserRef | None = Field(alias="approvedBy")
    approval_ts: datetime.datetime | None = Field(alias="approvalTs")
    discarded_by: UserRef | None = Field(default=None, alias="discardedBy")
    discard_ts: datetime.datetime | None = Field(default=None, alias="discardTs")
    source_formula_version_id: uuid.UUID | None = Field(
        default=None, alias="sourceFormulaVersionId", description="The version the variant was started from."
    )
    not_compliant_flag: bool = Field(alias="notCompliantFlag")
    editors: list[UserRef] = Field(alias="editors")
    deviations: list[Deviation] = Field(alias="deviations")
    acknowledgements: list[Acknowledgement] = Field(alias="acknowledgements")
    history: list[VersionEvent] = Field(alias="history")


class FormulaCopySource(BaseModel):
    """The formula number and version name a copy was made from (FR-22, BR-26)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    formula_num: FormulaNumber = Field(alias="formulaNum")
    version_name: str = Field(alias="versionName", examples=["v3 B"])


class Formula(BaseModel):
    """A formula with its versions, newest first (tables formula, formula_version)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    formula_num: FormulaNumber = Field(alias="formulaNum")
    formula_name: str = Field(alias="formulaName", min_length=1, max_length=120)
    formula_status_code: FormulaStatus = Field(alias="formulaStatusCode")
    copied_from: FormulaCopySource | None = Field(alias="copiedFrom")
    versions: list[FormulaVersion] = Field(alias="versions", min_length=1)
