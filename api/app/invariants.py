"""The invariant registry (ai-factory-core FR-29, ADR-0016).

Each vector file `tests/vectors/<invariant>.json` at the product root, by its invariant name,
mapped to the check that runs its cases (`tests/test_invariants.py`). The runner fails on a
vector file without an entry, unless only planned operations of `contracts/openapi.yaml`
(`x-planned`) reach its invariant (ai-factory-core #395), and on an entry without a file. An
entry only wraps the domain type the API itself uses (a schema type with `pydantic_check`, or a
function) and translates its outcome into the vector's error code; the rule itself never lives
here. It mirrors the web's `src/domain/invariants.ts`:

    from pydantic import TypeAdapter

    from app.core.decimals import Percent3
    from app.core.invariants import pydantic_check

    INVARIANTS: dict[str, Check] = {
        "share": pydantic_check(
            TypeAdapter(Percent3),
            {"decimal_string_pattern": "share-format", "decimal_string_type": "share-type"},
        ),
    }
"""

from __future__ import annotations

from decimal import Decimal
from typing import Any

from pydantic import TypeAdapter, ValidationError

from app.approvals import rules as approvals
from app.approvals.schemas import ApprovalText, DeviationDecisionInput
from app.compositions import rules as compositions
from app.compositions.schemas import FormulaLineInput
from app.core.invariants import Check, CheckResult, Invalid, Valid, pydantic_check
from app.formulas import rules as formulas
from app.formulas.schemas import FormulaName
from app.ingredients.schemas import (
    IngredientInput,
    LimitForm,
    PositiveSharePercent,
    SourceDesc,
    VerificationDate,
)
from app.outputs.schemas import BatchSize, WholeGramBatchSize
from app.raw_materials.schemas import RawMaterialText

VERIFICATION_DATE = TypeAdapter(VerificationDate)


def vector_code(exc: ValidationError) -> str:
    """The vector's code of the first error, as `pydantic_check` reads it: never a bare type.

    A temporary copy of core's rule (`app/core/invariants.py`) for the one entry that needs a
    validation context; core candidate: `pydantic_check` taking a context, then this goes.
    """
    error = exc.errors()[0]
    code = (error.get("ctx") or {}).get("code")
    if not isinstance(code, str):
        raise LookupError(
            f"No error code for the Pydantic error type {error['type']!r} at {list(error['loc'])} "
            f"({error['msg']}): give the error a ctx code"
        ) from exc
    return code


def verification_date(value: object) -> CheckResult:
    """`verification-date`: the vector's input carries the day it counts as today (US-10).

    `pydantic_check` validates without a context, so this entry passes the vector's `today` as
    the validation context itself and keeps its guard through `vector_code`.
    """
    case: dict[str, Any] = value if isinstance(value, dict) else {}
    try:
        VERIFICATION_DATE.validate_python(case.get("verificationDate"), context={"today": case.get("today")})
    except ValidationError as exc:
        return Invalid(vector_code(exc))
    return Valid()


SOURCE = pydantic_check(TypeAdapter(SourceDesc), {})


def source(value: object) -> CheckResult:
    """`limit-source`: the vector's input is the `sourceDesc` field of a LimitInput (US-10, Q9)."""
    case: dict[str, Any] = value if isinstance(value, dict) else {}
    return SOURCE(case.get("sourceDesc"))


def case_of(value: object) -> dict[str, Any]:
    return value if isinstance(value, dict) else {}


def formula_number_unique(value: object) -> CheckResult:
    """`formula-number-unique`: the number against every formula, a discarded one included (US-12)."""
    case = case_of(value)
    held = [str(formula.get("formulaNum")) for formula in case.get("formulas", [])]
    if formulas.number_taken(str(case.get("formulaNum")), held):
        return Invalid("formula-number-taken")
    return Valid()


def phase_letters(value: object) -> CheckResult:
    """`phase-letters`: a phase can be added to a version with these letters (US-12)."""
    if compositions.next_phase_letter(case_of(value).get("phaseLetterCodes", [])) is None:
        return Invalid("phase-limit-reached")
    return Valid()


def qs_line(value: object) -> CheckResult:
    """`qs-line`: the version's lines as (INCI name, q.s.) (US-12, research R4)."""
    lines = [
        compositions.QsLine((str(line.get("inciName")),), bool(line.get("qsFlag")))
        for line in case_of(value).get("lines", [])
    ]
    code = compositions.qs_refusal(lines)
    return Invalid(code) if code is not None else Valid()


def raw_material_once_per_phase(value: object) -> CheckResult:
    """`raw-material-once-per-phase`: the version's lines as (phase, raw material) (US-12)."""
    lines = [
        (str(line.get("phaseLetterCode")), str(line.get("rawMaterialId")))
        for line in case_of(value).get("lines", [])
    ]
    if compositions.twice_in_phase(lines):
        return Invalid("raw-material-twice-in-phase")
    return Valid()


def formula_total(value: object) -> CheckResult:
    """`formula-total`: the version's lines as (share, q.s.) can be submitted (US-13, research R13)."""
    lines = [
        compositions.ShareLine(
            Decimal(str(line["lineSharePct"])) if line.get("lineSharePct") is not None else None,
            bool(line.get("qsFlag")),
        )
        for line in case_of(value).get("lines", [])
    ]
    code = approvals.total_refusal(compositions.total_of(lines))
    return Invalid(code) if code is not None else Valid()


INVARIANTS: dict[str, Check] = {
    # Each check raises the vector's code as the Pydantic error type (app/ingredients/schemas.py).
    "share": pydantic_check(TypeAdapter(PositiveSharePercent), {}),
    "limit-form": pydantic_check(TypeAdapter(LimitForm), {}),
    "verification-date": verification_date,
    "inci-name": pydantic_check(TypeAdapter(IngredientInput), {}),
    "limit-source": source,
    "raw-material-text": pydantic_check(TypeAdapter(RawMaterialText), {}),
    "formula-name": pydantic_check(TypeAdapter(FormulaName), {}),
    "formula-number-unique": formula_number_unique,
    "line-share": pydantic_check(TypeAdapter(FormulaLineInput), {}),
    "phase-letters": phase_letters,
    "qs-line": qs_line,
    "raw-material-once-per-phase": raw_material_once_per_phase,
    "formula-total": formula_total,
    "decision-comment": pydantic_check(TypeAdapter(DeviationDecisionInput), {}),
    "approval-text": pydantic_check(TypeAdapter(ApprovalText), {}),
    "batch-size": pydantic_check(TypeAdapter(BatchSize), {}),
    "export-batch-size": pydantic_check(TypeAdapter(WholeGramBatchSize), {}),
}
