# Research: Raw material catalogue with inactive raw materials and the initial load, on the backend

## R1 – The initial load as a data migration (Q1, Q3, Q10)

- **Decision**: migration `0003_initial_load` writes the load as static SQL statements with bound
  values (no import of the application's models, which change in later stories, and no statement
  that reads a result, so the offline SQL that Squawk lints is the same load): the System user is
  joined by its subject `system`; every loaded row of `raw_material`, `composition`, `ingredient`,
  `ingredient_limit` and `limit_change` has `changed_by` (where the table has it) and both audit
  users equal to it, and `last_change_ts`, `change_ts` and the audit times equal to the
  transaction's `now()`. Identifiers come from the tables' defaults (`gen_random_uuid()`). The
  migration also creates the code sequence (R3) and replaces the comments of the four
  `changed_by_user_account_key` columns with the corrected definitions of Q10 (R7), so the
  database's comments equal `schema.sql`. Its downgrade deletes the loaded rows by their codes and
  names (with their history) and drops the sequence.
- **Rationale**: alembic runs a revision once per database, so a later upgrade never repeats or
  overwrites the load (FR-002); every environment, the tests' throwaway databases and gate 3
  included, starts with the same data. The tests empty the product tables before each test
  (`tests/api_support.py`), so they keep starting from an empty catalogue, and a test of the load
  reads a database migrated afresh.
- **Alternatives considered**: a command run once by an operator (Q1 B, rejected by the PO proxy);
  loading through the services (needs a principal and would change with the services).

## R2 – The initial data (Q2)

From the prototype's research R5 (`specs/011-raw-material-catalogue/research.md`) and mocks
(`web/src/mocks/data/raw-materials.ts`, `ingredients.ts`), themselves from SRC-03@v1 §Surowce,
§Limity and SRC-02@v1 §5.1, without the invented S-017, Panthenol and Allantoin.

Raw materials (all active, each one ingredient at 100 %, no price – CR-002):

| Code | Trade name | Ingredient | Function | Supplier |
|---|---|---|---|---|
| S-001 | Woda demineralizowana | Aqua | rozpuszczalnik | produkcja własna |
| S-002 | Gliceryna 99,5% | Glycerin | humektant | ChemPol |
| S-003 | Glycerine Pharma | Glycerin | humektant | Nordchem GmbH |
| S-004 | Niacinamide PC | Niacinamide | składnik aktywny | Nordchem GmbH |
| S-005 | HyaluronLow | Sodium Hyaluronate | humektant | BioActiva |
| S-006 | MCT Oil | Caprylic/Capric Triglyceride | emolient | ChemPol |
| S-007 | Lanette O | Cetearyl Alcohol | emulgator / zagęstnik | ChemPol |
| S-008 | GMS SE | Glyceryl Stearate | emulgator | ChemPol |
| S-009 | Masło shea rafinowane | Butyrospermum Parkii Butter | emolient | AfriLipids |
| S-010 | Vit E 70 | Tocopherol | przeciwutleniacz | Nordchem GmbH |
| S-011 | PHENOXETOL-P | Phenoxyethanol | konserwant | Nordchem GmbH |
| S-012 | Sensiva SC 50 | Ethylhexylglycerin | konserwant wspomagający | Nordchem GmbH |
| S-013 | Kwas salicylowy | Salicylic Acid | składnik aktywny | ChemPol |
| S-014 | Kompozycja Fresh Linen 22 | Parfum | kompozycja zapachowa | AromaLab |
| S-015 | Keltrol CG | Xanthan Gum | zagęstnik | ChemPol |
| S-016 | Kwas cytrynowy 50% | Citric Acid | regulator pH | ChemPol |

Limits (leave-on / rinse-off; source; verification date) – 32 rows:

| Ingredient | Kind | Form and values | Source | Verified |
|---|---|---|---|---|
| Aqua, Caprylic/Capric Triglyceride, Cetearyl Alcohol, Glyceryl Stearate, Butyrospermum Parkii Butter | legal | not restricted / not restricted | decyzja PO 2026-12-03 | – |
| Glycerin | internal | 15.000 / 20.000 | wewnętrzny (arkusz limitów) | 2026-09-02 |
| Niacinamide | internal | 5.000 / 5.000 | PR-RD-04 pkt 5.1 | 2026-06-15 |
| Sodium Hyaluronate | internal | 2.000 / 2.000 | PR-RD-04 pkt 5.1 | 2026-06-15 |
| Tocopherol | internal | 1.000 / 1.000 | wewnętrzny (arkusz limitów) | 2026-09-02 |
| Phenoxyethanol | legal | 1.000 / 1.000 | CosIng – zał. V | 2026-09-02 |
| Phenoxyethanol | internal | 0.800 / 1.000 | PR-RD-04 pkt 5.1 | 2026-06-15 |
| Salicylic Acid | legal | 2.000 / 3.000 | CosIng – zał. III | 2026-09-02 |
| Salicylic Acid | internal | 2.000 / 3.000 | PR-RD-04 pkt 5.1 | 2026-06-15 |
| Parfum | legal | text "wg IFRA" / text "wg IFRA" | certyfikat IFRA dostawcy | 2026-10-15 |
| Xanthan Gum | internal | 1.500 / 1.500 | wewnętrzny (arkusz limitów) | 2026-09-02 |
| Citric Acid | internal | text "q.s. do pH 5,0–5,5" / text "q.s." | wewnętrzny (arkusz limitów) | 2026-09-02 |
| Ethylhexylglycerin | – | no limit (missing) | – | – |

