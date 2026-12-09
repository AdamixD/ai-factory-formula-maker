# Data model – formula-maker

The logical relational model of what formula-maker stores. Derived from `docs/domain-model.md`,
prototype v1 (`docs/ux/acceptance/prototype-v1.md`, tag `prototype-v1`; the schemas in
`web/src/domain/`), the register and the grilling of T-06 (`specs/050-data-model-contract/spec.md`
Clarifications). Terms: `docs/GLOSSARY.md`. Shares, totals and limits are % w/w with three
decimals (BR-03); batch sizes and masses are grams with one decimal (BR-17). People and their
roles come from the company user directory; the product keeps the name of everyone who acted.

Format: legacy – migrating in #60

```mermaid
erDiagram
  FORMULA ||--|{ FORMULA_VERSION : has
  FORMULA ||--o| RESERVED_FORMULA_NUMBER : "is kept by"
  FORMULA_VERSION |o--o{ FORMULA : "is the source of"
  FORMULA_VERSION |o--o{ FORMULA_VERSION : "is the source of"
  FORMULA_VERSION ||--o{ PHASE : "is divided into"
  PHASE ||--o{ FORMULA_LINE : contains
  RAW_MATERIAL ||--o{ FORMULA_LINE : "is used in"
  RAW_MATERIAL ||--|{ COMPOSITION : "consists of"
  INGREDIENT ||--o{ COMPOSITION : "is part of"
  INGREDIENT ||--o{ INGREDIENT_LIMIT : has
  INGREDIENT ||--o{ LIMIT_CHANGE : "has the history of"
  FORMULA_VERSION ||--o{ APPLIED_LIMIT : records
  INGREDIENT ||--o{ APPLIED_LIMIT : "is subject of"
  FORMULA_VERSION ||--o{ DEVIATION : has
  INGREDIENT ||--o{ DEVIATION : "is subject of"
  FORMULA_VERSION ||--o{ WARNING_ACKNOWLEDGEMENT : has
  INGREDIENT ||--o{ WARNING_ACKNOWLEDGEMENT : "is subject of"
  FORMULA_VERSION ||--|{ FORMULA_VERSION_EDITOR : "is edited by"
  FORMULA_VERSION ||--o{ VERSION_EVENT : records
  INGREDIENT |o--o{ VERSION_EVENT : "is subject of"
  FORMULA_VERSION |o--o{ VERSION_EVENT : "is referred to by"
  USER_ACCOUNT ||--o{ FORMULA_VERSION : authors
  USER_ACCOUNT |o--o{ FORMULA_VERSION : approves
  USER_ACCOUNT |o--o{ FORMULA_VERSION : discards
  USER_ACCOUNT ||--o{ FORMULA_VERSION_EDITOR : edits
  USER_ACCOUNT ||--o{ RESERVED_FORMULA_NUMBER : reserves
  USER_ACCOUNT ||--o{ DEVIATION : requests
  USER_ACCOUNT |o--o{ DEVIATION : decides
  USER_ACCOUNT ||--o{ WARNING_ACKNOWLEDGEMENT : gives
  USER_ACCOUNT ||--o{ VERSION_EVENT : performs
  USER_ACCOUNT |o--o{ VERSION_EVENT : "is replaced as author in"
  USER_ACCOUNT |o--o{ RAW_MATERIAL : "last changed"
  USER_ACCOUNT |o--o{ INGREDIENT : "last changed"
  USER_ACCOUNT |o--o{ INGREDIENT_LIMIT : "last changed"
  USER_ACCOUNT |o--o{ LIMIT_CHANGE : makes
```

## Relationships

