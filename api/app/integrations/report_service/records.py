"""report-service's shapes, from its published contract 0.5.0 (`AdamixD/ai-factory-report-service`,
`contracts/openapi.yaml`; US-14 research R2, R7).

`RecipeCardInput` and its parts are what formula-maker sends: unknown fields refused, the decimals
as the strings report-service's patterns accept. `Report` is what report-service answers, read as a
fail-fast source record (`app.core.adapters`): a field it does not declare, or a value of the wrong
type, rejects the answer.
"""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from app.core.adapters import SourceRecord


class CardModel(BaseModel):
    # Python's engine: report-service's patterns look ahead, which the default engine does not.
    model_config = ConfigDict(
        extra="forbid", frozen=True, serialize_by_alias=True, validate_by_name=True, regex_engine="python-re"
    )


class BatchSize(CardModel):
    """Greater than 0, up to three decimals, in kg (report-service's BatchSize)."""

    value: str = Field(pattern=r"^(?!0+(\.0+)?$)[0-9]+(\.[0-9]{1,3})?$")
    unit: Literal["kg"] = "kg"


class PhaseItem(CardModel):
    inci: str = Field(min_length=1, max_length=200)
    trade_name: str = Field(alias="tradeName", min_length=1, max_length=200)
    percent: str = Field(pattern=r"^(100(\.0{1,3})?|[0-9]{1,2}(\.[0-9]{1,3})?)$")
    mass_grams: str = Field(alias="massGrams", pattern=r"^(?!0+(\.0+)?$)[0-9]+(\.[0-9]{1,2})?$")
    raw_material_code: str | None = Field(alias="rawMaterialCode", min_length=1, max_length=50)


class Phase(CardModel):
    phase: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    items: list[PhaseItem] = Field(min_length=1, max_length=200)


class Deviation(CardModel):
    subject: str = Field(min_length=1, max_length=200)
    description: str = Field(min_length=1, max_length=500)


class RecipeCardInput(CardModel):
    """One formula version as a recipe card; formula-maker sends no allergens (Q2)."""

    code: str = Field(min_length=1, max_length=50)
    name: str = Field(min_length=1, max_length=200)
    version: str = Field(min_length=1, max_length=50)
    product_type: Literal["leave_on", "rinse_off"] = Field(alias="productType")
    approved_at: str = Field(alias="approvedAt", pattern=r"^[0-9]{4}-[0-9]{2}-[0-9]{2}$")
    batch_size: BatchSize = Field(alias="batchSize")
    phases: list[Phase] = Field(min_length=1, max_length=200)
    allergens: list[object] = Field(default_factory=list, max_length=0)
    approver_name: str | None = Field(alias="approverName", min_length=1, max_length=200)
    superseded_by: str | None = Field(alias="supersededBy", min_length=1, max_length=50)
    deviations: list[Deviation] | None = Field(max_length=50)


ReportStatus = Literal["queued", "generating", "available", "failed", "expired"]


class Report(SourceRecord):
    """A report as report-service answers it (its schema Report); timestamps kept as text."""

    id: str
    report_type_code: Literal["recipe_card", "bill_of_materials"] = Field(alias="reportTypeCode")
    format_code: Literal["pdf", "csv"] = Field(alias="formatCode")
    template_version_num: str = Field(alias="templateVersionNum")
    acceptance_ts: str = Field(alias="acceptanceTs")
    report_status_code: ReportStatus = Field(alias="reportStatusCode")
    generation_ts: str | None = Field(alias="generationTs")
    expiry_ts: str | None = Field(alias="expiryTs")
    page_cnt: int | None = Field(alias="pageCnt")
    file_name: str = Field(alias="fileName")
    error_code: str | None = Field(alias="errorCode")
