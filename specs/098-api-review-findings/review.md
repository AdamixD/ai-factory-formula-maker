# Review record: 098-api-review-findings

## Round 1 – 2026-12-12 – `3592f23`

Axes: spec, standards

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P3 | standards | api/app/common/types.py:91 | GR-API-001 | `serialization=parent.get("serialization")` quietly accepts a parent schema without a serialiser; if `DecimalString`'s core schema changed shape, `NamedDecimal` would fall back to Pydantic's default `Decimal` serialisation without an error, and the tests would not see it for the shares they use. A subscript or an assert would make it loud. | open |
| R1-2 | P3 | standards | api/app/formulas/schemas.py:21 | – | `FORMULA_STATUS`, `DEVIATION_STATUS` and `EVENT_TYPE` are used by `app/formulas/service.py` but missing from the module's `__all__`. | open |

Verdict: pass with remarks
