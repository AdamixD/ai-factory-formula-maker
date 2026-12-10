"""The draft composition: phases and formula lines (canon tag compositions; US-12)."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Path, status

from app.compositions.schemas import Composition, FormulaLineInput, MoveInput, PhaseInput
from app.compositions.service import CompositionService
from app.core.auth import require_role
from app.core.jsontypes import Uuid
from app.core.problems import problem_responses

router = APIRouter(tags=["compositions"])

Service = Annotated[CompositionService, Depends()]
FormulaVersionId = Annotated[Uuid, Path(alias="formulaVersionId")]
PhaseId = Annotated[Uuid, Path(alias="phaseId")]
FormulaLineId = Annotated[Uuid, Path(alias="formulaLineId")]
READER = [require_role("Formula.Reader")]
AUTHOR = [require_role("Formula.Author")]
CHANGES = problem_responses(401, 403, 404, 409, 422)


@router.get(
    "/formula-versions/{formulaVersionId}/composition",
    operation_id="getComposition",
    summary="The phases and lines of a version with its total and limit check",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=READER,
)
def get_composition(formula_version_id: FormulaVersionId, service: Service) -> Composition:
    return service.get(formula_version_id)


@router.post(
    "/formula-versions/{formulaVersionId}/phases",
    operation_id="addPhase",
    summary="Add the next phase, up to E",
    status_code=status.HTTP_201_CREATED,
    responses=CHANGES,
    dependencies=AUTHOR,
)
def add_phase(formula_version_id: FormulaVersionId, body: PhaseInput, service: Service) -> Composition:
    return service.add_phase(formula_version_id, body)


@router.patch(
    "/phases/{phaseId}",
    operation_id="updatePhase",
    summary="Change a phase's description",
    responses=CHANGES,
    dependencies=AUTHOR,
)
def update_phase(phase_id: PhaseId, body: PhaseInput, service: Service) -> Composition:
    return service.update_phase(phase_id, body)


@router.delete(
    "/phases/{phaseId}",
    operation_id="deletePhase",
    summary="Remove an empty phase",
    responses=CHANGES,
    dependencies=AUTHOR,
)
def delete_phase(phase_id: PhaseId, service: Service) -> Composition:
    return service.delete_phase(phase_id)


@router.post(
    "/formula-versions/{formulaVersionId}/formula-lines",
    operation_id="addFormulaLine",
    summary="Add a line of an active raw material to a phase of a draft",
    status_code=status.HTTP_201_CREATED,
    responses=CHANGES,
    dependencies=AUTHOR,
)
def add_formula_line(
    formula_version_id: FormulaVersionId, body: FormulaLineInput, service: Service
) -> Composition:
    return service.add_line(formula_version_id, body)


@router.put(
    "/formula-lines/{formulaLineId}",
    operation_id="updateFormulaLine",
    summary="Change a line's phase, raw material, share or q.s.",
    responses=CHANGES,
    dependencies=AUTHOR,
)
def update_formula_line(
    formula_line_id: FormulaLineId, body: FormulaLineInput, service: Service
) -> Composition:
    return service.update_line(formula_line_id, body)


@router.delete(
    "/formula-lines/{formulaLineId}",
    operation_id="deleteFormulaLine",
    summary="Remove a line from a draft",
    responses=CHANGES,
    dependencies=AUTHOR,
)
def delete_formula_line(formula_line_id: FormulaLineId, service: Service) -> Composition:
    return service.delete_line(formula_line_id)


@router.post(
    "/formula-lines/{formulaLineId}/move",
    operation_id="moveFormulaLine",
    summary="Move a line up or down within its phase",
    responses=CHANGES,
    dependencies=AUTHOR,
)
def move_formula_line(formula_line_id: FormulaLineId, body: MoveInput, service: Service) -> Composition:
    return service.move_line(formula_line_id, body)
