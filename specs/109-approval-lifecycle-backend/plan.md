# Implementation Plan: Submit, withdraw, approve and return a version with deviations; take over, discard and copy, on the backend

**Branch**: `feat/109-approval-lifecycle-backend` | **Date**: 2026-12-11 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/109-approval-lifecycle-backend/spec.md`

## Summary

US-13 builds the nine operations of the canon marked `x-planned: US-13` on the `fastapi` stack,
in a new slice `api/app/approvals/` (research R1):
- `submitFormulaVersion`, `withdrawFormulaVersion`, `returnFormulaVersion` and
  `approveFormulaVersion`;
- `requestDeviation` and `decideDeviation`;
- `takeOverFormulaVersion`, `discardFormulaVersion` and `copyFormulaVersion`.

Each step:
- checks 404, then 403, then 409 in US-12's order (R2);
- decides per object through two new rules in `app/authz.py`: the author step and four eyes over
  the version's editors (R3, R4);
- answers with US-12's readers, so the formula list, the formula and the composition show every
  new state without new fields (FR-017).

The main pieces:
- **Approval**: reuses US-12's limit check and does all its writes in one transaction under the
  formula's lock: applied limits, acknowledgements, superseded, not selected, expired requests and
  history (R5, R6).
- **Accepted deviations**: lapse in the same transaction as the composition or product type
  change that ends them, in US-12's services (R7).
- **Contract 0.4.0**:
  - removes the markers;
  - lists every 409 of the new and the built operations in `x-preconditions` (R11; #98 R2-1);
  - adds the invariant `approval-text` (R12).
- **Registry**: three entries (R13).

Two deferred findings of #98 come along with R2-1: R2-2 and R2-3 (R14). The only data model
change is in the domain model: BR-07 gains the lapse on a product type change (Q2).

## Technical Context

**Language/Version**: Python 3.14 (`api/.python-version`), OpenAPI 3.1 YAML (the canon)

**Primary Dependencies**: FastAPI, Pydantic 2, SQLAlchemy 2, Alembic, pg8000 (core's `fastapi`
stack, v0.4.1); no new dependency

**Storage**: PostgreSQL 16 (`api/compose.yaml`), schema from `docs/generated/schema.sql`; no
migration. The tables `deviation`, `applied_limit`, `warning_acknowledgement`, `version_event`
and `reserved_formula_num` exist since US-10's baseline.

**Testing**: pytest:
- unit tests of the approval rules and the authz rules;
- `db` endpoint tests per user story with the in-process issuer and users of each role;
- the vector runner, the contract gates (gate 3 binds the 409s to `x-preconditions`) and
  `db_checks`.

**Target Platform**: Linux container (core's image), local compose for development and tests

**Project Type**: web application. The react prototype `web/` is unchanged (it stays on mocks
until T-12); the fastapi backend is `api/`.

**Performance Goals**: tens of versions per formula with tens of lines. Each step runs a fixed
number of queries per version touched.

**Constraints**:
- the canon changes only as R11 and R12 say (0.4.0, `Not breaking:`);
- managed files of core are not edited;
- every 422 for a schema-valid body carries a vector's code (core #403), and every 409 a listed
  code (core #486);
- no table, column, type, key or constraint changes.

**Scale/Scope**: 9 operations, 1 new slice, 2 authz rules, 3 registry entries, 1 new vector file,
`x-preconditions` on about 20 operations

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/109-approval-lifecycle-backend`, issue #109, spec with Sources | pass |
| II. Specs history, `docs/` living | in this pull request: `docs/roadmap.md` (US-13 in progress), `docs/domain-model.md` (BR-07, Q2), `docs/structure.md` (the `approvals` slice, the authz rules) | pass |
| III. Stable identifiers | no new FR or ADR; BR-07 refined in place by the feature grilling (as US-09 did with BR-12); the FR and BR of the spec's Sources cited, none deprecated | pass |
| IV. Sources | SRC-01, SRC-02 and SRC-04 read, not touched | pass |
| V. Stages and gates | P4 item; the P5 gate counts the `x-planned` markers this story removes (nine; US-14's remain) | pass |
| VI. One API canon | only `contracts/openapi.yaml` changes (R11, R12); no draft under `specs/109-…/contracts/` | pass |
| VII. Core-managed layers | no managed file edited (`app/core/*`, `scripts/`, `tests/contract/`) | pass |
| VIII. Decisions recorded | the PO proxy's answers (Q1–Q4, T1–T7) in the spec's Clarifications; T7's status corrected with its reason (R5); no ADR | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/109-approval-lifecycle-backend/
├── spec.md
├── plan.md
├── research.md
├── data-model.md
├── quickstart.md
├── checklists/requirements.md
├── tasks.md              # /speckit-tasks
└── review.md             # af-code-review
```

### Source Code (repository root)

```text
api/
├── app/
│   ├── routes.py                    + approvals
│   ├── authz.py                     + author-step, four-eyes, VersionEditors (R3)
│   ├── invariants.py                + formula-total, decision-comment, approval-text (R13)
│   ├── approvals/                   rules, schemas, repository, service, router (new; R1)
│   ├── formulas/service.py          number_taken with the reserved detail (R10); add_formula for
│   │                                create and copy (R9); lapse on a product type change (R7);
│   │                                VersionStatus (R14)
│   ├── formulas/repository.py       by_number (R10)
│   ├── formulas/rules.py, versions.py, compliance/repository.py   VersionStatus (R14)
│   └── compositions/service.py      lapse after a change (R7); the checks as rules (R5);
│                                    VersionStatus (R14)
├── migrations/versions/0004_deviation_lapse_comment.py   the comment of
│                                    deviation.deviation_status_code (review R1; BR-07, Q2)
└── tests/
    ├── approval_support.py          versions in each state, users of each role, helpers
    ├── test_approval_rules.py       approval blocks, lapse, warnings (unit)
    ├── test_authz.py                + author-step, four-eyes
    ├── test_approvals_api.py        submit, withdraw, return, approve (US1, US2)
    ├── test_deviations_api.py       request, decide, lapse (US3)
    ├── test_drafts_api.py           take-over, discard, copy (US4, US5)
    └── test_formulas_api.py         + variant from a not-selected and a discarded source (R14)
web/src/domain/approval.ts, invariants.ts   the approval-text entry (Stack react)
contracts/openapi.yaml                0.4.0
tests/vectors/approval-text.json
docs/structure.md, docs/domain-model.md, docs/roadmap.md, docs/tech.md
docs/data-model.md, docs/GLOSSARY.md, docs/generated/   the lapse on a product type change in the
                                    rule text of deviation_status_code (review R1)
```

**Structure Decision**: R1. One slice per canon tag; the models stay where US-10 put them.

## Complexity Tracking

No violation.

## Stack react (`web/`)

One change, found during implementation: the new vector `approval-text` needs its entry in the
prototype's registry, or `web/src/domain/invariants.test.ts` fails. `CommentSchema` in
`web/src/domain/approval.ts`, the domain schema of the comment dialog and the mock, takes US-11's
`nonBlankText` with the vector's code, and `web/src/domain/invariants.ts` wraps it. The messages,
the trimming and the limits are unchanged, so no screen changes. Otherwise the prototype's mock
already answers the codes R11 adopts (T-08 R6). Its `provisional` marks become stale, and T-12
replaces the mock with the backend.

## Stack fastapi (`api/`)

- **Contract**: `POST /v1/formula-versions/{formulaVersionId}/…` and one deviation path, with
  their roles:

  | Path | operationId | Role |
  |---|---|---|
  | `submit` | `submitFormulaVersion` | `Formula.Author` |
  | `withdraw` | `withdrawFormulaVersion` | `Formula.Author` |
  | `return` | `returnFormulaVersion` | `Formula.Reviewer` |
  | `approve` | `approveFormulaVersion` | `Formula.Reviewer` |
  | `deviations` | `requestDeviation` (201) | `Formula.Author` |
  | `take-over` | `takeOverFormulaVersion` | `Formula.Author` |
  | `discard` | `discardFormulaVersion` (200 `Formula`) | `Formula.Author` |
  | `copy` | `copyFormulaVersion` (201 `Formula`) | `Formula.Author` |
  | `POST /v1/deviations/{deviationId}/decision` | `decideDeviation` | `Deviation.Decider` |

  `x-planned` is removed and `x-preconditions` is listed on them and on the built operations.
  The version is 0.4.0 with `approval-text`.
- **Domain slice**: `api/app/approvals/`; its router in `api/app/routes.py`; the rules
  `author-step` and `four-eyes` in `api/app/authz.py`.
- **Data**: no structural change. Review round 1 found that the logical model's rule text of
  `deviation.deviation_status_code` and the glossary still named only a rise of the total. Both
  now name the product type change too, the generated DDL and package are regenerated, and the
  migration `0004` sets the column's new comment (core ADR-0093).
- **Invariants**: registry entries of R13; vector `approval-text.json` (new). `formula-total` and
  `decision-comment` lose their "only planned operations" exemption.
- **Checks**, in `api/`:
  - `uv run ruff check`, `ruff format --check`, `mypy`, `lint-imports`;
  - `pytest`;
  - `python -m scripts.db_checks`;
  - `python -m scripts.gates all`.

  Also the repository's `check_*` scripts (AGENTS.md).