5 × 2 + 2 × 7 + 4 × 2 = 32 limits; each has one limit change `saved` with no previous form and
the same form, source and verification date. The texts are the sources' Polish (AGENTS.md: data
keeps its language). The prototype's verification date 2026-06-15 of the procedure's limits is the
day the procedure took effect (prototype R5).

## R3 – Codes never given again

- **Decision**: a PostgreSQL sequence `raw_material_code_seq` (created by `0003`, starting at 17)
  numbers new raw materials: `S-` and the number padded to three digits (`S-017`, `S-1000`). The
  service takes the next value only after every check has passed, so a refused request burns no
  number; a request that fails later (rare) leaves a gap, never a repeat. The tests' reset restarts
  it at 17 (`tests/api_support.py`).
- **Rationale**: the highest code in the table forgets a deleted highest code, which would then be
  given again (data model: "never given again", prototype R6); a sequence never goes back and two
  concurrent requests never get the same number. `scripts.schema_compare` compares tables only,
  and the logical model keeps the rule, not the mechanism.
- **Alternatives considered**: `max(code) + 1` under a lock (repeats a deleted highest code); a
  counter table (a model change for a mechanism).

## R4 – Usage of a raw material (Q7)

- **Decision**: a raw material is used when a `formula_line` refers to it (any phase of any
  version of any formula, whatever the state). `usedIn` groups the lines by formula (ordered by
  formula number) with the distinct names of its versions, newest first: version number
  descending, then letter. A version name is `v<number>` for an approved or superseded version and
  `v<number> <letter>` otherwise, as prototype v1's `versionName` (`web/src/domain/formula.ts`);
  the function lives in `app/formulas/` so that US-12 reuses it. `inUse` on the list comes from one
  `EXISTS` per row (one grouped query).
- **Rationale**: BR-14 says "any formula line"; one rule for deletion, composition lock and the
  "used" mark.

## R5 – Concurrency

- **Decision**: changing, deleting and setting the status of a raw material lock its row
  (`SELECT … FOR UPDATE`) before the usage check. A formula line insert (US-12) takes a key-share
  lock on the referenced raw material through its foreign key, which waits for that lock, so a
  line cannot appear between the check and the change. Creating or changing the composition
  inserts `composition`, whose foreign key key-share-locks the ingredient; a concurrent deletion of
  the ingredient (US-10, `FOR UPDATE` and its in-use check) is serialised with it; if the deletion
  wins, the insert fails on `fk_ingredient_composition` and the service answers 409
  `ingredient-unknown` (pg8000 raises a foreign key violation as `ProgrammingError`, so the
  service matches the constraint on any driver error; review R1-4).

## R6 – Refusals and the behaviour gate (Q4, Q5, Q6)

- **Decision**: `raw-material-text` is a request invariant: a type `RawMaterialText` that trims
  and refuses whitespace only with the error type `raw-material-text-blank` (US-10's `not_blank`),
  used by the three properties of `RawMaterialInput`, each naming `x-invariants:
  [raw-material-text]`; its vector file's input is the text itself. The 409 refusals
  (`ingredient-unknown`, `raw-material-in-use`, `raw-material-composition-locked`) are conflicts
  with stored state that the operations do not declare in `x-invariants`, which core's gate 3
  accepts (core #447); the codes are named in the operations' descriptions, as US-10 did.
  `createRawMaterial` gets a 409 response (Q5). An unknown raw material answers 404
  `raw-material-not-found`.
- **Rationale**: gate 3 accepts a 422 for a schema-valid body only with a code of the body's
  invariants; a random `ingredientId` is schema-valid, so its refusal cannot be a 422.

## R7 – Contract 0.3.4 and the models' wording (Q4, Q5, Q10)

- **Decision**: `contracts/openapi.yaml` 0.3.3 → 0.3.4: the six `x-planned: US-11` markers go;
  `createRawMaterial` gets `409`; the descriptions of `createRawMaterial`, `updateRawMaterial`,
  `deleteRawMaterial` name their 409 codes; `RawMaterialInput`'s three texts say "stored without
  outer whitespace; whitespace only is refused (`raw-material-text-blank`)" with `x-invariants`;
  `RawMaterial.changedBy` and `LimitChange.changedBy` say "System for the initial load"; a
  "Changes from 0.3.3" section; not breaking (descriptions, one more refusal of a request that never
  succeeded on 0.3.3, and the removal of markers). `docs/data-model.md`: the four definitions of
  `changed_by_user_account_key` say "… ; the System user for the initial load", then
  `af-derive-model` regenerates `docs/generated/schema.sql` (its `COMMENT ON` lines only – no
  table, column, type, key or constraint changes, so no model change in core ADR-0039's sense) and
  the package `docs/generated/data-model/`. `docs/domain-model.md`: the four relationship notes say
  "the System user for the initial load (FR-03, T-11)".
  The objects the canon nested inline in `RawMaterial` – the items of `composition` and of
  `usedIn` – become named components (`RawMaterialComposition`, `RawMaterialUsage`) with the same
  shape, because Pydantic emits every nested model as a component and gate 1 compares component
  names (US-10 research R13).
- **Rationale**: the PO proxy's Q10; the comment changes follow the generator.

## R8 – Status changes (Q8)

- **Decision**: `setRawMaterialStatus` with the current status returns the raw material without
  touching it (no `changed_by`, no `last_change_ts`, no audit update – the audited session writes
  only dirty rows).
