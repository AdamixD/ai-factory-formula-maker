"""Request types shared by the slices (US-10; specs/090-ingredient-dictionary-backend research R5).

`JsonDate` accepts a date only as the JSON string `YYYY-MM-DD` of the canon's `format: date`, as
core's `app.core.jsontypes` does for date-times: FastAPI validates a body in Pydantic's lax mode,
which would also take a number (Unix time) for a date.

"Today" is the calendar date in Poland, the company's time zone (spec Q5). A validator reads it
with `today(info)`: the validation context's `today` when the caller gives one (the invariant
registry passes the vector's), otherwise the date in Europe/Warsaw now.
"""

from __future__ import annotations

import datetime
import re
from dataclasses import dataclass
from decimal import Decimal
from typing import Annotated, Any
from zoneinfo import ZoneInfo

from pydantic import BeforeValidator, GetCoreSchemaHandler, ValidationInfo
from pydantic_core import CoreSchema, PydanticCustomError, core_schema

COMPANY_ZONE = ZoneInfo("Europe/Warsaw")

ISO_DATE = re.compile(r"[0-9]{4}-[0-9]{2}-[0-9]{2}")


def json_date(value: object) -> object:
    if isinstance(value, datetime.date) and not isinstance(value, datetime.datetime):
        return value
    if isinstance(value, str) and ISO_DATE.fullmatch(value):
        return value
    raise PydanticCustomError("date_type", "Input should be a date as YYYY-MM-DD")


JsonDate = Annotated[datetime.date, BeforeValidator(json_date)]
"""A date from its `YYYY-MM-DD` string; never a number or a date-time."""


def company_today() -> datetime.date:
    """The calendar date in Poland now."""
    return datetime.datetime.now(COMPANY_ZONE).date()


def today(info: ValidationInfo | None = None) -> datetime.date:
    """The validation context's `today` (a date or its ISO string), or the date in Poland now."""
    given = (info.context or {}).get("today") if info is not None else None
    if isinstance(given, datetime.date):
        return given
    if isinstance(given, str):
        return datetime.date.fromisoformat(given)
    return company_today()


@dataclass(frozen=True)
class NamedPattern:
    """A string with a pattern that the canon names as a component of its own (`FormulaNumber`)."""

    name: str
    pattern: str

    def __get_pydantic_core_schema__(self, source: type[Any], handler: GetCoreSchemaHandler) -> CoreSchema:
        return core_schema.str_schema(pattern=self.pattern, ref=self.name)


@dataclass(frozen=True)
class NamedDecimal:
    """A fixed-precision decimal string that the canon names as a component of its own
    (`SharePercent`, `ShareSum`; GR-API-001): a `Decimal` inside, its canon's pattern outside."""

    name: str
    pattern: str
    description: str

    def parse(self, value: object) -> Decimal:
        if isinstance(value, Decimal):
            value = format(value.normalize() if value.is_finite() else value, "f")
        if not isinstance(value, str) or not re.fullmatch(self.pattern, value):
            raise PydanticCustomError(
                "decimal_string_pattern", "must match {pattern}", {"pattern": self.pattern}
            )
        return Decimal(value)

    def __get_pydantic_core_schema__(self, source: type[Any], handler: GetCoreSchemaHandler) -> CoreSchema:
        return core_schema.no_info_plain_validator_function(
            self.parse,
            ref=self.name,
            json_schema_input_schema=core_schema.str_schema(
                pattern=self.pattern,
                metadata={"pydantic_js_updates": {"format": "decimal", "description": self.description}},
            ),
            serialization=core_schema.plain_serializer_function_ser_schema(
                lambda value: format(value.quantize(THOUSANDTH), "f"), return_schema=core_schema.str_schema()
            ),
        )


THOUSANDTH = Decimal("0.001")

SharePercent = Annotated[
    Decimal,
    NamedDecimal(
        "SharePercent",
        r"^(100(\.0{1,3})?|[0-9]{1,2}(\.[0-9]{1,3})?)$",
        "A share, limit or ingredient total in % w/w from 0 to 100 with up to three decimal places.",
    ),
]
ShareSum = Annotated[
    Decimal,
    NamedDecimal(
        "ShareSum",
        r"^[0-9]{1,4}(\.[0-9]{1,3})?$",
        "A sum or difference of shares in % w/w with up to three decimal places (BR-01, BR-03).",
    ),
]
