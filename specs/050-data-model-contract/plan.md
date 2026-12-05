# Implementation Plan: The P3 logical data model, its DDL and the API contract 0.x

**Branch**: `feat/50-data-model-contract` | **Date**: 2026-12-05 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/050-data-model-contract/spec.md`

## Summary

Derive with af-derive-model (mode Derive, stage P3) the logical model `docs/data-model.md`
(16 tables, 35 relationships, 5 computed values), generate `docs/generated/schema.sql`, and write
the first contract `contracts/openapi.yaml` 0.1.0 (41 operations) from the domain model, prototype
v1 and the sources. Complete the domain model and the glossary (user account, version event,
ingredient total), record CR-006 (FR-25 → FR-37), CR-007 (FR-19 → FR-38) and CR-008 (FR-39: the history of limits, table `limit_change`, glossary term limit change, BR-27, `GET /ingredients/{ingredientId}/limit-changes`), fold in the wording
findings #7, #25, #32 R3-2, #35 R3-1, propose an ADR for users and roles from the company user
directory, and move T-06 through the roadmap. No application code changes.

## Technical Context

**Language/Version**: Markdown (logical model in core's format), PostgreSQL 16 DDL (generated), OpenAPI 3.1

**Primary Dependencies**: `scripts/data_model_ddl.py` (managed), `openapi-spec-validator==0.9.0` through `uvx`

**Storage**: PostgreSQL 16 (target of the generated DDL; the backend comes at P4)

**Testing**: `data_model_ddl.py --check`, the pinned validator, `check_contract.py`, the DDL loaded into a `postgres:16-alpine` container; the documentation checks of CI

**Target Platform**: the P4 backend and report-service (consumers of the contract); data architects (erwin reverse engineering of `schema.sql`)

**Project Type**: web application (react prototype on mocks; backend outside this proof of concept)

**Performance Goals**: N/A (no runtime change)

**Constraints**: derive, never invent – every column traces to a glossary term, an FR, a BR, a prototype schema or a source; no reserved words; names ≤ 63 bytes; the contract self-contained

**Scale/Scope**: 16 tables, 41 operations; a research team of some ten users (SRC-01@v2 §3)

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Status |
|---|---|---|
| I. Spec-Driven | full path: issue #50, branch `feat/50-data-model-contract`, spec with Sources | pass |
| II. Specs Are History | `docs/` changes with the feature: data model, DDL, contract, domain model, glossary, register, roadmap, tech | pass |
| III. Stable Identifiers | FR-25 → FR-37 and FR-19 → FR-38 as new rows, FR-39 added; CR-006, CR-007, CR-008; ADR-0001 the next free number | pass |
| IV. Sources Are Evidence | sources only cited | pass |
| V. Stages and Gates | stage P3, gate P4; the roadmap through af-roadmap | pass |
| VI. One API Canon | first canon `contracts/openapi.yaml`; no draft in `specs/050-…/contracts/` (the canon is the deliverable) | pass |
| VII. Core-Managed | no managed file changes; `schema.sql` generated | pass |
| VIII. Decisions Recorded | ADR-0001 proposed; the product owner's acceptances quoted verbatim | pass |

Re-check after design: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/050-data-model-contract/
├── plan.md              # This file
├── research.md          # Decisions R1–R10, prototype versus contract (R8)
├── data-model.md        # Pointer to docs/data-model.md and the change summary
├── quickstart.md        # How to check the deliverables
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
docs/
├── data-model.md            # new: the logical model
├── generated/schema.sql     # new: generated DDL
├── domain-model.md          # user stored as a user account; version event; limit change (BR-27); diagram fixes; BR-04, BR-09, BR-11, BR-16, BR-19, BR-20
├── GLOSSARY.md              # user, user account, version event, limit change, ingredient total, total, variant
├── requirements/            # FR-37, FR-38, FR-39 (CR-006, CR-007, CR-008); FR-31 wording
├── adr/                     # ADR-0001 users and roles from the company user directory (proposed)
├── roadmap.md               # T-06 in progress, then done (af-roadmap)
└── tech.md                  # the contract row: derived at P3
contracts/openapi.yaml       # new: contract 0.1.0
```

**Structure Decision**: documentation and the contract only; `web/` is unchanged (the
prototype's differences are follow-ups, research R8).

## Complexity Tracking

None.
