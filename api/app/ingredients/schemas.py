"""The ingredient dictionary in the canon's schemas (tag ingredients; research R3 to R6).

A refusal of an invariant (`x-invariants`) is a `PydanticCustomError` whose type is the vector's
error code, raised at the field the contract names: core's problems turn the error type into
`errors[].code` and the location into its pointer.
"""

from __future__ import annotations

import datetime
import re
import uuid
from dataclasses import dataclass
from decimal import Decimal
from enum import StrEnum
from typing import Annotated, Any, Literal

from pydantic import (
    AfterValidator,
    BaseModel,
    ConfigDict,
    Field,
    GetCoreSchemaHandler,
    GetJsonSchemaHandler,
    ValidationInfo,
    field_validator,
)
from pydantic.json_schema import JsonSchemaValue
from pydantic_core import CoreSchema, PydanticCustomError, core_schema

from app.accounts.schemas import UserRef
from app.common.types import JsonDate, NamedPattern, today
from app.ingredients.limits import Effective, LimitFormType, LimitKind, ProductType

__all__ = [
    "AffectedVersion",
    "EffectiveLimit",
    "Ingredient",
    "IngredientInput",
    "IngredientRawMaterial",
    "IngredientSummary",
    "Limit",
    "LimitChange",
    "LimitForm",
    "LimitFormType",
    "LimitImpactInput",
    "LimitInput",
    "LimitKind",
    "PositiveSharePercent",
    "ProductType",
    "RawMaterialStatus",
    "SourceDesc",
    "VerificationDate",
]


def refused(code: str, message: str) -> PydanticCustomError:
    """A refusal of an invariant: the error type and its `ctx` code are the vector's error code,
    so the API's `errors[].code` and the registry's `pydantic_check` both name it."""
    return PydanticCustomError(code, message, {"code": code})


# ---------------------------------------------------------------- invariant `share` (BR-03)

POSITIVE_SHARE_PATTERN = (
    r"^(100(\.0{1,3})?|[1-9][0-9]?(\.[0-9]{1,3})?|0\.([1-9][0-9]{0,2}|0[1-9][0-9]?|00[1-9]))$"
)
SHARE_FORMAT = re.compile(r"(0|[1-9][0-9]*)(\.[0-9]{1,3})?")
HUNDRED = Decimal(100)


@dataclass(frozen=True)
class PositiveShare:
    """A share or numeric limit in % w/w above 0 and at most 100, three decimals, as a string.

    It accepts exactly the canon's `PositiveSharePercent` pattern, in two steps so that a refusal
    names the vector's code: not a decimal string → `share-format`; zero → `share-not-positive`;
    above 100 → `share-above-hundred`. A `Decimal` from a model is accepted.
    """

    def parse(self, value: object) -> Decimal:
        if isinstance(value, Decimal):
            value = format(value.normalize() if value.is_finite() else value, "f")
        if not isinstance(value, str) or not SHARE_FORMAT.fullmatch(value):
            raise refused("share-format", "must be a decimal string with at most three decimals")
        share = Decimal(value)
        if share == 0:
            raise refused("share-not-positive", "must be greater than 0")
        if share > HUNDRED:
            raise refused("share-above-hundred", "must be at most 100")
        return share

    def __get_pydantic_core_schema__(self, source: type[Any], handler: GetCoreSchemaHandler) -> CoreSchema:
        # `ref` makes it the canon's named component; its JSON Schema is the canon's (R3).
        return core_schema.no_info_plain_validator_function(
            self.parse,
            ref="PositiveSharePercent",
            json_schema_input_schema=core_schema.str_schema(
                pattern=POSITIVE_SHARE_PATTERN, metadata={"pydantic_js_updates": {"format": "decimal"}}
            ),
            serialization=core_schema.plain_serializer_function_ser_schema(
                lambda value: format(value, "f"), return_schema=core_schema.str_schema()
            ),
        )


PositiveSharePercent = Annotated[Decimal, PositiveShare()]

# ---------------------------------------------------------------- blank texts (spec Q9)


def not_blank(code: str) -> AfterValidator:
    """A validator that trims a text and refuses one of spaces only with `code`."""

    def check(value: str) -> str:
        trimmed = value.strip()
        if not trimmed:
            raise refused(code, "must not be blank")
        return trimmed

    return AfterValidator(check)


