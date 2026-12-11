"""The approval steps of a formula version (canon tag approval; US-13)."""

from __future__ import annotations

from typing import Annotated

from fastapi import APIRouter, Depends, Path, status

from app.approvals.schemas import ApprovalInput, CommentInput, DeviationDecisionInput, DeviationInput
from app.approvals.service import ApprovalService
from app.core.auth import require_role
from app.core.jsontypes import Uuid
from app.core.problems import problem_responses
from app.formulas.schemas import Formula, FormulaInput, FormulaVersion

router = APIRouter(tags=["approval"])

Service = Annotated[ApprovalService, Depends()]
FormulaVersionId = Annotated[Uuid, Path(alias="formulaVersionId")]
DeviationId = Annotated[Uuid, Path(alias="deviationId")]
AUTHOR = [require_role("Formula.Author")]
REVIEWER = [require_role("Formula.Reviewer")]
DECIDER = [require_role("Deviation.Decider")]
ERRORS = problem_responses(401, 403, 404, 409, 422)


@router.post(
    "/formula-versions/{formulaVersionId}/submit",
    operation_id="submitFormulaVersion",
    summary="Submit a draft whose total is 100.00 % ±0.01 %",
    responses=ERRORS,
    dependencies=AUTHOR,
)
def submit_formula_version(formula_version_id: FormulaVersionId, service: Service) -> FormulaVersion:
    return service.submit(formula_version_id)


@router.post(
    "/formula-versions/{formulaVersionId}/withdraw",
    operation_id="withdrawFormulaVersion",
    summary="Withdraw a submitted version to draft",
    responses=ERRORS,
    dependencies=AUTHOR,
)
def withdraw_formula_version(formula_version_id: FormulaVersionId, service: Service) -> FormulaVersion:
    return service.withdraw(formula_version_id)


@router.post(
    "/formula-versions/{formulaVersionId}/return",
    operation_id="returnFormulaVersion",
    summary="Return a submitted version to its author with a comment",
    responses=ERRORS,
    dependencies=REVIEWER,
)
def return_formula_version(
    formula_version_id: FormulaVersionId, body: CommentInput, service: Service
) -> FormulaVersion:
    return service.return_version(formula_version_id, body)


@router.post(
    "/formula-versions/{formulaVersionId}/approve",
    operation_id="approveFormulaVersion",
    summary="Approve a submitted version, acknowledging its warnings",
    responses=ERRORS,
    dependencies=REVIEWER,
)
def approve_formula_version(
    formula_version_id: FormulaVersionId, body: ApprovalInput, service: Service
) -> FormulaVersion:
    return service.approve(formula_version_id, body)


@router.post(
    "/formula-versions/{formulaVersionId}/deviations",
    operation_id="requestDeviation",
    summary="Request a deviation from an internal limit with a justification",
    status_code=status.HTTP_201_CREATED,
    responses=ERRORS,
    dependencies=AUTHOR,
)
def request_deviation(
    formula_version_id: FormulaVersionId, body: DeviationInput, service: Service
) -> FormulaVersion:
    return service.request_deviation(formula_version_id, body)


@router.post(
    "/deviations/{deviationId}/decision",
    operation_id="decideDeviation",
    summary="Accept or reject a deviation request",
    responses=ERRORS,
    dependencies=DECIDER,
)
def decide_deviation(
    deviation_id: DeviationId, body: DeviationDecisionInput, service: Service
) -> FormulaVersion:
    return service.decide_deviation(deviation_id, body)


@router.post(
    "/formula-versions/{formulaVersionId}/take-over",
    operation_id="takeOverFormulaVersion",
    summary="Become the author of another technologist's draft variant",
    responses=ERRORS,
    dependencies=AUTHOR,
)
def take_over_formula_version(formula_version_id: FormulaVersionId, service: Service) -> FormulaVersion:
    return service.take_over(formula_version_id)


@router.post(
    "/formula-versions/{formulaVersionId}/discard",
    operation_id="discardFormulaVersion",
    summary="Discard one's own draft variant, and the formula when it was its only version",
    responses=ERRORS,
    dependencies=AUTHOR,
)
def discard_formula_version(formula_version_id: FormulaVersionId, service: Service) -> Formula:
    return service.discard(formula_version_id)


@router.post(
    "/formula-versions/{formulaVersionId}/copy",
    operation_id="copyFormulaVersion",
    summary="Copy a version into a new formula with draft version 1 A",
    status_code=status.HTTP_201_CREATED,
    responses=ERRORS,
    dependencies=AUTHOR,
)
def copy_formula_version(
    formula_version_id: FormulaVersionId, body: FormulaInput, service: Service
) -> Formula:
    return service.copy(formula_version_id, body)
