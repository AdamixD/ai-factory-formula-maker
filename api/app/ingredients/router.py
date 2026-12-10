"""`/v1/ingredients`: the ingredient dictionary and its limits (canon tag ingredients)."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Path, Response, status

from app.core.auth import require_role
from app.core.jsontypes import Uuid
from app.core.problems import problem_responses
from app.ingredients.schemas import (
    AffectedVersion,
    Ingredient,
    IngredientInput,
    IngredientSummary,
    LimitChange,
    LimitImpactInput,
    LimitInput,
    LimitKind,
    ProductType,
)
from app.ingredients.service import IngredientService

router = APIRouter(prefix="/ingredients", tags=["ingredients"])

Service = Annotated[IngredientService, Depends()]
IngredientId = Annotated[Uuid, Path(alias="ingredientId")]
Kind = Annotated[LimitKind, Path(alias="limitKindCode")]
Type = Annotated[ProductType, Path(alias="productTypeCode")]
READER = [require_role("Ingredient.Reader")]
EDITOR = [require_role("Ingredient.Editor")]
LIMIT = "/{ingredientId}/limits/{limitKindCode}/{productTypeCode}"


@router.get(
    "",
    operation_id="listIngredients",
    summary="The ingredient dictionary with the effective limits of both product types",
    responses=problem_responses(401, 403),
    dependencies=READER,
)
def list_ingredients(service: Service) -> list[IngredientSummary]:
    return service.all()


@router.post(
    "",
    operation_id="createIngredient",
    summary="Add an ingredient",
    status_code=status.HTTP_201_CREATED,
    responses=problem_responses(401, 403, 409, 422),
    dependencies=EDITOR,
)
def create_ingredient(body: IngredientInput, service: Service) -> Ingredient:
    return service.create(body)


@router.get(
    "/{ingredientId}",
    operation_id="getIngredient",
    summary="An ingredient with its limits and the raw materials that consist of it",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=READER,
)
def get_ingredient(ingredient_id: IngredientId, service: Service) -> Ingredient:
    return service.get(ingredient_id)


@router.put(
    "/{ingredientId}",
    operation_id="renameIngredient",
    summary="Rename an ingredient that no raw material consists of",
    responses=problem_responses(401, 403, 404, 409, 422),
    dependencies=EDITOR,
)
def rename_ingredient(ingredient_id: IngredientId, body: IngredientInput, service: Service) -> Ingredient:
    return service.rename(ingredient_id, body)


@router.delete(
    "/{ingredientId}",
    operation_id="deleteIngredient",
    summary="Delete an ingredient that no raw material consists of",
    status_code=status.HTTP_204_NO_CONTENT,
    response_class=Response,
    responses={204: {"description": "Deleted."}, **problem_responses(401, 403, 404, 409, 422)},
    dependencies=EDITOR,
)
def delete_ingredient(ingredient_id: IngredientId, service: Service) -> None:
    service.delete(ingredient_id)


@router.get(
    "/{ingredientId}/limit-changes",
    operation_id="listLimitChanges",
    summary="The history of an ingredient's limits, newest first",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=READER,
)
def list_limit_changes(ingredient_id: IngredientId, service: Service) -> list[LimitChange]:
    return service.changes(ingredient_id)


@router.put(
    LIMIT,
    operation_id="saveLimit",
    summary="Save the legal or internal limit of an ingredient for a product type",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=EDITOR,
)
def save_limit(
    ingredient_id: IngredientId, kind: Kind, product_type: Type, body: LimitInput, service: Service
) -> Ingredient:
    return service.save_limit(ingredient_id, kind, product_type, body)


@router.delete(
    LIMIT,
    operation_id="deleteLimit",
    summary="Remove a limit, leaving the limit for that product type missing when it was the only one",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=EDITOR,
)
def delete_limit(ingredient_id: IngredientId, kind: Kind, product_type: Type, service: Service) -> Ingredient:
    return service.delete_limit(ingredient_id, kind, product_type)


@router.post(
    f"{LIMIT}/verification",
    operation_id="verifyLimit",
    summary="Record that regulatory verified a limit today",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=EDITOR,
)
def verify_limit(ingredient_id: IngredientId, kind: Kind, product_type: Type, service: Service) -> Ingredient:
    return service.verify_limit(ingredient_id, kind, product_type)


@router.post(
    f"{LIMIT}/impact",
    operation_id="previewLimitImpact",
    summary="The versions in force that a limit change would flag as not compliant",
    responses=problem_responses(401, 403, 404, 422),
    dependencies=EDITOR,
)
def preview_limit_impact(
    ingredient_id: IngredientId, kind: Kind, product_type: Type, body: LimitImpactInput, service: Service
) -> list[AffectedVersion]:
    return service.preview(ingredient_id, kind, product_type, body)
