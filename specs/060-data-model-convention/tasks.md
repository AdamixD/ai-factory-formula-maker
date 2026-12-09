# Tasks: The data model in core's data model convention, its package and contract 0.2.0

**Input**: [spec.md](spec.md), [plan.md](plan.md), [research.md](research.md), [data-model.md](data-model.md)
**Tests**: the generators' `--check` modes, the OpenAPI validator and CI checks ([quickstart.md](quickstart.md)); no unit tests (no code changes).

## Phase 1: Setup

- [x] T001 Add the `data-model:` block to `.factory/factory.yaml`: name "Formula Maker", schema `formula_maker`, `user-table: user_account`, `domains: docs/data-model-domains.csv`, `abbreviations: docs/data-model-abbreviations.csv` (spec FR-006; research R8)
- [x] T002 Create `docs/data-model-domains.csv` with Share Percent (`_share_pct`, numeric(6,3), BR-03) and Gram Quantity (`_gram_qty`, numeric(8,1), BR-17) (spec FR-004; research R5)

## Phase 2: User Story 1 and 2 – the model in the convention, with the product domains (P1)

**Goal**: `docs/data-model.md` in core's convention; DDL, package and diagrams generated and checked.
**Independent test**: the three `--check` commands pass without the legacy marker.

- [x] T003 [US1] Rewrite the header of `docs/data-model.md`: remove the legacy marker and the Mermaid diagram, add the two generated diagram links (spec FR-008)
- [x] T004 [US1] Rewrite `## Relationships` with the Type column and the new foreign-key names; the association relationships identifying ([data-model.md](data-model.md) Relationships)
- [x] T005 [US1] [US2] Rewrite the tables `user_account`, `formula`, `reserved_formula_num`, `formula_version`, `formula_version_editor` with kind, subject area, exposure, keys and domains ([data-model.md](data-model.md) Columns)
- [x] T006 [US1] [US2] Rewrite the tables `phase`, `formula_line`, `raw_material`, `composition`, `ingredient`, `ingredient_limit`, `limit_change`
- [x] T007 [US1] [US2] Rewrite the tables `applied_limit`, `deviation`, `warning_acknowledgement`, `version_event`
- [x] T008 [US1] Add `## Validation rules` with the eleven list rules of research R6 (spec FR-003)
- [x] T009 [US2] Rewrite `## Computed values` with the new fields and domains; `total_mass_gram_qty` as Gram Quantity
- [x] T010 [US1] Run `python3 scripts/data_model_ddl.py`, `data_model_package.py` and `data_model_diagram.py`, fix every ERROR in the model, until each `--check` passes; record every WARN for the pull request (spec FR-007)
- [x] T011 [US1] Open both SVGs in a browser; pin cells in `docs/data-model-layout.json` where names, neighbours or lines are not readable; regenerate (GR-DATA-020)

## Phase 3: Domain model and glossary

- [x] T012 [US2] Add the batch bound of 1 g to 1 000 kg to BR-17 in `docs/domain-model.md`, citing specs/018-batch-scaling FR-002 (spec FR-005)
- [x] T013 Align a concept's definition in `docs/domain-model.md` and `docs/GLOSSARY.md` only where the convention needs the same text as the table's definition (spec FR-010)

## Phase 4: User Story 3 – contract 0.2.0 (P2)

**Goal**: contract 0.2.0 with the convention's names and a mapping from 0.1.0.
**Independent test**: the validator and `check_contract.py` pass; no surrogate-key name.

- [x] T014 [US3] Rename the properties and path parameters of `contracts/openapi.yaml` after the columns ([data-model.md](data-model.md)); `id` for public identifiers, `<parent>Id` for references
- [x] T015 [US3] Take every enumeration from its validation rule (lower snake case values); decimals as `type: string` with a pattern (core ADR-0051)
- [x] T016 [US3] Nullable values as `type: [<type>, "null"]` and nullable objects as `anyOf` (G3); the security scheme and `Problem` stay (T-10), unless a CI check of core v0.3.2 demands them
- [x] T017 [US3] Set `info.version` 0.2.0 and add the mapping table from 0.1.0 to `info.description` (spec FR-009)
- [x] T018 [US3] Validate: `uvx --from 'openapi-spec-validator==0.9.0' openapi-spec-validator contracts/openapi.yaml`, `python3 scripts/ci/check_contract.py --base origin/develop`

## Phase 5: Roadmap and polish

- [x] T019 Update `docs/roadmap.md`: E8 and T-07 `in-progress`; T-09 (invariant vectors, candidate rules) and T-10 (oauth2 scheme, core Problem/ProblemError) in E4; E4 after E8; the gate line in the future tense (spec FR-011)
- [x] T020 Run every command of [quickstart.md](quickstart.md); confirm no file under `web/` changed (spec FR-012, SC-004)

## Dependencies

T001–T002 → T003–T009 → T010 → T011; T012–T013 any time after T005; T014–T018 after T010 (the names are final); T019 any time; T020 last.
