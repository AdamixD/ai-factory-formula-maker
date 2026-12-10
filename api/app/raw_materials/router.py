"""`/v1/raw-materials`: the raw material catalogue (canon tag raw-materials; US-11)."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response, status

from app.core.auth import require_role
from app.core.jsontypes import Uuid
from app.core.problems import problem_responses
from app.raw_materials.schemas import (
    RawMaterial,
    RawMaterialInput,
    RawMaterialStatusInput,
    RawMaterialSummary,
)
from app.raw_materials.service import RawMaterialService

router = APIRouter(prefix="/raw-materials", tags=["raw-materials"])

Service = Annotated[RawMaterialService, Depends()]
RawMaterialId = Annotated[Uuid, Path(alias="rawMaterialId")]
READER = [require_role("RawMaterial.Reader")]
EDITOR = [require_role("RawMaterial.Editor")]


@router.get(
    "",
    operation_id="listRawMaterials",
    summary="The raw material catalogue",
    responses=problem_responses(401, 403),
    dependencies=READER,
)
def list_raw_materials(service: Service) -> list[RawMaterialSummary]:
    return service.all()


@router.post(
    "",
    operation_id="createRawMaterial",
    summary="Add a raw material with the next free code",
    status_code=status.HTTP_201_CREATED,
    responses=problem_responses(401, 403, 409, 422),
    dependencies=EDITOR,
)
def create_raw_material(body: RawMaterialInput, service: Service) -> RawMaterial:
    return service.create(body)


@router.get(
    "/{rawMaterialId}",
    operation_id="getRawMaterial",
    summary="A raw material with the formulas that use it",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=READER,
)
def get_raw_material(raw_material_id: RawMaterialId, service: Service) -> RawMaterial:
    return service.get(raw_material_id)


@router.put(
    "/{rawMaterialId}",
    operation_id="updateRawMaterial",
    summary="Change a raw material; its composition only while no formula line uses it",
    responses=problem_responses(401, 403, 404, 409, 422),
    dependencies=EDITOR,
)
def update_raw_material(
    raw_material_id: RawMaterialId, body: RawMaterialInput, service: Service
) -> RawMaterial:
    return service.update(raw_material_id, body)


@router.delete(
    "/{rawMaterialId}",
    operation_id="deleteRawMaterial",
    summary="Delete a raw material that no formula line uses",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    responses={204: {"description": "Deleted."}, **problem_responses(401, 403, 404, 409, 422)},
    dependencies=EDITOR,
)
def delete_raw_material(raw_material_id: RawMaterialId, service: Service) -> None:
    service.delete(raw_material_id)


@router.put(
    "/{rawMaterialId}/status",
    operation_id="setRawMaterialStatus",
    summary="Mark a raw material inactive or active again",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=EDITOR,
)
def set_raw_material_status(
    raw_material_id: RawMaterialId, body: RawMaterialStatusInput, service: Service
) -> RawMaterial:
    return service.set_status(raw_material_id, body)
