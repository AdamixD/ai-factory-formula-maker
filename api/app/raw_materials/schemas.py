"""The raw material catalogue in the canon's schemas (tag raw-materials; US-11, research R6, R7).

A refusal of the invariant `raw-material-text` is a `PydanticCustomError` whose type is the
vector's error code, raised at the field: core's problems turn it into `errors[].code` and the
field's pointer.
"""

from __future__ import annotations

import datetime
import uuid
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.accounts.schemas import UserRef
from app.ingredients.schemas import FormulaNumber, PositiveSharePercent, RawMaterialStatus, not_blank

__all__ = [
    "RawMaterial",
    "RawMaterialComposition",
    "RawMaterialInput",
    "RawMaterialStatus",
    "RawMaterialStatusInput",
    "RawMaterialSummary",
    "RawMaterialText",
    "RawMaterialUsage",
]

CODE_PATTERN = r"^S-[0-9]{3,}$"

# ---------------------------------------------------------------- invariant `raw-material-text` (Q4)

RawMaterialText = Annotated[str, not_blank("raw-material-text-blank")]
"""A trade name, function or supplier: stored without outer whitespace, never blank."""

DESCRIPTION = (
    "Stored without outer whitespace; a text of whitespace only is refused (`raw-material-text-blank`)."
)

# ---------------------------------------------------------------- requests


class RawMaterialInput(BaseModel):
    """A raw material form; one ingredient at 100 % in the first release (BR-15)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    trade_name: RawMaterialText = Field(
        alias="tradeName", min_length=1, max_length=120, description=DESCRIPTION
    )
    function_desc: RawMaterialText = Field(
        alias="functionDesc", min_length=1, max_length=80, description=DESCRIPTION
    )
    supplier_name: RawMaterialText = Field(
        alias="supplierName", min_length=1, max_length=120, description=DESCRIPTION
    )
    ingredient_id: uuid.UUID = Field(alias="ingredientId")


class RawMaterialStatusInput(BaseModel):
    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    raw_material_status_code: RawMaterialStatus = Field(alias="rawMaterialStatusCode")


# ---------------------------------------------------------------- responses


class RawMaterialSummary(BaseModel):
    """A row of the catalogue (table raw_material)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    raw_material_code: str = Field(
        alias="rawMaterialCode", pattern=CODE_PATTERN, json_schema_extra={"readOnly": True}
    )
    trade_name: str = Field(alias="tradeName")
    inci_name: str = Field(alias="inciName")
    function_desc: str = Field(alias="functionDesc")
    supplier_name: str = Field(alias="supplierName")
    raw_material_status_code: RawMaterialStatus = Field(alias="rawMaterialStatusCode")
    in_use: bool = Field(alias="inUse")


class RawMaterialComposition(BaseModel):
    """An ingredient of a raw material with its composition share (canon RawMaterialComposition, 0.3.4)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    ingredient_id: uuid.UUID = Field(alias="ingredientId")
    inci_name: str = Field(alias="inciName")
    composition_share_pct: PositiveSharePercent = Field(
        alias="compositionSharePct", description="In % w/w; 100 in the first release (BR-15)."
    )


class RawMaterialUsage(BaseModel):
    """A formula whose versions use a raw material (canon RawMaterialUsage, 0.3.4; BR-14)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    formula_id: uuid.UUID = Field(alias="formulaId")
    formula_num: FormulaNumber = Field(alias="formulaNum")
    formula_name: str = Field(alias="formulaName")
    version_names: list[str] = Field(alias="versionNames", min_length=1)


class RawMaterial(BaseModel):
    """A raw material with its composition and usage (tables raw_material and composition)."""

    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)

    id: uuid.UUID = Field(alias="id", json_schema_extra={"readOnly": True})
    raw_material_code: str = Field(
        alias="rawMaterialCode", pattern=CODE_PATTERN, json_schema_extra={"readOnly": True}
    )
    trade_name: str = Field(alias="tradeName", min_length=1, max_length=120)
    function_desc: str = Field(alias="functionDesc", min_length=1, max_length=80)
    supplier_name: str = Field(alias="supplierName", min_length=1, max_length=120)
    raw_material_status_code: RawMaterialStatus = Field(alias="rawMaterialStatusCode")
    composition: list[RawMaterialComposition] = Field(alias="composition", min_length=1, max_length=1)
    changed_by: UserRef = Field(
        alias="changedBy", description="Who last changed it; the System user for the initial load (FR-03)."
    )
    last_change_ts: datetime.datetime = Field(alias="lastChangeTs")
    used_in: list[RawMaterialUsage] = Field(
        alias="usedIn",
        description="The formulas whose versions use the raw material, by formula number, with the version names newest first.",
    )
