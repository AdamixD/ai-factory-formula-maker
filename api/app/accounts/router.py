"""`/v1/me`: the signed-in user (canon tag session)."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends

from app.accounts.schemas import CurrentUser
from app.accounts.service import AccountService
from app.core.auth import require_role
from app.core.problems import problem_responses

router = APIRouter(tags=["session"])

Service = Annotated[AccountService, Depends()]


@router.get(
    "/me",
    operation_id="getCurrentUser",
    summary="The signed-in user with the application roles of their directory groups",
    responses=problem_responses(401, 403),
    dependencies=[require_role("Formula.Viewer")],
)
def get_current_user(service: Service) -> CurrentUser:
    return service.sign_in()
