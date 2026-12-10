"""The draft composition in the canon's schemas (tag compositions; US-12 research R2-R4, R11).

A refusal of the invariant `line-share` is a `PydanticCustomError` whose type is the vector's
error code, raised at `lineSharePct` (the canon's FormulaLineInput description).
"""

from __future__ import annotations

import uuid
from decimal import Decimal
from enum import StrEnum
from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, ValidationInfo, field_validator

from app.common.types import SharePercent, ShareSum
from app.ingredients.limits import LimitKind
from app.ingredients.schemas import EffectiveLimit, PositiveSharePercent, RawMaterialStatus, refused

__all__ = [
    "AppliedLimit",
    "Composition",
    "ExceededLimit",
    "FormulaLine",
    "FormulaLineInput",
    "IngredientCheck",
    "LineRawMaterial",
    "MoveInput",
    "Phase",
    "PhaseInput",
    "PhaseLetter",
    "Total",
]


class PhaseLetter(StrEnum):
    """The phase letter as a value of the validation rule Phase Letter; displayed as A-E (BR-13)."""

    A = "a"
    B = "b"
    C = "c"
    D = "d"
    E = "e"


PhaseDesc = Annotated[str, Field(max_length=60), AfterValidator(str.strip)]
"""A phase description, stored without outer whitespace; it may be empty (Q5)."""

# ---------------------------------------------------------------- requests


class PhaseInput(BaseModel):
    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    phase_desc: PhaseDesc = Field(alias="phaseDesc")


class MoveInput(BaseModel):
    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    direction: Literal["up", "down"] = Field(alias="direction")


class FormulaLineInput(BaseModel):
    """A line form; the share is required unless the line is q.s. (BR-02; invariant `line-share`)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    phase_letter_code: PhaseLetter = Field(alias="phaseLetterCode")
    raw_material_id: uuid.UUID = Field(alias="rawMaterialId")
    qs_flag: bool = Field(alias="qsFlag")
    line_share_pct: PositiveSharePercent | None = Field(
        alias="lineSharePct",
        description="In % w/w, greater than 0, at most 100, three decimal places; null for the q.s. line.",
    )

    @field_validator("line_share_pct")
    @classmethod
    def share_fits_qs(cls, value: Decimal | None, info: ValidationInfo) -> Decimal | None:
        qs = info.data.get("qs_flag")
        if qs is False and value is None:
            raise refused("line-share-missing", "a line needs its share unless it is q.s.")
        if qs is True and value is not None:
            raise refused("qs-line-share-given", "the q.s. line's share is computed")
        return value


# ---------------------------------------------------------------- responses


class LineRawMaterial(BaseModel):
    """The raw material of a line as the catalogue describes it now."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id")
    raw_material_code: str = Field(alias="rawMaterialCode", pattern=r"^S-[0-9]{3,}$")
    trade_name: str = Field(alias="tradeName")
    inci_name: str = Field(alias="inciName")
    function_desc: str = Field(alias="functionDesc")
    raw_material_status_code: RawMaterialStatus = Field(alias="rawMaterialStatusCode")


class FormulaLine(BaseModel):
    """A formula line (table formula_line)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    raw_material: LineRawMaterial = Field(alias="rawMaterial")
    line_share_pct: SharePercent | None = Field(
        alias="lineSharePct",
        description="The share in % w/w; for the q.s. line the computed share, null when the other lines exceed 100 %.",
    )
    qs_flag: bool = Field(alias="qsFlag")


class Phase(BaseModel):
    """A phase with its lines in their order (tables phase and formula_line)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    phase_letter_code: PhaseLetter = Field(alias="phaseLetterCode")
    phase_desc: str = Field(alias="phaseDesc", max_length=60)
    lines: list[FormulaLine] = Field(alias="lines")


class ExceededLimit(BaseModel):
    """The limit an ingredient total exceeds and by how much (FR-10)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    limit_kind_code: LimitKind = Field(alias="limitKindCode")
    max_share_pct: PositiveSharePercent = Field(alias="maxSharePct")
    excess_share_pct: SharePercent = Field(alias="excessSharePct")


class IngredientCheck(BaseModel):
    """The limit check of one ingredient of a version (computed value limit_check)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    ingredient_id: uuid.UUID = Field(alias="ingredientId")
    inci_name: str = Field(alias="inciName")
    ingredient_total_share_pct: SharePercent = Field(alias="ingredientTotalSharePct")
    limit: EffectiveLimit = Field(alias="limit")
    exceeded: ExceededLimit | None = Field(alias="exceeded")
    limit_warning_code: Literal["missing", "text", None] = Field(
        alias="limitWarningCode", json_schema_extra={"type": ["string", "null"]}
    )


class AppliedLimit(BaseModel):
    """An applied limit recorded at approval (table applied_limit)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    ingredient_id: uuid.UUID = Field(alias="ingredientId")
    inci_name: str = Field(alias="inciName")
    limit: EffectiveLimit = Field(alias="limit")


class Total(BaseModel):
    """The total of the version's lines (FR-09, BR-01, BR-02)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    total_share_pct: ShareSum = Field(
        alias="totalSharePct", description="In % w/w; with overflow, the sum of the lines other than q.s."
    )
    status: Literal["within", "missing", "excess", "overflow"] = Field(alias="status")
    difference_share_pct: ShareSum = Field(
        alias="differenceSharePct", description="The distance from 100 % in % w/w."
    )
    qs_share_pct: SharePercent | None = Field(
        alias="qsSharePct",
        description="The computed share of the q.s. line; null without one or on overflow.",
    )


class Composition(BaseModel):
    """The formula composition of a version with its live total and limit check."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    formula_version_id: uuid.UUID = Field(alias="formulaVersionId")
    phases: list[Phase] = Field(alias="phases", min_length=1, max_length=5)
    total: Total = Field(alias="total")
    checks: list[IngredientCheck] = Field(alias="checks")
    applied_limits: list[AppliedLimit] | None = Field(
        alias="appliedLimits",
        description="The limits applied at approval; null for a version never approved (BR-16).",
    )