| Parent | Child | Foreign key | Phrase (parent → child) | Phrase (child → parent) | Cardinality (parents per child : children per parent) | On delete |
|---|---|---|---|---|---|---|
| formula | formula_version | formula_id | has | belongs to | 1 : 1..n | restrict |
| formula | reserved_formula_number | formula_id | is kept by (once discarded) | keeps the record of | 1 : 0..n | restrict |
| formula_version | formula | source_formula_version_id | is the source of | is copied from | 0..1 : 0..n | restrict |
| formula_version | formula_version | source_formula_version_id | is the source of | is started from (a variant) | 0..1 : 0..n | restrict |
| formula_version | phase | formula_version_id | is divided into | belongs to | 1 : 0..n | cascade |
| phase | formula_line | phase_id | contains | belongs to | 1 : 0..n | cascade |
| raw_material | formula_line | raw_material_id | is used in | uses | 1 : 0..n | restrict |
| raw_material | composition | raw_material_id | consists of | is part of | 1 : 1..n | cascade |
| ingredient | composition | ingredient_id | is part of | consists of | 1 : 0..n | restrict |
| ingredient | ingredient_limit | ingredient_id | has | applies to | 1 : 0..n | cascade |
| ingredient | limit_change | ingredient_id | has the history of | is a change of a limit of | 1 : 0..n | cascade |
| formula_version | applied_limit | formula_version_id | records | is recorded with | 1 : 0..n | restrict |
| ingredient | applied_limit | ingredient_id | is subject of | concerns | 1 : 0..n | restrict |
| formula_version | deviation | formula_version_id | has | is granted for | 1 : 0..n | restrict |
| ingredient | deviation | ingredient_id | is subject of | concerns | 1 : 0..n | restrict |
| formula_version | warning_acknowledgement | formula_version_id | has | is given for | 1 : 0..n | restrict |
| ingredient | warning_acknowledgement | ingredient_id | is subject of | concerns | 1 : 0..n | restrict |
| formula_version | formula_version_editor | formula_version_id | is edited by | edits | 1 : 1..n | restrict |
| formula_version | version_event | formula_version_id | records | is recorded with | 1 : 0..n | restrict |
| ingredient | version_event | ingredient_id | is subject of | concerns | 0..1 : 0..n | restrict |
| formula_version | version_event | related_formula_version_id | is referred to by | refers to | 0..1 : 0..n | restrict |
| user_account | formula_version | author_user_account_id | authors | is authored by | 1 : 0..n | restrict |
| user_account | formula_version | approved_by_user_account_id | approves | is approved by | 0..1 : 0..n | restrict |
| user_account | formula_version | discarded_by_user_account_id | discards | is discarded by | 0..1 : 0..n | restrict |
| user_account | formula_version_editor | user_account_id | edits | is the edit of | 1 : 0..n | restrict |
| user_account | reserved_formula_number | reserved_by_user_account_id | reserves (by discarding the formula) | is reserved by | 1 : 0..n | restrict |
| user_account | deviation | requested_by_user_account_id | requests | is requested by | 1 : 0..n | restrict |
| user_account | deviation | decided_by_user_account_id | decides | is decided by | 0..1 : 0..n | restrict |
| user_account | warning_acknowledgement | given_by_user_account_id | gives | is given by | 1 : 0..n | restrict |
| user_account | version_event | performed_by_user_account_id | performs | is performed by | 1 : 0..n | restrict |
| user_account | version_event | previous_author_user_account_id | is replaced as author in | replaces the author | 0..1 : 0..n | restrict |
| user_account | raw_material | changed_by_user_account_id | last changed | was last changed by | 0..1 : 0..n | restrict |
| user_account | ingredient | changed_by_user_account_id | last changed | was last changed by | 0..1 : 0..n | restrict |
| user_account | ingredient_limit | changed_by_user_account_id | last changed | was last changed by | 0..1 : 0..n | restrict |
| user_account | limit_change | changed_by_user_account_id | makes | is made by | 0..1 : 0..n | restrict |

