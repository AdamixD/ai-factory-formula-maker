"""The outputs of an approved version (canon tag outputs; US-14): the formula sheet, its PDF
export through report-service and the marketing INCI list."""

from __future__ import annotations

from typing import Annotated
from urllib.parse import quote

from fastapi import APIRouter, Depends, Path, Query, Response

from app.core.auth import require_role
from app.core.jsontypes import Uuid
from app.core.problems import problem_responses
from app.outputs.schemas import BatchSize, FormulaSheet, FormulaSheetExportInput, InciList
from app.outputs.service import OutputService

router = APIRouter(tags=["outputs"])

Service = Annotated[OutputService, Depends()]
FormulaVersionId = Annotated[Uuid, Path(alias="formulaVersionId")]
READER = [require_role("Formula.Reader")]
VIEWER = [require_role("Formula.Viewer")]
ERRORS = problem_responses(401, 403, 404, 409, 422)
PDF = "application/pdf"


@router.get(
    "/formula-versions/{formulaVersionId}/formula-sheet",
    operation_id="getFormulaSheet",
    summary="The formula sheet data of an approved or superseded version for a batch size",
    responses=ERRORS,
    dependencies=READER,
)
def get_formula_sheet(
    formula_version_id: FormulaVersionId,
    batch_size_gram_qty: Annotated[
        BatchSize,
        Query(
            alias="batchSizeGramQty",
            description="The batch size in grams with one decimal place, from 1 g to 1 000 kg.",
        ),
    ],
    service: Service,
) -> FormulaSheet:
    return service.sheet(formula_version_id, batch_size_gram_qty)


@router.post(
    "/formula-versions/{formulaVersionId}/formula-sheet/export",
    operation_id="exportFormulaSheet",
    summary="The formula sheet of an approved or superseded version as a PDF rendered by report-service",
    response_class=Response,
    responses={
        200: {
            "description": "The formula sheet as a PDF.",
            "headers": {
                "Content-Disposition": {
                    "description": "attachment, with the file name `<formula number>-v<version>-<batch size>g.pdf`.",
                    "schema": {"type": "string"},
                }
            },
            "content": {PDF: {"schema": {"type": "string", "contentMediaType": PDF}}},
        },
        **problem_responses(401, 403, 404, 409, 422, 502, 504),
    },
    dependencies=READER,
)
def export_formula_sheet(
    formula_version_id: FormulaVersionId, body: FormulaSheetExportInput, service: Service
) -> Response:
    pdf = service.export(formula_version_id, body.batch_size_gram_qty)
    return Response(
        content=pdf.content,
        media_type=PDF,
        headers={"Content-Disposition": f"attachment; filename*=UTF-8''{quote(pdf.file_name)}"},
    )


@router.get(
    "/formula-versions/{formulaVersionId}/inci-list",
    operation_id="getInciList",
    summary="The INCI names of an approved or superseded version by ingredient total, highest first",
    responses=ERRORS,
    dependencies=VIEWER,
)
def get_inci_list(formula_version_id: FormulaVersionId, service: Service) -> InciList:
    return service.inci_list(formula_version_id)