InciName = Annotated[str, Field(min_length=1, max_length=120), not_blank("inci-name-blank")]
SourceDesc = Annotated[str, Field(min_length=1, max_length=200), not_blank("limit-source-blank")]

# ---------------------------------------------------------------- invariant `verification-date`


def not_in_future(value: datetime.date, info: ValidationInfo) -> datetime.date:
    if value > today(info):
        raise refused("verification-date-in-future", "must not be after today")
    return value


VerificationDate = Annotated[JsonDate, AfterValidator(not_in_future)]

# ---------------------------------------------------------------- requests


class IngredientInput(BaseModel):
    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    inci_name: InciName = Field(alias="inciName")


class LimitForm(BaseModel):
    """A number, a text condition or not restricted (FR-28; invariant `limit-form`)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    limit_form_code: LimitFormType = Field(alias="limitFormCode")
    max_share_pct: PositiveSharePercent | None = Field(
        default=None,
        alias="maxSharePct",
        validate_default=True,
        description="Present when the form is number; greater than 0, at most 100, three decimal places.",
    )
    condition_desc: str | None = Field(
        default=None,
        alias="conditionDesc",
        min_length=1,
        max_length=200,
        validate_default=True,
        description="Present when the form is text.",
    )

    @field_validator("max_share_pct")
    @classmethod
    def value_fits_form(cls, value: Decimal | None, info: ValidationInfo) -> Decimal | None:
        form = info.data.get("limit_form_code")
        if form == LimitFormType.NUMBER and value is None:
            raise refused("limit-value-missing", "a numeric limit needs its value")
        if form is not None and form != LimitFormType.NUMBER and value is not None:
            raise refused("limit-value-not-allowed", "only a numeric limit has a value")
        return value

    @field_validator("condition_desc")
    @classmethod
    def condition_fits_form(cls, value: str | None, info: ValidationInfo) -> str | None:
        form = info.data.get("limit_form_code")
        if form == LimitFormType.TEXT and (value is None or not value.strip()):
            raise refused("limit-condition-missing", "a text condition needs its text")
        if form is not None and form != LimitFormType.TEXT and value is not None:
            raise refused("limit-condition-not-allowed", "only a text condition has a text")
        return value


def limit_form_ref(handler: GetJsonSchemaHandler) -> JsonSchemaValue:
    """The `$ref` of LimitForm, the canon's base of LimitInput and LimitImpactInput."""
    return handler(core_schema.definition_reference_schema(LimitForm.__pydantic_core_schema__["ref"]))


class LimitInput(LimitForm):
    """The canon's `allOf: [LimitForm, {sourceDesc, verificationDate}]`."""

    source_desc: SourceDesc = Field(alias="sourceDesc")
    verification_date: VerificationDate = Field(alias="verificationDate", description="Never in the future.")

    @classmethod
    def __get_pydantic_json_schema__(
        cls, schema: CoreSchema, handler: GetJsonSchemaHandler
    ) -> JsonSchemaValue:
        flat = handler.resolve_ref_schema(handler(schema))
        own = ["sourceDesc", "verificationDate"]
        return {
            "allOf": [
                limit_form_ref(handler),
                {
                    "type": "object",
                    "required": [name for name in flat.get("required", []) if name in own],
                    "properties": {name: flat["properties"][name] for name in own},
                },
            ]
        }


class LimitImpactInput(LimitForm):
    """The canon's `LimitImpactInput`: a LimitForm."""

    @classmethod
    def __get_pydantic_json_schema__(
        cls, schema: CoreSchema, handler: GetJsonSchemaHandler
    ) -> JsonSchemaValue:
        return limit_form_ref(handler)


# ---------------------------------------------------------------- responses


class RawMaterialStatus(StrEnum):
    ACTIVE = "active"
    INACTIVE = "inactive"


FormulaNumber = Annotated[str, NamedPattern("FormulaNumber", r"^[A-ZĄĆĘŁŃÓŚŹŻ]{1,4}-[0-9]{1,4}$")]


