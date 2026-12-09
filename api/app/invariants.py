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

from typing import Any

from pydantic import TypeAdapter, ValidationError

from app.core.invariants import Check, CheckResult, Invalid, Valid, pydantic_check
from app.ingredients.schemas import (
    IngredientInput,
    LimitForm,
    PositiveSharePercent,
    SourceDesc,
    VerificationDate,
)

VERIFICATION_DATE = TypeAdapter(VerificationDate)


def verification_date(value: object) -> CheckResult:
    """`verification-date`: the vector's input carries the day it counts as today (US-10)."""
    case: dict[str, Any] = value if isinstance(value, dict) else {}
    try:
        VERIFICATION_DATE.validate_python(case.get("verificationDate"), context={"today": case.get("today")})
    except ValidationError as exc:
        return Invalid(exc.errors()[0]["type"])
    return Valid()


SOURCE = TypeAdapter(SourceDesc)


def source(value: object) -> CheckResult:
    """`limit-source`: the vector's input is the `sourceDesc` field of a LimitInput (US-10, Q9)."""
    case: dict[str, Any] = value if isinstance(value, dict) else {}
    try:
        SOURCE.validate_python(case.get("sourceDesc"))
    except ValidationError as exc:
        return Invalid(exc.errors()[0]["type"])
    return Valid()


INVARIANTS: dict[str, Check] = {
    # Each check raises the vector's code as the Pydantic error type (app/ingredients/schemas.py).
    "share": pydantic_check(TypeAdapter(PositiveSharePercent), {}),
    "limit-form": pydantic_check(TypeAdapter(LimitForm), {}),
    "verification-date": verification_date,
    "inci-name": pydantic_check(TypeAdapter(IngredientInput), {}),
    "limit-source": source,
}
