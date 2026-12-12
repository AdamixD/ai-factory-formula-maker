# Implementation Plan: The backend's deferred review findings before P5

**Branch**: `refactor/98-api-review-findings` | **Date**: 2026-12-12 | **Spec**: [spec.md](spec.md)

## Summary

Four small code changes in `api/` close #98 R2-4–R2-6 and #87 R2-2 without changing behaviour, the contract or the data model.

## Technical Context

**Language/Version**: Python 3.14, FastAPI, Pydantic 2, SQLAlchemy 2 (docs/tech.md)
**Testing**: pytest against PostgreSQL 16 and the local issuer (compose), contract gates, database checks
**Constraints**: the exported OpenAPI must not change (gate 1); mypy strict

## Constitution Check

- Spec-driven: this spec, plan and tasks; the review round in `review.md`.
- Contract first: no contract change; gates 1 and 3 pass.
- Tests: the persona test gains its assertion; existing endpoint tests cover the number check and the status codes.

## Project Structure

```text
api/app/formulas/schemas.py      # FormulaStatus, DeviationStatus; TypeAdapters for the three codes
api/app/formulas/service.py      # typed codes; the one-number check
api/app/formulas/repository.py   # numbers_equal_to replaces numbers
api/app/common/types.py          # NamedDecimal reuses the parent's serialiser; comment
api/tests/test_personas.py       # stack personas hold no formula-maker role
```

## Complexity Tracking

None.
