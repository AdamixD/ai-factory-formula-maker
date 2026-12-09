# Implementation Plan: Invariant vectors with x-invariants in the contract

**Branch**: `feat/82-invariant-vectors` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/082-invariant-vectors/spec.md`

## Summary

Write eleven invariant vectors in `tests/vectors/` (core FR-29) for the rules the product owner
chose in the T-09 grilling, name each in the contract's `x-invariants` – a request rule on the
schema or property that enforces it, a state rule on the operations that refuse it (research R1) –
and say in the contract how a refusal answers (422 with `errors[].code`, 409 with the problem's
`code`; R2). The contract moves to 0.3.2 without any change of shape. The API's registry stays
empty: every operation is planned, so the `fastapi` runner reports the files as waiting (core
#395). The prototype's registry moves to T-08 (roadmap commit `a69ee3f`).

## Technical Context

**Language/Version**: JSON (vector files), OpenAPI 3.1 YAML (the canon), Markdown

**Primary Dependencies**: core v0.3.4's managed `scripts/ci/check_vectors.py` and
`.factory/schemas/invariant-vectors.schema.json`; the `fastapi` stack's runner
(`api/tests/vectors.py`, `api/tests/test_invariants.py`) and gates (`api/scripts/gates.py`)

**Storage**: N/A

**Testing**: `check_vectors.py` (CI `Contract`), pytest in `api/` (CI `API test`), the contract
gates (CI `API database`)

**Target Platform**: product CI on GitHub Actions

**Project Type**: web application (react prototype `web/`, fastapi backend `api/`); this change
touches neither application's code

**Performance Goals**: N/A

**Constraints**: one condition per invalid case; decimals as strings (core ADR-0051); error codes
kebab-case; `x-invariants` as a one-line flow list; no change of operation, schema shape or
response (0.x patch)

**Scale/Scope**: 11 vector files, 22 error codes, 12 `x-invariants` lines in the canon

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principle | Check | Result |
|---|---|---|
| I. Spec-Driven | full path on `feat/82-invariant-vectors`, issue #82, spec with Sources | pass |
| II. Specs history, `docs/` living | `docs/roadmap.md` (T-11 done, T-09 in progress, T-08's new scope) and `docs/structure.md` (`tests/vectors/` in the product tree) change in this pull request | pass |
| III. Stable identifiers | no new ID; BR-01, BR-02, BR-03, BR-12, BR-13, BR-17, BR-24, FR-06, FR-07, FR-08, FR-09, FR-12, FR-15, FR-28 cited, none deprecated | pass |
| IV. Sources | no source material touched | pass |
| V. Stages and gates | roadmap through `af-roadmap` rules; the P5 gate is unaffected | pass |
| VI. One API canon | only `contracts/openapi.yaml` changes (extensions and descriptions, 0.3.2); no draft under `specs/082-invariant-vectors/contracts/` because no operation's shape changes (as T-11) | pass |
| VII. Core-managed layers | no managed file changes; `tests/vectors/README.md` is core's common template file, added unchanged | pass |
| VIII. Decisions recorded | the product owner's answers in the spec's Clarifications; no ADR (the placement of state invariants and the 409 code follow core's contract rules and `Problem`, research R1–R2) | pass |

Re-check after Phase 1: unchanged, pass.

## Project Structure

### Documentation (this feature)

```text
specs/082-invariant-vectors/
├── plan.md              # this file
├── research.md          # R1–R7
├── data-model.md        # the eleven invariants: input, conditions, codes, placement
├── quickstart.md        # how to validate
├── checklists/requirements.md
└── tasks.md             # /speckit-tasks
```

### Source Code (repository root)

```text
tests/vectors/
├── README.md                          # core v0.3.4 common template, unchanged
├── share.json
├── line-share.json
├── batch-size.json
├── limit-form.json
├── verification-date.json
├── decision-comment.json
├── formula-total.json
├── qs-line.json
├── phase-letters.json
├── raw-material-once-per-phase.json
└── formula-number-unique.json
contracts/openapi.yaml                 # x-invariants, refusal descriptions, 0.3.2 and its changes note
docs/structure.md                      # tests/vectors/ in the product tree
docs/roadmap.md                        # done in a69ee3f
```

**Structure Decision**: vectors at the product root, where core's runners (`check_vectors.py`, the
`fastapi` runner, later T-08's vitest runner) read them.

## Stack react (`web/`)

Not affected – the prototype's registry and vector runner move to T-08 (product owner 2026-12-09,
Q4); no file of `web/` changes.

## Stack fastapi (`api/`)

- **Contract**: no operation is built or changed. `x-invariants` is added on the schemas
  `PositiveSharePercent`, `FormulaLineInput`, `BatchSize`, `LimitForm`, `DeviationDecisionInput`,
  the property `verificationDate` of `LimitInput`, and the operations `submitFormulaVersion`,
  `addFormulaLine`, `updateFormulaLine`, `addPhase`, `createFormula`, `copyFormulaVersion`
  (data-model.md). The descriptions of the API, `ValidationFailed` and `Conflict` say which code a
  refusal carries. Version 0.3.2.
- **Domain slice**: none; `api/app/invariants.py` keeps no entry (every operation is planned; each
  of US-10 to US-14 adds the entries of the invariants its operations reach and tests the refusal
  codes in its endpoint tests, spec FR-007).
- **Data**: none.
- **Upstreams**: none.
- **Tests**: `api/tests/test_invariants.py` runs on the new files: format and parity pass, the
  files are reported as waiting.
- **Checks**: `uv run pytest` and `uv run python -m scripts.gates all` in `api/` (CI `API test`,
  `API database`); `python3 scripts/ci/check_vectors.py` (CI `Contract`).

## Complexity Tracking

None.
