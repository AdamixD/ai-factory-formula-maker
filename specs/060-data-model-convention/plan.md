# Implementation Plan: The data model in core's data model convention, its package and contract 0.2.0

**Branch**: `feat/60-data-model-convention` | **Date**: 2026-12-09 | **Spec**: [spec.md](spec.md)
**Input**: Feature specification from `specs/060-data-model-convention/spec.md`

## Summary

This change rewrites `docs/data-model.md` from the T-06 format into core's data model convention,
following core ADR-0068 and the format of `af-derive-model`:
- keys, public identifiers, domains, validation rules, kinds and subject areas;
- the product domains Share Percent and Gram Quantity (BR-03, BR-17);
- the generated audit columns.

Core's managed scripts then generate `docs/generated/schema.sql`, the package
`docs/generated/data-model/` and the two ER diagrams. `contracts/openapi.yaml` moves to 0.2.0,
with the convention's names, decimals as strings and a mapping table from 0.1.0. The legacy marker
goes. Nothing under `web/` changes. The choices are in [research.md](research.md), and the
column-by-column mapping is in [data-model.md](data-model.md).

## Technical Context

**Language/Version**: Markdown (the model), YAML (the contract and `factory.yaml`), CSV (the product domains); core's generators run on Python 3 (standard library)
**Primary Dependencies**: core's managed scripts `scripts/data_model.py`, `data_model_ddl.py`, `data_model_package.py`, `data_model_diagram.py`, `scripts/ci/check_contract.py`; `openapi-spec-validator==0.9.0` through `uvx`
**Storage**: none yet. The DDL targets PostgreSQL 16 for the backend of E4.
**Testing**: the generators' `--check` modes, the OpenAPI validator, CI `Data model` and `Contract`; the ER diagrams checked by eye
**Target Platform**: documentation and contract only
**Project Type**: product repository with the `react` stack (the prototype is not touched)
**Performance Goals**: N/A
**Constraints**: no meaning changes (spec FR-001, FR-010); no file under `web/` (FR-012); every generated file equals its generator's output (GR-DATA-012, GR-DATA-019)
**Scale/Scope**: 16 tables, 35 relationships, 5 computed values, and a contract with 31 paths and about 1 600 lines

## Constitution Check

| Principle | Check |
|---|---|
| I. Spec-Driven | Full path: spec, plan, tasks and analyze before implement; the branch `feat/60-…` comes from issue #60. |
| II. Specs Are History, `docs/` Is the Living State | `docs/data-model.md`, `docs/domain-model.md` (BR-17) and `docs/roadmap.md` change. No existing spec changes. |
| III. Stable Identifiers | No FR, NFR, ADR or BR ID is reused or renumbered. BR-17 gains the batch bound, and its meaning stays. |
| IV. Sources Are Evidence | No source changes. The batch bound cites specs/018-batch-scaling FR-002. |
| V. Stages and Gates | The stage stays P3. The P4 gate evidence (the model with its DDL passing CI, a valid contract 0.x) holds after the change, now in core's convention. |
| VI. One API Canon | `contracts/openapi.yaml` is the only canon, and the spec names it. No draft goes under `specs/060-…/contracts/`. |
| VII. Core-Managed and Local Layers | No managed file is edited. The generators are run, never changed. The product's own files: `docs/data-model-domains.csv`, `docs/data-model-layout.json` (if needed) and the `data-model:` block of `.factory/factory.yaml`. |
| VIII. Decisions Recorded, English, Attributed | The product owner's decisions are in the spec's Clarifications and in #60. Everything is written in English. |

Gate: pass. No violations; Complexity Tracking stays empty.

## Project Structure

### Documentation (this feature)

```text
specs/060-data-model-convention/
├── spec.md
├── plan.md
├── research.md
├── data-model.md        # the T-06 → convention mapping
├── quickstart.md
├── checklists/requirements.md
└── tasks.md
```

### Files changed in the repository

```text
.factory/factory.yaml                 # data-model: block (name, schema, user-table, domains)
docs/data-model-domains.csv           # new: the product domains Share Percent, Gram Quantity
docs/data-model-abbreviations.csv     # new: the product abbreviations inci, qs (research R8)
docs/data-model.md                    # rewritten in the convention; legacy marker removed
docs/data-model-layout.json           # new: the pinned cells of the ER diagrams
docs/generated/schema.sql             # regenerated
docs/generated/data-model/            # new: 11 CSV, model.json, 2 SVG (generated)
docs/domain-model.md                  # BR-17: the batch bound; definitions only where the convention needs equal text
docs/GLOSSARY.md                      # only where the convention needs equal definition text
docs/roadmap.md                       # E8/T-07 in progress, T-09 and T-10 in E4, the #67 P3 fixes
contracts/openapi.yaml                # 0.2.0
```

**Structure Decision**: Documentation and contract only. `web/`, `scripts/` and `.github/` are
not touched.

## Stack react (`web/`)

Not affected. The prototype keeps its own Zod schemas and mocks until T-08 (E4) aligns them with
contract 0.2.0. That was the product owner's decision Q3.

## Phases

1. **Configuration and domains**: the `data-model:` block and `docs/data-model-domains.csv`.
2. **Model**: rewrite `docs/data-model.md` table by table from [data-model.md](data-model.md). Add
   the validation rules and the computed values, and remove the Mermaid diagram and the marker.
   Run `data_model_ddl.py`, `data_model_package.py` and `data_model_diagram.py` until every
   `--check` passes, then fix the diagrams' placement by eye.
3. **Domain model and glossary**: BR-17's bound, and any definition the convention needs to be
   equal.
4. **Contract 0.2.0**: rename the properties and parameters, take the enumerations from the rules,
   turn the decimals into strings, add the mapping table in `info.description`, and write nullable values in the rules' form (G3). Validate with the OpenAPI validator and `check_contract.py`.
5. **Roadmap**: T-07 and E8 `in-progress`, T-09 and T-10 in E4, E4 after E8, and the
   gate line in the future tense.

## Complexity Tracking

None.
