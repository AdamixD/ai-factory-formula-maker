# Implementation Plan: Contract 0.3.0 in core's contract rules

**Branch**: `feat/80-contract-core-rules` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `specs/080-contract-core-rules/spec.md`

## Summary

`contracts/openapi.yaml` moves from 0.2.0 to 0.3.0 so that core v0.3.4's `fastapi` stack (T-11)
and its contract gates can be measured against it:
- every path under `/v1`, no `servers`;
- one `oauth2` scheme (client credentials, placeholder token URL) whose nine scopes are the
  application roles of ADR-0002, and one role on every operation; `companySignOn` and the root
  `security` go;
- core's `Problem` and `ProblemError` verbatim on every 4xx and 5xx; invalid requests answer 422
  instead of 400; every operation lists 401 and 403;
- `GET /v1/me` returns the caller's application roles (product owner, 2026-12-09, option A);
- the descriptions name application roles where they named business roles, and `info.description`
  gets the table of changes from 0.2.0.

`docs/tech.md`, `docs/GLOSSARY.md` and `docs/product.md` follow; the maintainer accepted ADR-0002
during review, so ADR-0001's status (only) becomes superseded. No resource, property or
operation is added or removed, and nothing under `web/` changes. The choices are in
[research.md](research.md); each operation's role and the schema changes are in
[data-model.md](data-model.md).

## Technical Context

**Language/Version**: YAML (OpenAPI 3.1.0), Markdown
**Primary Dependencies**: `openapi-spec-validator==0.9.0` through `uvx`; core's managed `scripts/ci/check_contract.py`
**Storage**: N/A
**Testing**: the OpenAPI validator, CI `Contract`, `check_structure.py` in this spec directory, which asserts every path, scope and error status (quickstart step 3); the contract axis of the review against ADR-0002 and FR-20
**Target Platform**: documentation and contract only
**Project Type**: product repository with the `react` stack (the prototype is not touched)
**Performance Goals**: N/A
**Constraints**: no meaning change to resources or properties (FR-013); core's `Problem` and `ProblemError` unchanged (FR-006); ADR-0001's text unchanged, only its status (FR-012); no file under `web/`
**Scale/Scope**: 31 paths, 41 operations, about 1 700 lines

## Constitution Check

| Principle | Check |
|---|---|
| I. Spec-Driven | Full path: spec, clarify, plan, tasks and analyze before implement; the branch `feat/80-…` comes from issue #80. |
| II. Specs Are History, `docs/` Is the Living State | `docs/tech.md` and `docs/GLOSSARY.md` change; no earlier spec changes. |
| III. Stable Identifiers | No FR, NFR, ADR or BR ID is added, reused or renumbered. |
| IV. Sources Are Evidence | No source material changes. |
| V. Stages and Gates | Stage P4; T-10 is the ready item of E4. The P5 gate (every operation built, no `x-planned`) is not touched. |
| VI. One API Canon | `contracts/openapi.yaml` is changed in place, as in T-07; no draft under `specs/080-…/contracts/`, so the canon is the only file CI `Contract` compares. |
| VII. Core-Managed and Local Layers | No managed file is edited; core's problem schemas and contract rules are copied, not changed. |
| VIII. Decisions Recorded, English, Attributed | The grilling decisions are in #80 and ADR-0002, the product owner's `/me` answer is in Clarifications; everything in English. ADR-0002's status is the maintainer's: they accepted it in this session on 2026-12-09 ("Przyjmuję ADR-0002"), recorded with `af-adr`. |

Gate: pass. No violations; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/080-contract-core-rules/
├── spec.md
├── plan.md
├── research.md
├── data-model.md        # each operation's role; the changed schemas and responses
├── quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Files changed in the repository

```text
contracts/openapi.yaml    # 0.3.0
docs/tech.md              # the Contract row: oauth2 with the roles of ADR-0002, core's Problem
docs/GLOSSARY.md          # the term "application role"
docs/product.md           # cites ADR-0002 for sign-in and roles
docs/adr/                 # ADR-0002 accepted, ADR-0001 superseded (status only), the index
```

**Structure Decision**: Contract and documentation only. `web/`, `scripts/`, `.github/`,
`docs/roadmap.md` (its state changes after the merge, as for T-07) and the text of the ADRs are not
touched; only the ADR statuses change, and ADR-0002 notes its acceptance in More Information, on
the maintainer's acceptance of ADR-0002.

## Complexity Tracking

None.

## Stack react (`web/`)

Not affected – the prototype stays on its own schemas and mocks until T-08 aligns them with 0.3.0 (#79 P7).