A formula version that is not discarded has 1..n phases (FR-06, FR-07; the prototype's composition has at least one); a discarded variant has none (BR-26), so `formula_version → phase` is `1 : 0..n`. `formula → reserved_formula_number` is 0..1 per formula: the unique key on
`reserved_formula_number.formula_id` holds it. A formula has 1..n versions, a raw material 1..n
composition rows and a version 1..n editors: the application creates them together (FR-06,
FR-30, BR-09).

## user_account
**User Account** – The record formula-maker keeps of a user of the company user directory: the directory's identifier and the latest name, so that records name who acted after the person leaves; the roles stay in the directory.
Concept: user · System of record: company user directory (ADR-0001; formula-maker keeps the name)

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the user account in formula-maker. | – |
| directory_id | text | no | UK | – | personal | Identifier of the user in the company user directory, from the sign-in. | GLOSSARY user account; ADR-0001 |
| name | text | no | – | length 1..200 | personal | The user's first and last name as the directory gave it at the latest sign-in, shown in records and on formula sheets. | FR-38; NFR-02; ADR-0001; `web/src/domain/user.ts` |
| created_at | timestamp | no | – | – | – | When the user first signed in. | – |
| signed_in_at | timestamp | no | – | check: signed_in_at >= created_at | – | When the user last signed in and the name was refreshed. | – |

## formula
**Formula** – A product's quantitative composition in % w/w, identified by its number and name, with its versions.
Concept: formula · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the formula. | – |
| number | text | no | UK | pattern ^[A-ZĄĆĘŁŃÓŚŹŻ]{1,4}-[0-9]{1,4}$, rule: never changes and never reused (BR-12) | – | The formula number a technologist gives, such as KN-07. | FR-06; BR-12; GLOSSARY formula number; `web/src/domain/formula.ts` |
| name | text | no | – | length 1..120 | – | Name of the formula, such as Krem nawilżający 50 ml. | FR-06; `web/src/domain/formula.ts` |
| status | enum(in_use, discarded) | no | – | rule: discarded when its only versions were discarded and none was approved (BR-26) | – | Stage of the formula in its lifecycle. | FR-35; BR-26; domain-model formula lifecycle |
| source_formula_version_id | uuid | yes | FK → formula_version.id | – | – | The version this formula was copied from; empty for a formula created new. | FR-22; BR-26 |
| created_at | timestamp | no | – | – | – | When the formula was created or copied. | – |

## reserved_formula_number
**Reserved Formula Number** – The number of a discarded formula, kept with who discarded it and when and with the formula's record (its versions and their history); no new formula or copy may take it.
Concept: reserved formula number · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the reservation. | – |
| formula_id | uuid | no | UK, FK → formula.id | rule: a formula with status discarded (BR-26) | – | The discarded formula whose number stays reserved. | FR-35; BR-12; BR-26 |
| reserved_by_user_account_id | uuid | no | FK → user_account.id | – | – | The user who discarded the formula's only version. | FR-35; BR-26 |
| reserved_at | timestamp | no | – | – | – | When the formula was discarded and its number reserved. | – |

## formula_version
**Formula Version** – One numbered state of a formula (v1, v2, …) that goes through draft, submission and approval; until one is approved, the next version may exist as several variants, each a formula version of its own.
Concept: formula version · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the formula version. | – |
| formula_id | uuid | no | FK → formula.id, UK(formula_id, version_number, letter) | – | – | The formula the version belongs to. | FR-06; FR-32 |
| version_number | integer | no | UK(formula_id, version_number, letter) | >= 1, rule: open variants of one number at a time, the number after the latest approved version (BR-10) | – | The version number, 1 for the first version. | FR-32; BR-10; `web/src/domain/formula.ts` |
| letter | text | no | UK(formula_id, version_number, letter) | pattern ^[A-Z]$, rule: never reused within a version number (BR-10) | – | The variant letter, A for the first variant of a number; shown only while the variant is not approved. | FR-32; BR-10; GLOSSARY variant |
| status | enum(draft, submitted, approved, superseded, not_selected, discarded) | no | – | rule: submitted only with a total of 100.00 % ±0.01 % (BR-01), at most one approved version per formula (GLOSSARY version in force; BR-11, BR-25, BR-26) | – | Stage of the version in its lifecycle. | FR-12; FR-13; FR-32; FR-35; domain-model formula version lifecycle |
| product_type | enum(leave-on, rinse-off) | no | – | rule: changed only on a draft (FR-27, BR-11) | – | Whether the product is leave-on or rinse-off; it selects the limits. | FR-06; FR-27; GLOSSARY product type |
| author_user_account_id | uuid | no | FK → user_account.id | – | – | The technologist responsible for the version; changes when another technologist takes the draft over. | FR-06; FR-23; GLOSSARY author |
| approved_by_user_account_id | uuid | yes | FK → user_account.id | rule: a reviewer who never edited the version (BR-09) | – | The reviewer who approved the version; empty until it is approved. | FR-13; BR-09 |
| approved_at | timestamp | yes | – | check: approved_at >= created_at | – | When the version was approved; empty until then. | – |
| discarded_by_user_account_id | uuid | yes | FK → user_account.id | rule: only the author discards, only a draft (BR-26) | – | The author who discarded the variant; empty unless it is discarded. | FR-35; BR-26 |
| discarded_at | timestamp | yes | – | check: discarded_at >= created_at | – | When the variant was discarded; empty unless it is. | – |
| source_formula_version_id | uuid | yes | FK → formula_version.id | rule: a version of the same formula (FR-32) | – | The version the variant was started from; empty for the first version of a new or copied formula. | FR-32; BR-10 |
| created_at | timestamp | no | – | – | – | When the version was created. | – |
| changed_at | timestamp | no | – | check: changed_at >= created_at | – | When the composition, the product type or the state last changed. | – |

## formula_version_editor
**Formula Version Editor** – A user who edited a formula version: its author, every author before a take-over and everyone who changed its composition or product type.
Concept: relationship user edits formula version · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the editor record. | – |
| formula_version_id | uuid | no | FK → formula_version.id, UK(formula_version_id, user_account_id) | – | – | The version that was edited. | FR-13; BR-09 |
| user_account_id | uuid | no | FK → user_account.id, UK(formula_version_id, user_account_id) | – | – | The user who edited it; never its approver (BR-09). | FR-13; FR-15; BR-09 |
| added_at | timestamp | no | – | – | – | When the user first edited the version. | – |

## phase
**Phase** – A group of raw materials prepared together, labelled A–E in order, with a description such as aqueous, oil or cool-down.
Concept: phase · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the phase. | – |
| formula_version_id | uuid | no | FK → formula_version.id, UK(formula_version_id, letter) | – | – | The version the phase belongs to. | FR-07 |
| letter | enum(A, B, C, D, E) | no | UK(formula_version_id, letter) | rule: ordered by letter (BR-13) | – | The phase's letter, which also gives its order. | FR-07; BR-13; SRC-02@v1 §3.1 |
| description | text | no | – | length 0..60 | – | What the phase is, such as wodna, olejowa or chłodzenia (cool-down). | FR-06; FR-07; `web/src/domain/composition.ts` |

## formula_line
**Formula Line** – One raw material in one phase of a formula version, with its share.
Concept: formula line · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the formula line. | – |
| phase_id | uuid | no | FK → phase.id, UK(phase_id, raw_material_id) | – | – | The phase the line belongs to. | FR-08 |
| raw_material_id | uuid | no | FK → raw_material.id, UK(phase_id, raw_material_id) | rule: an active raw material when the line is added (FR-04, BR-14), at most once per phase (BR-24) | – | The raw material of the line. | FR-08; BR-24 |
| share | decimal(6,3) | yes | – | > 0, <= 100, rule: empty exactly when the line is q.s. (BR-02) | confidential | The line's share of the product, in % w/w with three decimals; empty for the q.s. line, whose share is computed. | FR-08; FR-09; BR-02; BR-03; GLOSSARY share |
| qs | boolean | no | – | rule: at most one q.s. line per version, only for water (Aqua) (BR-02) | – | Whether the line is the water line whose share makes the total 100 %. | FR-09; BR-02; GLOSSARY q.s. |
| position | integer | no | – | >= 1 | – | The place of the line in its phase, in the order its author gives (BR-24). | FR-08; BR-24 |

## raw_material
**Raw Material** – A trade product from a supplier, identified by its code (such as S-002), with its composition of ingredients.
Concept: raw material · System of record: formula-maker (initial load from SRC-03@v1)

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the raw material. | – |
| code | text | no | UK | pattern ^S-[0-9]{3,}$, rule: assigned by the product and never given again | – | The raw material's code, such as S-002. | FR-30; SRC-03@v1 §Surowce; `web/src/domain/raw-material.ts` |
| trade_name | text | no | – | length 1..120 | – | The supplier's trade name, such as Gliceryna 99,5%. | FR-30; SRC-03@v1 §Surowce |
| function | text | no | – | length 1..80 | – | What the raw material does in a formula, such as humektant. | FR-30; SRC-03@v1 §Surowce |
| supplier | text | no | – | length 1..120 | confidential | The company that supplies the raw material. | FR-30; SRC-03@v1 §Surowce |
| status | enum(active, inactive) | no | – | rule: deleted only when used in no formula line (BR-14) | – | Whether the raw material can be chosen for new formula lines. | FR-04; BR-14; domain-model raw material lifecycle |
| changed_by_user_account_id | uuid | yes | FK → user_account.id | – | – | The senior technologist who last changed the raw material; empty after the initial load. | NFR-02; FR-03 |
| changed_at | timestamp | no | – | – | – | When the raw material was last changed or loaded. | – |

## composition
**Composition** – The ingredients a raw material consists of, each with its composition share.
Concept: relationship raw material consists of ingredient · System of record: formula-maker (initial load from SRC-03@v1)

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the composition row. | – |
| raw_material_id | uuid | no | FK → raw_material.id, UK(raw_material_id, ingredient_id) | rule: never changes once the raw material is used in a formula line (BR-22) | – | The raw material. | FR-30; BR-22 |
| ingredient_id | uuid | no | FK → ingredient.id, UK(raw_material_id, ingredient_id) | – | – | An ingredient the raw material consists of. | FR-30 |
| composition_share | decimal(6,3) | no | – | > 0, <= 100, rule: one ingredient at 100 in the first release (BR-15) | – | The mass fraction of the ingredient in the raw material, in %. | FR-30; BR-15; GLOSSARY composition share |

## ingredient
**Ingredient** – A substance identified by its INCI name (International Nomenclature of Cosmetic Ingredients); limits belong to it.
Concept: ingredient · System of record: formula-maker (initial load from SRC-03@v1)

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the ingredient. | – |
| inci | text | no | UK | length 1..120, rule: unique ignoring case and surrounding spaces; renamed only while no raw material consists of it (BR-23) | – | The INCI name, such as Glycerin. | FR-28; BR-23; GLOSSARY ingredient; `web/src/domain/ingredient.ts` |
| changed_by_user_account_id | uuid | yes | FK → user_account.id | – | – | The regulatory user who last changed the ingredient or its limits; empty after the initial load. | NFR-02; FR-03; BR-18 |
| changed_at | timestamp | no | – | – | – | When the ingredient or its limits last changed or were loaded. | – |

## ingredient_limit
**Ingredient Limit** – The maximum concentration of an ingredient in % w/w for a product type: a number, a text condition or not restricted, with its source and the date regulatory verified it (empty until then).
Concept: limit · System of record: formula-maker (kept by regulatory; initial load from SRC-02@v1 §5.1 and SRC-03@v1)

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the limit. | – |
| ingredient_id | uuid | no | FK → ingredient.id, UK(ingredient_id, kind, product_type) | – | – | The ingredient the limit applies to. | FR-28; BR-21 |
| kind | enum(legal, internal) | no | UK(ingredient_id, kind, product_type) | – | – | Whether the limit is legal (no deviation possible) or internal. | FR-28; BR-05; BR-21; GLOSSARY legal limit, internal limit |
| product_type | enum(leave-on, rinse-off) | no | UK(ingredient_id, kind, product_type) | – | – | The product type the limit applies to. | FR-28; BR-21 |
| form | enum(number, text, not-restricted) | no | – | – | – | Whether the limit is a number, a text condition or not restricted. | FR-28; GLOSSARY limit, not restricted |
| value | decimal(6,3) | yes | – | > 0, <= 100, rule: present exactly when the form is number | – | The maximum concentration in % w/w with three decimals. | FR-28; BR-03; SRC-03@v1 §Limity |
| condition | text | yes | – | length 1..200, rule: present exactly when the form is text | – | The text condition, such as wg IFRA. | FR-28; SRC-03@v1 §Limity; `web/src/domain/ingredient.ts` |
| source | text | no | – | length 1..200 | – | Where the limit comes from, such as CosIng – zał. V. | FR-28; `web/src/domain/ingredient.ts` |
| verified_on | date | yes | – | rule: never in the future | – | The day regulatory last verified the limit; empty until then. | FR-28; GLOSSARY limit, to verify |
| changed_by_user_account_id | uuid | yes | FK → user_account.id | – | – | The regulatory user who last changed or verified the limit; empty after the initial load. | NFR-02; FR-03; BR-18 |
| changed_at | timestamp | no | – | – | – | When the limit was last changed, verified or loaded. | – |

## limit_change
**Limit Change** – One recorded save, verification or removal of a limit, with the limit before and after, its source and verification date, who made it and when; the limit after it applies from that moment until the next change.
Concept: limit change · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the limit change. | – |
| ingredient_id | uuid | no | FK → ingredient.id | rule: written with every save, verification or removal of a limit and never changed (BR-27) | – | The ingredient whose limit changed. | FR-39; BR-27 |
| kind | enum(legal, internal) | no | – | – | – | Whether the changed limit is the legal or the internal one. | FR-39; FR-28 |
| product_type | enum(leave-on, rinse-off) | no | – | – | – | The product type of the changed limit. | FR-39; FR-28 |
| change_type | enum(saved, verified, removed) | no | – | – | – | What regulatory did: saved a new or changed limit, verified it, or removed it. | FR-39 |
| previous_form | enum(number, text, not-restricted) | yes | – | rule: empty when there was no limit before | – | The form of the limit before the change. | FR-39 |
| previous_value | decimal(6,3) | yes | – | > 0, <= 100, rule: present exactly when previous_form is number | – | The numeric limit before the change, in % w/w. | FR-39; BR-03 |
| previous_condition | text | yes | – | length 1..200, rule: present exactly when previous_form is text | – | The text condition before the change. | FR-39 |
| new_form | enum(number, text, not-restricted) | yes | – | rule: empty exactly when the limit was removed | – | The form of the limit after the change. | FR-39 |
| new_value | decimal(6,3) | yes | – | > 0, <= 100, rule: present exactly when new_form is number | – | The numeric limit after the change, in % w/w. | FR-39; BR-03 |
| new_condition | text | yes | – | length 1..200, rule: present exactly when new_form is text | – | The text condition after the change. | FR-39 |
| source | text | no | – | length 1..200 | – | The source of the limit after the change, or of the limit removed. | FR-39; FR-28 |
| verified_on | date | yes | – | – | – | The verification day of the limit after the change; empty when nobody has verified it. | FR-39; FR-28 |
| changed_by_user_account_id | uuid | yes | FK → user_account.id | – | – | The regulatory user who made the change; empty for the initial load. | FR-39; FR-03; BR-18 |
| changed_at | timestamp | no | – | – | – | When the change was made; the limit after it applies from this moment. | – |

## applied_limit
**Applied Limit** – The effective limit of an ingredient recorded with a formula version when it is approved.
Concept: applied limit · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the applied limit. | – |
| formula_version_id | uuid | no | FK → formula_version.id, UK(formula_version_id, ingredient_id) | rule: recorded at approval and never changed (BR-11, BR-16) | – | The approved version. | FR-13; BR-16 |
| ingredient_id | uuid | no | FK → ingredient.id, UK(formula_version_id, ingredient_id) | – | – | An ingredient of the version. | FR-13; BR-16 |
| state | enum(missing, not-restricted, number, text) | no | – | – | – | What the effective limit was at approval: missing, not restricted, a number or only text conditions. | FR-13; FR-28; BR-05; BR-16 |
| value | decimal(6,3) | yes | – | > 0, <= 100, rule: present exactly when the state is number | – | The effective numeric limit applied, in % w/w. | FR-13; BR-05; BR-16 |
| value_kind | enum(legal, internal) | yes | – | rule: present exactly when the state is number | – | Whether the numeric limit applied was the legal or the internal one. | FR-10; BR-05 |
| legal_condition | text | yes | – | length 1..200 | – | The legal text condition the approver acknowledged, if any. | FR-29; BR-08 |
| internal_condition | text | yes | – | length 1..200 | – | The internal text condition the approver acknowledged, if any. | FR-29; BR-08 |

## deviation
**Deviation** – Written consent of the head of R&D for one formula version to exceed an internal limit of one ingredient; never possible for a legal limit.
Concept: deviation · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the deviation request. | – |
| formula_version_id | uuid | no | FK → formula_version.id | rule: deleted with the composition when its variant is discarded (BR-26) | – | The version the deviation is requested for. | FR-15; BR-07 |
| ingredient_id | uuid | no | FK → ingredient.id | rule: one request waiting per version and ingredient; only over an internal limit, never a legal one (BR-06, BR-07) | – | The ingredient over its internal limit. | FR-15; BR-06; BR-07 |
| status | enum(requested, accepted, rejected, lapsed, expired) | no | – | rule: lapses when the ingredient total rises above ingredient_total (BR-07); expires when its variant is not selected (BR-25) | – | Stage of the deviation in its lifecycle. | FR-15; BR-07; BR-25; domain-model deviation lifecycle |
| ingredient_total | decimal(6,3) | no | – | >= 0 | confidential | The ingredient total of the version when requested, then when accepted, in % w/w. | FR-15; BR-07; GLOSSARY ingredient total |
| justification | text | no | – | length 1..500 | – | Why the author asks for the deviation. | FR-15; `web/src/domain/approval.ts` |
| requested_by_user_account_id | uuid | no | FK → user_account.id | – | – | The author who requested the deviation. | FR-15 |
| requested_at | timestamp | no | – | – | – | When the deviation was requested. | – |
| decided_by_user_account_id | uuid | yes | FK → user_account.id | rule: a head of R&D who never edited the version (BR-09) | – | The head of R&D who accepted or rejected it; empty until decided. | FR-15; BR-09 |
| decided_at | timestamp | yes | – | check: decided_at >= requested_at | – | When it was accepted or rejected; empty until then. | – |
| decision_comment | text | yes | – | length 1..500, rule: required for a rejection | – | The head of R&D's comment on the decision. | FR-15; `web/src/domain/approval.ts` |

## warning_acknowledgement
**Warning Acknowledgement** – The approver's record of having checked an ingredient that has a missing limit or a text condition for the product type.
Concept: warning acknowledgement · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the acknowledgement. | – |
| formula_version_id | uuid | no | FK → formula_version.id, UK(formula_version_id, ingredient_id) | – | – | The version being approved. | FR-29; BR-08 |
| ingredient_id | uuid | no | FK → ingredient.id, UK(formula_version_id, ingredient_id) | rule: an ingredient with a missing limit or a text condition for the version's product type (BR-08) | – | The ingredient the approver checked. | FR-29; BR-08 |
| given_by_user_account_id | uuid | no | FK → user_account.id | – | – | The approver who acknowledged the warning. | FR-29 |
| given_at | timestamp | no | – | – | – | When the warning was acknowledged. | – |

## version_event
**Version Event** – One recorded step in the life of a formula version – its creation or copy, submission, withdrawal, return, a deviation request, decision or expiry, approval, being superseded, not being selected, a take-over or a discard – with who did it and when.
Concept: version event · System of record: formula-maker

| Column | Type | Null | Key | Constraint | Class | Meaning | Origin |
|---|---|---|---|---|---|---|---|
| id | uuid | no | PK | – | – | Identifier of the event. | – |
| formula_version_id | uuid | no | FK → formula_version.id | – | – | The version the event happened to. | NFR-02 |
| type | enum(created, copied, submitted, withdrawn, returned, deviation-requested, deviation-accepted, deviation-rejected, deviation-expired, approved, superseded, not-selected, taken-over, discarded) | no | – | – | – | What happened. | NFR-02; FR-12; FR-13; FR-15; FR-22; FR-23; FR-32; FR-35; `web/src/domain/approval.ts` (superseded: NFR-02, not in the prototype) |
| performed_by_user_account_id | uuid | no | FK → user_account.id | – | – | The user who did it; for superseded, not-selected and deviation-expired, the reviewer whose approval caused it. | NFR-02 |
| occurred_at | timestamp | no | – | – | – | When it happened. | – |
| comment | text | yes | – | length 1..500 | – | The return comment, the rejection comment or the deviation's justification. | FR-13; FR-15; `web/src/domain/approval.ts` |
| ingredient_id | uuid | yes | FK → ingredient.id | – | – | The ingredient of a deviation event. | FR-15 |
| ingredient_total | decimal(6,3) | yes | – | >= 0 | confidential | The ingredient total a deviation was requested or accepted for, in % w/w. | FR-15; BR-07 |
| related_formula_version_id | uuid | yes | FK → formula_version.id | – | – | The version a variant was started or copied from (created, copied), the variant approved instead (not-selected) or the version that superseded it (superseded). | FR-22; FR-32; BR-25; BR-26 |
| previous_author_user_account_id | uuid | yes | FK → user_account.id | – | – | The author before a take-over, who stays among the editors. | FR-23; BR-26 |

## Computed values

### compliance_flag
The mark on an approved formula version that exceeds a limit changed after its approval.

Computed from: the version in force (`formula_version`, status approved), its applied limits
(`applied_limit`), the current limits (`ingredient_limit`) and the ingredient totals of its lines
(`formula_line`, `composition`); BR-16.

| Field | Type | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_id | uuid | no | a version in force | FR-37; BR-16 |
| not_compliant | boolean | no | – | FR-05; FR-37; BR-16 |

### limit_check
The check of each ingredient total of a formula version against its effective limit for the version's product type.

Computed from: the version's lines (`formula_line`, `composition`), its product type and the
current limits (`ingredient_limit`); BR-04, BR-05, BR-08.

| Field | Type | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_id | uuid | no | an existing version | FR-10 |
| ingredient_id | uuid | no | an ingredient of the version's lines | FR-10; BR-04 |
| ingredient_total | decimal(6,3) | no | >= 0 | FR-10; BR-04; GLOSSARY ingredient total |
| exceeded_kind | enum(legal, internal) | yes | – | FR-10; FR-14; BR-06; BR-07 |
| warning | enum(missing, text) | yes | – | FR-29; BR-08 |

### batch
The masses of a formula version's lines scaled to a batch size, not saved.

Computed from: the version's lines and shares (`formula_line`; a q.s. line with its computed
share) and the batch size the user enters; BR-17.

