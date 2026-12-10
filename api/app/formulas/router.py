"""Formulas, their versions and variants (canon tag formulas; US-12)."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Path, status

from app.core.auth import require_role
from app.core.jsontypes import Uuid
from app.core.problems import problem_responses
from app.formulas.schemas import (
    Formula,
    FormulaInput,
    FormulaSummary,
    FormulaVersion,
    FormulaVersionInput,
    VariantInput,
)
from app.formulas.service import FormulaService

router = APIRouter(tags=["formulas"])

Service = Annotated[FormulaService, Depends()]
FormulaId = Annotated[Uuid, Path(alias="formulaId")]
FormulaVersionId = Annotated[Uuid, Path(alias="formulaVersionId")]
VIEWER = [require_role("Formula.Viewer")]
AUTHOR = [require_role("Formula.Author")]


@router.get(
    "/formulas",
    operation_id="listFormulas",
    summary="Every formula the user may see, with its version in force and its open variants",
    responses=problem_responses(401, 403),
    dependencies=VIEWER,
)
def list_formulas(service: Service) -> list[FormulaSummary]:
    return service.all()


@router.post(
    "/formulas",
    operation_id="createFormula",
    summary="Create a formula with draft version 1 A and phases A, B and C",
    status_code=status.HTTP_201_CREATED,
    responses=problem_responses(401, 403, 409, 422),
    dependencies=AUTHOR,
)
def create_formula(body: FormulaInput, service: Service) -> Formula:
    return service.create(body)


@router.get(
    "/formulas/{formulaId}",
    operation_id="getFormula",
    summary="A formula with the versions the user may see",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=VIEWER,
)
def get_formula(formula_id: FormulaId, service: Service) -> Formula:
    return service.get(formula_id)


@router.post(
    "/formulas/{formulaId}/variants",
    operation_id="startVariant",
    summary="Start a draft variant of the next version number with the next free letter",
    status_code=status.HTTP_201_CREATED,
    responses=problem_responses(401, 403, 404, 409, 422),
    dependencies=AUTHOR,
)
def start_variant(formula_id: FormulaId, body: VariantInput, service: Service) -> FormulaVersion:
    return service.start_variant(formula_id, body)


@router.patch(
    "/formula-versions/{formulaVersionId}",
    operation_id="updateFormulaVersion",
    summary="Change the product type of a draft",
    responses=problem_responses(401, 403, 404, 409, 422),
    dependencies=AUTHOR,
)
def update_formula_version(
    formula_version_id: FormulaVersionId, body: FormulaVersionInput, service: Service
) -> FormulaVersion:
    return service.update_version(formula_version_id, body)
