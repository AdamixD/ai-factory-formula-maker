# Review record: 060-data-model-convention

## Round 1 – 2026-12-09 – `b8f605b`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R1-1 | P0 | standards | docs/data-model.md:185 | GR-DATA-009 | The definition of `composition.raw_material_key` ("The raw material.") restates the column name. | fixed in `9b483cf` |
| R1-2 | P0 | standards | docs/data-model.md:305 | GR-DATA-009 | The definition of `version_event.event_ts` ("When it happened.") restates the column name. | fixed in `9b483cf` |
| R1-3 | P1 | spec | docs/tech.md:15 | II | `docs/tech.md` still describes contract 0.1.0 from T-06 and a data model without the package, the ER diagrams and the product domains. | fixed in `9b483cf` |
| R1-4 | P1 | spec | docs/structure.md:17 | II | `docs/structure.md` does not describe the product domains, abbreviations, layout and the generated package; it says `generated/` holds only `schema.sql`. | fixed in `9b483cf` |
| R1-5 | P1 | spec | specs/060-data-model-convention/tasks.md:24 | AC US1/3 | No recorded check of the ER diagrams by eye (AC US1/3) and no record of the WARNs that T010 asks for. | fixed in `9b483cf` |
| R1-6 | P2 | contract, data, spec | contracts/openapi.yaml:1043 | BR-17 | `GramQuantity` accepts 0 and up to 9 999 999.9 g, so the batch bound of 1 g to 1 000 kg (BR-17, `range 1..1000000` in the model, 0.1.0 `minimum`/`maximum`) is lost for `batchSizeGramQty`; its description says "at most 1 000 kg". | fixed in `9b483cf` |
| R1-7 | P2 | contract, data, spec | contracts/openapi.yaml:1033 | BR-02; BR-03 | `SharePercent` accepts 0, so `lineSharePct`, `maxSharePct` and `compositionSharePct` lost the "greater than 0" of the model and of 0.1.0 (`exclusiveMinimum: 0`). | fixed in `9b483cf` |
| R1-8 | P2 | data | docs/data-model.md:116 | spec FR-001 | Four time-order checks of the T-06 DDL against `created_at` (sign-in, approval, discard, last change) are left only as prose; a check against `audit_create_ts` or a `rule:` would keep them. | fixed in `9b483cf` |
| R1-9 | P2 | data | docs/data-model.md:63 | core ADR-0038 | `user_account` names the concept `user` but carries the GLOSSARY text of "user account", which differs from the Concepts row of `user`. | fixed in `9b483cf` |
| R1-10 | P3 | contract | contracts/openapi.yaml:1383 | – | `Total.totalSharePct` and `differenceSharePct` are now capped at 9999.999 (ShareSum); the mapping names only the rename, not the narrowing. | fixed in `9b483cf` |
| R1-11 | P3 | contract | contracts/openapi.yaml:1623 | – | `LimitChange.sourceDesc` stays nullable without a minimum length, while `limit_change.source_desc` is `Null: no`, `length 1..200`. | fixed in `9b483cf` |
| R1-12 | P3 | data | docs/data-model-domains.csv:3 | BR-17 | The Gram Quantity domain carries the batch range, but it also types line masses below 1 g and the total mass; the range belongs to the columns. | fixed in `9b483cf` |
| R1-13 | P3 | standards | docs/data-model.md:43 | – | The phrase "is the edit of" (user_account → formula_version_editor) does not read as a sentence. | fixed in `9b483cf` |
| R1-14 | P3 | spec | specs/060-data-model-convention/tasks.md:17 | – | T008 says twelve list rules; R6 and the model have eleven. | fixed in `9b483cf` |
| R1-15 | P3 | spec | docs/data-model-abbreviations.csv | – | The abbreviations file and the `abbreviations:` key are not named in plan.md or T001. | fixed in `9b483cf` |
| R1-16 | P3 | spec | specs/060-data-model-convention/data-model.md:169 | FR-001 | `formula → reserved_formula_num` changed from `1 : 0..n` to `1 : 0..1`, but the mapping says every relationship keeps its cardinality. | fixed in `9b483cf` |

Verdict: blocked

## Round 2 – 2026-12-09 – `9b483cf`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R2-1 | P2 | data, contract, spec | contracts/openapi.yaml:1326 | BR-03 | `EffectiveLimit.maxSharePct` (used by `AppliedLimit`) and `IngredientCheck.exceeded.maxSharePct` stay `SharePercent` and accept "0", while `applied_limit.max_share_pct` is `> 0, <= 100`; the mapping text says such values are `PositiveSharePercent`. | fixed in `a3ad916` |
| R2-2 | P2 | data | docs/data-model.md:63 | core ADR-0038 | The parenthetical in `Concept:` of `user_account` reaches `model.json` as the concept name, which then names no concept of the domain model; the note belongs in the definition or the Origin. | fixed in `a3ad916` |
| R2-3 | P3 | contract, data | contracts/openapi.yaml:81 | BR-17 | The description still says batch sizes are `GramQuantity` (lines 12-13 and 81) next to the new sentence that a batch size is `BatchSize`. | fixed in `a3ad916` |

Verdict: pass with remarks

## Round 3 – 2026-12-09 – `a3ad916`

Axes: spec, standards, contract, data

Reviewers: subagent, claude-opus-5-5

| ID | Severity | Axis | Location | Cites | Finding | Status |
|---|---|---|---|---|---|---|
| R3-1 | P3 | contract | contracts/openapi.yaml:83 | AC US3/2 | The mapping says every limit is `PositiveSharePercent` "as in 0.1.0", but in 0.1.0 only the limit input excluded 0; the response limit values are narrowed in 0.2.0 and the text does not name it. | open |
| R3-2 | P3 | standards | contracts/openapi.yaml:13 | – | The edited paragraphs of `info.description` are no longer wrapped evenly (line 13 stops early, line 85 runs to about 117 characters). | open |

Verdict: pass with remarks