| Field | Type | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_id | uuid | no | an existing version | FR-17 |
| batch_size | decimal(8,1) | no | range 1..1000000 | FR-17; BR-17; `web/src/domain/batch.ts` |
| line_masses | json | no | one mass in g per line, rounded to 0.1 g up to 10 kg and to 1 g above | FR-17; BR-17 |
| total_mass | decimal(9,1) | no | >= 0 | FR-17 |

### formula_sheet
The data of the printable card of an approved formula version for a batch size, which report-service produces.

Computed from: the formula and the approved or superseded version (`formula`,
`formula_version`), its phases and lines with their raw materials and ingredients, the batch
masses (`batch`), its accepted deviations (`deviation`), its approver (`user_account`) and the
version that superseded it; BR-17, BR-20.

| Field | Type | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_id | uuid | no | an approved or superseded version (BR-20) | FR-38; BR-20 |
| batch_size | decimal(8,1) | no | range 1..1000000 | FR-38; BR-17 |
| sheet | json | no | header, phases with lines (raw material code and trade name, the INCI names of its composition, % w/w, mass), totals, accepted deviations, approver and approval date, superseding version | FR-38; SRC-02@v1 §8.1; CR-007 |

### inci_list
The INCI names of an approved formula version for marketing, in descending order of ingredient total.

Computed from: the version's lines (`formula_line`, `composition`, `ingredient`; a q.s. line with
its computed share); BR-19.

| Field | Type | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_id | uuid | no | an approved or superseded version (BR-19) | FR-31; BR-19 |
| inci_names | json | no | the INCI names, each once, by ingredient total descending, equal totals alphabetically | FR-31; BR-19 |