class EffectiveLimitCondition(BaseModel):
    """A text condition to acknowledge (canon EffectiveLimitCondition, named in 0.3.3)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    limit_kind_code: LimitKind = Field(alias="limitKindCode")
    condition_desc: str = Field(alias="conditionDesc", max_length=200)


class EffectiveLimit(BaseModel):
    """The limit that applies for a product type (BR-05)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    applied_limit_state_code: Literal["missing", "not_restricted", "number", "text"] = Field(
        alias="appliedLimitStateCode"
    )
    max_share_pct: PositiveSharePercent | None = Field(default=None, alias="maxSharePct")
    limit_kind_code: LimitKind | None = Field(default=None, alias="limitKindCode")
    conditions: list[EffectiveLimitCondition] = Field(default_factory=list, alias="conditions")

    @classmethod
    def of(cls, effective: Effective) -> EffectiveLimit:
        return cls(
            applied_limit_state_code=effective.state.value,
            max_share_pct=effective.max_share_pct,
            limit_kind_code=effective.limit_kind_code,
            conditions=[
                EffectiveLimitCondition(limit_kind_code=c.limit_kind_code, condition_desc=c.condition_desc)
                for c in effective.conditions
            ],
        )


class IngredientSummary(BaseModel):
    """A row of the ingredient dictionary (table ingredient)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    inci_name: str = Field(alias="inciName")
    leave_on: EffectiveLimit = Field(alias="leaveOn")
    rinse_off: EffectiveLimit = Field(alias="rinseOff")
    verification_date: datetime.date | None = Field(alias="verificationDate")
    to_verify: bool = Field(alias="toVerify")
    raw_material_count: int = Field(alias="rawMaterialCount", ge=0)


class Limit(BaseModel):
    """A limit of an ingredient (table ingredient_limit)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    limit_kind_code: LimitKind = Field(alias="limitKindCode")
    product_type_code: ProductType = Field(alias="productTypeCode")
    limit_form_code: LimitFormType = Field(alias="limitFormCode")
    max_share_pct: PositiveSharePercent | None = Field(alias="maxSharePct")
    condition_desc: str | None = Field(alias="conditionDesc", max_length=200)
    source_desc: str = Field(alias="sourceDesc", min_length=1, max_length=200)
    verification_date: datetime.date | None = Field(alias="verificationDate")
    changed_by: UserRef | None = Field(alias="changedBy")
    last_change_ts: datetime.datetime = Field(alias="lastChangeTs")


class IngredientRawMaterial(BaseModel):
    """A raw material that consists of the ingredient (canon IngredientRawMaterial, named in 0.3.3)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id")
    raw_material_code: str = Field(alias="rawMaterialCode", pattern=r"^S-[0-9]{3,}$")
    trade_name: str = Field(alias="tradeName")
    raw_material_status_code: RawMaterialStatus = Field(alias="rawMaterialStatusCode")


class Ingredient(BaseModel):
    """An ingredient with its limits (tables ingredient and ingredient_limit)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    inci_name: str = Field(alias="inciName", min_length=1, max_length=120)
    limits: list[Limit] = Field(alias="limits")
    changed_by: UserRef | None = Field(alias="changedBy")
    last_change_ts: datetime.datetime = Field(alias="lastChangeTs")
    raw_materials: list[IngredientRawMaterial] = Field(
        alias="rawMaterials", description="The raw materials that consist of the ingredient."
    )


class LimitChange(BaseModel):
    """One save, verification or removal of a limit (table limit_change; FR-39)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    limit_kind_code: LimitKind = Field(alias="limitKindCode")
    product_type_code: ProductType = Field(alias="productTypeCode")
    change_type_code: Literal["saved", "verified", "removed"] = Field(alias="changeTypeCode")
    previous: LimitForm | None = Field(alias="previous")
    new: LimitForm | None = Field(alias="new")
    source_desc: str = Field(alias="sourceDesc", min_length=1, max_length=200)
    verification_date: datetime.date | None = Field(alias="verificationDate")
    changed_by: UserRef | None = Field(alias="changedBy")
    change_ts: datetime.datetime = Field(alias="changeTs")


class AffectedVersion(BaseModel):
    """A version in force that a limit change would flag."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    formula_id: uuid.UUID = Field(alias="formulaId")
    formula_num: FormulaNumber = Field(alias="formulaNum")
    version_seq_num: int = Field(alias="versionSeqNum", ge=1)
