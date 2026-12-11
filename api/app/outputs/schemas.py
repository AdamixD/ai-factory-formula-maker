"""The canon's schemas of the outputs (US-14): `BatchSize`, `WholeGramBatchSize`,
`FormulaSheetExportInput`, `SheetLine`, `SheetPhase`, `SheetSupersession`, `SheetDeviation`,
`FormulaSheet` and `InciList` (research R1, R6)."""

from __future__ import annotations

import datetime
import re
import uuid
from dataclasses import dataclass
from decimal import Decimal
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field, GetCoreSchemaHandler
from pydantic_core import CoreSchema, core_schema

from app.accounts.schemas import UserRef
from app.common.types import NamedDecimal, SharePercent, ShareSum
from app.compositions.schemas import PhaseLetter
from app.ingredients.limits import ProductType
from app.ingredients.schemas import FormulaNumber, refused

MIN_BATCH = Decimal(1)
MAX_BATCH = Decimal(1_000_000)

GramQuantity = Annotated[
    Decimal,
    NamedDecimal(
        r"^[0-9]{1,7}(\.[0-9])?$",
        name="GramQuantity",
        description="A mass in grams with one decimal place, as a string (domain Gram Quantity, BR-17).",
    ),
]


@dataclass(frozen=True)
class RangedGrams:
    """A batch size in grams, refused with a vector's codes (`batch-size`, `export-batch-size`).

    It accepts exactly the canon's pattern of `name`, in two steps so that a refusal names the
    vector's code: not a decimal string of its form → `format_code`; below 1 g →
    `batch-size-below-minimum`; above 1 000 kg → `batch-size-above-maximum`. A `Decimal` from the
    application's own code is accepted.
    """

    name: str
    pattern: str
    form: str
    format_code: str
    description: str

    def parse(self, value: object) -> Decimal:
        if isinstance(value, Decimal):  # from our own code, never from JSON
            value = format(value.normalize() if value.is_finite() else value, "f")
        if not isinstance(value, str) or not re.fullmatch(self.form, value):
            raise refused(self.format_code, "must be a decimal string of grams in the batch size's form")
        size = Decimal(value)
        if size < MIN_BATCH:
            raise refused("batch-size-below-minimum", "must be at least 1 g")
        if size > MAX_BATCH:
            raise refused("batch-size-above-maximum", "must be at most 1 000 kg")
        return size

    def __get_pydantic_core_schema__(self, source: type[Any], handler: GetCoreSchemaHandler) -> CoreSchema:
        return core_schema.no_info_plain_validator_function(
            self.parse,
            ref=self.name,
            json_schema_input_schema=core_schema.str_schema(
                pattern=self.pattern,
                metadata={"pydantic_js_updates": {"format": "decimal", "description": self.description}},
            ),
            serialization=core_schema.plain_serializer_function_ser_schema(
                lambda value: format(value, "f"), return_schema=core_schema.str_schema()
            ),
        )


BatchSize = Annotated[
    Decimal,
    RangedGrams(
        name="BatchSize",
        pattern=r"^(1000000(\.0)?|[1-9][0-9]{0,5}(\.[0-9])?)$",
        form=r"(0|[1-9][0-9]*)(\.[0-9])?",
        format_code="batch-size-format",
        description=(
            "A batch size in grams with one decimal place, from 1 g to 1 000 kg, as a string "
            "(domain Gram Quantity with the model's `range 1..1000000`; BR-17)."
        ),
    ),
]
"""Invariant `batch-size` (BR-17): the sheet's batch size, 0.1 g."""

WholeGramBatchSize = Annotated[
    Decimal,
    RangedGrams(
        name="WholeGramBatchSize",
        pattern=r"^(1000000|[1-9][0-9]{0,5})$",
        form=r"0|[1-9][0-9]*",
        format_code="export-batch-size-format",
        description="A batch size in whole grams, from 1 g to 1 000 kg, as a string (#79 P5; BR-17); the export's batch size.",
    ),
]
"""Invariant `export-batch-size` (#79 P5): the export's batch size, whole grams."""


class Schema(BaseModel):
    model_config = ConfigDict(serialize_by_alias=True, validate_by_name=True)


class FormulaSheetExportInput(Schema):
    """The batch size of a formula sheet export."""

    batch_size_gram_qty: WholeGramBatchSize = Field(alias="batchSizeGramQty")


class SheetLine(Schema):
    """One formula line of the sheet; one raw material with one mass (FR-38)."""

    raw_material_code: str = Field(alias="rawMaterialCode", pattern=r"^S-[0-9]{3,}$")
    trade_name: str = Field(alias="tradeName")
    inci_names: list[str] = Field(
        alias="inciNames",
        min_length=1,
        description="The INCI names of the raw material's composition, shown in one cell.",
    )
    line_share_pct: SharePercent = Field(alias="lineSharePct")
    qs_flag: bool = Field(alias="qsFlag")
    mass_gram_qty: GramQuantity = Field(
        alias="massGramQty", description="In g, rounded to 0.1 g up to 10 kg and to 1 g above (BR-17)."
    )


class SheetPhase(Schema):
    """A phase of the sheet with its lines in the composition's order."""

    phase_letter_code: PhaseLetter = Field(alias="phaseLetterCode")
    phase_desc: str = Field(alias="phaseDesc")
    lines: list[SheetLine] = Field(alias="lines")


class SheetSupersession(Schema):
    """The version that replaced a superseded one, and when it was approved."""

    version_seq_num: int = Field(alias="versionSeqNum", ge=1)
    approval_ts: datetime.datetime = Field(alias="approvalTs")


class SheetDeviation(Schema):
    """An accepted deviation from an internal limit, as the sheet lists it."""

    inci_name: str = Field(alias="inciName")
    ingredient_total_share_pct: SharePercent = Field(alias="ingredientTotalSharePct")
    decided_by: UserRef = Field(alias="decidedBy")
    decision_ts: datetime.datetime = Field(alias="decisionTs")


class FormulaSheet(Schema):
    """The formula sheet data for report-service (computed value formula_sheet; FR-38, BR-20)."""

    formula_num: FormulaNumber = Field(alias="formulaNum")
    formula_name: str = Field(alias="formulaName")
    version_seq_num: int = Field(alias="versionSeqNum", ge=1, description="The version, never a letter.")
    product_type_code: ProductType = Field(alias="productTypeCode")
    batch_size_gram_qty: BatchSize = Field(
        alias="batchSizeGramQty", description="In g, from 1 g to 1 000 kg (BR-17)."
    )
    superseded_by: SheetSupersession | None = Field(
        alias="supersededBy",
        description="The version that replaced a superseded one and when; null for the version in force.",
    )
    phases: list[SheetPhase] = Field(alias="phases")
    total_share_pct: ShareSum = Field(
        alias="totalSharePct", description="In % w/w; an approved version is within 100 % ±0.01 % (BR-01)."
    )
    total_mass_gram_qty: GramQuantity = Field(alias="totalMassGramQty", description="In g.")
    deviations: list[SheetDeviation] = Field(
        alias="deviations", description="The accepted deviations from an internal limit."
    )
    approved_by: UserRef = Field(alias="approvedBy")
    approval_ts: datetime.datetime = Field(alias="approvalTs")


class InciList(Schema):
    """The marketing INCI list (computed value inci_list; BR-19)."""

    formula_version_id: uuid.UUID = Field(alias="formulaVersionId")
    inci_names: list[str] = Field(
        alias="inciNames", description="By ingredient total, highest first; equal totals alphabetically."
    )
