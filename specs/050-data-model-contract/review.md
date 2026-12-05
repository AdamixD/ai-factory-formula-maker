# Review record: 050-data-model-contract

## Round 1 – 2026-12-05 – `5768beb`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P1 | spec | contracts/openapi.yaml:53 | FR-25 (deprecated → FR-37); CR-006 | `listFormulas` and `getFormula` cite the deprecated FR-25 in `x-fr` instead of FR-37 (also found by the contract axis). | fixed in `fb91c0e` |
| R1-2 | P1 | spec | docs/requirements/requirements.md:49 | AC US4/1 | AC US4/1 requires FR-31 to use the glossary term "ingredient total", but FR-31 still says "each ingredient's total in the version"; reword it through a change request or correct the scenario. | fixed in `56b3db0` |
| R1-3 | P1 | spec | docs/data-model.md:140 | AC US1/1; BR-01 | BR-01 is the only business rule no `check:`, `rule:` or Origin of the logical model cites (also found by the data axis). | fixed in `fb91c0e` |
| R1-4 | P1 | spec | specs/050-data-model-contract/quickstart.md | AC US2/1–3, AC US3/1–3, AC US4/1–2 | No test or recorded check covers the scenarios of US2, US3 and US4; the quickstart covers US1 and US4/3 only and records no results. | fixed in `fb91c0e` |
| R1-5 | P1 | data | docs/data-model.md:57 | FR-07; BR-26; core ADR-0038 | `formula_version → phase` is `1 : 0..n` in the logical model but 1..n in the domain model; the two must agree, with the reason. | fixed in `fb91c0e` |
| R1-6 | P1 | data | docs/data-model.md:309 | GLOSSARY version event; core ADR-0038 | The definition of `version_event` is not the glossary meaning. | fixed in `fb91c0e` |
| R1-7 | P1 | data | docs/data-model.md:95 | GLOSSARY user account; core ADR-0038 | The definition of `user_account` leaves out "latest" and the roles clause of the glossary meaning. | fixed in `fb91c0e` |
| R1-8 | P1 | data | docs/data-model.md:182 | FR-31; BR-19; FR-20 | `formula_line.share`, `deviation.ingredient_total` and `version_event.ingredient_total` disclose the recipe and should be class `confidential`. | fixed in `fb91c0e` |
| R1-9 | P2 | spec | contracts/openapi.yaml:749 | FR-004; FR-011; FR-39 | `saveLimit`, `deleteLimit` and `verifyLimit` write a limit change but do not name FR-39 or say so (also found by the contract axis). | fixed in `fb91c0e` |
| R1-10 | P2 | spec | specs/050-data-model-contract/tasks.md:79 | FR-010 | No task records the decision to stop the proof of concept after P3 when T-06 is done. | fixed in `fb91c0e` |
| R1-11 | P2 | spec | specs/050-data-model-contract/plan.md:10 | II | The plan does not describe the history of limits (CR-008, FR-39, BR-27, `limit_change`). | fixed in `fb91c0e` |
| R1-12 | P2 | data | docs/data-model.md:72 | core ADR-0038; FR-23 | Several foreign keys have no relationship in the domain model (version event to ingredient, related version, previous author; user last changed raw material, ingredient, limit), and "takes over" has no stated mapping. | fixed in `fb91c0e` |
| R1-13 | P2 | data | docs/data-model.md:63 | BR-27; FR-39 | `ingredient → limit_change` cascades on delete while BR-27 keeps the history; restrict or say so in BR-27. | fixed in `fb91c0e` |
| R1-14 | P2 | data | docs/data-model.md:258 | FR-39; FR-28 | `limit_change.source` is nullable though FR-39 requires the source. | fixed in `fb91c0e` |
| R1-15 | P2 | data | docs/data-model.md:316 | NFR-02 | `version_event.type` has no `superseded`, a state change NFR-02 records. | fixed in `fb91c0e` |
| R1-16 | P2 | data | docs/domain-model.md:50 | core ADR-0038 | The domain model's definition of reserved formula number differs from the glossary. | fixed in `fb91c0e` |
| R1-17 | P3 | spec | docs/requirements/changes.md:20 | – | CR-006's impact omits the roadmap rows E2 and T-02 it changes. | fixed in `fb91c0e` |
| R1-18 | P3 | standards | contracts/openapi.yaml:1511 | – | The limit form and raw material status enumerations are repeated instead of shared through `$ref`. | fixed in `fb91c0e` |
| R1-19 | P3 | standards | contracts/openapi.yaml:1586 | – | `Ingredient.rawMaterials[].code` lacks the raw material code pattern. | fixed in `fb91c0e` |
| R1-20 | P3 | standards | docs/roadmap.md:36 | – | The FR IDs of the US-04 and US-08 rows are out of order. | fixed in `fb91c0e` |
| R1-21 | P3 | data | docs/data-model.md:140 | – | Enumeration values mix underscores (`not_selected`, `in_use`) and hyphens (`not-selected`, `not-restricted`). | carried: R2-5 |
| R1-22 | P3 | data | docs/data-model.md:252 | FR-39 | The previous and new value and condition of `limit_change` lack the "present exactly when" rules of `ingredient_limit`. | fixed in `fb91c0e` |

Verdict: blocked

## Round 2 – 2026-12-05 – `fb91c0e`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P0 | spec | docs/requirements/requirements.md:49 | III | The accepted FR-31 was edited in place without a change request, a new row or a quoted acceptance. | fixed in `56b3db0` |
| R2-2 | P1 | spec | contracts/openapi.yaml:1143 | FR-009; SC-004 | The new event type `superseded` is not in prototype v1, and research R8 does not record the difference; the Origin still cites the prototype schema for it. | fixed in `56b3db0` |
| R2-3 | P3 | spec | docs/domain-model.md:285 | – | "none after the initial load" should read "none for the initial load". | fixed in `56b3db0` |
| R2-4 | P3 | data | docs/data-model.md:309 | NFR-02 | The version event definition (also in the glossary and the domain model) lists the steps but leaves out being superseded. | fixed in `56b3db0` |
| R2-5 | P3 | data | docs/data-model.md:140 | – | Enumeration values mix underscores and hyphens (R1-21). | carried: R3-3 |
| R2-6 | P3 | standards | specs/050-data-model-contract/quickstart.md:60 | – | quickstart.md and research.md end with an extra blank line. | fixed in `56b3db0` |

Verdict: blocked

## Round 3 – 2026-12-05 – `56b3db0`

Axes: spec, standards, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P3 | spec | specs/050-data-model-contract/quickstart.md:56 | – | The results say "research R8: 16 differences", but R8 now lists 17 (D17). | open |
| R3-2 | P3 | spec | specs/050-data-model-contract/plan.md:76 | – | The plan still lists "FR-31 wording" among the changes to `requirements/`, though FR-31 stays unchanged. | open |
| R3-3 | P3 | data | docs/data-model.md:140 | – | Enumeration values mix underscores and hyphens; research R10 records that they follow prototype v1. | open |

Verdict: pass with remarks
