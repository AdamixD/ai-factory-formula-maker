# Data model – formula-maker

The logical relational model of what formula-maker stores, in core's data model convention.
Derived from `docs/domain-model.md`, prototype v1 (`docs/ux/acceptance/prototype-v1.md`, tag
`prototype-v1`; the schemas in `web/src/domain/`), the register and the grilling of T-06
(`specs/050-data-model-contract/spec.md`) and T-07 (`specs/060-data-model-convention/spec.md`).
Terms: `docs/GLOSSARY.md`. Shares, totals and limits are % w/w with three decimals (BR-03, domain
Share Percent); batch sizes and masses are grams with one decimal (BR-17, domain Gram Quantity),
in the product's domains `docs/data-model-domains.csv`. People and their roles come from the
company user directory; the product keeps the name of everyone who acted.

![Logical ER diagram](generated/data-model/Formula%20Maker_logical.svg)
![Physical ER diagram](generated/data-model/Formula%20Maker_physical.svg)

## Relationships

| Parent | Child | Foreign key | Type | Phrase (parent → child) | Phrase (child → parent) | Cardinality (parents per child : children per parent) | On delete |
|---|---|---|---|---|---|---|---|
| formula | formula_version | formula_key | non-identifying | has | belongs to | 1 : 1..n | restrict |
| formula | reserved_formula_num | formula_key | non-identifying | is kept by (once discarded) | keeps the record of | 1 : 0..1 | restrict |
| formula_version | formula | source_formula_version_key | non-identifying | is the source of | is copied from | 0..1 : 0..n | restrict |
| formula_version | formula_version | source_formula_version_key | non-identifying | is the source of | is started from (a variant) | 0..1 : 0..n | restrict |
| formula_version | phase | formula_version_key | non-identifying | is divided into | belongs to | 1 : 0..n | cascade |
| phase | formula_line | phase_key | non-identifying | contains | belongs to | 1 : 0..n | cascade |
| raw_material | formula_line | raw_material_key | non-identifying | is used in | uses | 1 : 0..n | restrict |
| raw_material | composition | raw_material_key | identifying | consists of | is part of | 1 : 1..n | cascade |
| ingredient | composition | ingredient_key | identifying | is part of | consists of | 1 : 0..n | restrict |
| ingredient | ingredient_limit | ingredient_key | non-identifying | has | applies to | 1 : 0..n | cascade |
| ingredient | limit_change | ingredient_key | non-identifying | has the history of | is a change of a limit of | 1 : 0..n | cascade |
| formula_version | applied_limit | formula_version_key | non-identifying | records | is recorded with | 1 : 0..n | restrict |
| ingredient | applied_limit | ingredient_key | non-identifying | is subject of | concerns | 1 : 0..n | restrict |
| formula_version | deviation | formula_version_key | non-identifying | has | is granted for | 1 : 0..n | restrict |
| ingredient | deviation | ingredient_key | non-identifying | is subject of | concerns | 1 : 0..n | restrict |
| formula_version | warning_acknowledgement | formula_version_key | non-identifying | has | is given for | 1 : 0..n | restrict |
| ingredient | warning_acknowledgement | ingredient_key | non-identifying | is subject of | concerns | 1 : 0..n | restrict |
| formula_version | formula_version_editor | formula_version_key | identifying | is edited by | edits | 1 : 1..n | restrict |
| formula_version | version_event | formula_version_key | non-identifying | records | is recorded with | 1 : 0..n | restrict |
| ingredient | version_event | ingredient_key | non-identifying | is subject of | concerns | 0..1 : 0..n | restrict |
| formula_version | version_event | related_formula_version_key | non-identifying | is referred to by | refers to | 0..1 : 0..n | restrict |
| user_account | formula_version | author_user_account_key | non-identifying | authors | is authored by | 1 : 0..n | restrict |
| user_account | formula_version | approved_by_user_account_key | non-identifying | approves | is approved by | 0..1 : 0..n | restrict |
| user_account | formula_version | discarded_by_user_account_key | non-identifying | discards | is discarded by | 0..1 : 0..n | restrict |
| user_account | formula_version_editor | user_account_key | identifying | edits | is made by | 1 : 0..n | restrict |
| user_account | reserved_formula_num | reserved_by_user_account_key | non-identifying | reserves (by discarding the formula) | is reserved by | 1 : 0..n | restrict |
| user_account | deviation | requested_by_user_account_key | non-identifying | requests | is requested by | 1 : 0..n | restrict |
| user_account | deviation | decided_by_user_account_key | non-identifying | decides | is decided by | 0..1 : 0..n | restrict |
| user_account | warning_acknowledgement | given_by_user_account_key | non-identifying | gives | is given by | 1 : 0..n | restrict |
| user_account | version_event | performed_by_user_account_key | non-identifying | performs | is performed by | 1 : 0..n | restrict |
| user_account | version_event | previous_author_user_account_key | non-identifying | is replaced as author in | replaces the author | 0..1 : 0..n | restrict |
| user_account | raw_material | changed_by_user_account_key | non-identifying | last changed | was last changed by | 0..1 : 0..n | restrict |
| user_account | ingredient | changed_by_user_account_key | non-identifying | last changed | was last changed by | 0..1 : 0..n | restrict |
| user_account | ingredient_limit | changed_by_user_account_key | non-identifying | last changed | was last changed by | 0..1 : 0..n | restrict |
| user_account | limit_change | changed_by_user_account_key | non-identifying | makes | is made by | 0..1 : 0..n | restrict |

A formula version that is not discarded has 1..n phases (FR-06, FR-07; the prototype's
composition has at least one); a discarded variant has none (BR-26), so `formula_version → phase`
is `1 : 0..n`. A formula has 1..n versions, a raw material 1..n composition rows and a version 1..n
editors: the application creates them together (FR-06, FR-30, BR-09). The generator adds the audit
relationships from `user_account` to every table.

## user_account
**User Account** – The record formula-maker keeps of a user of the company user directory: the directory's identifier (the subject of their sign-in) and the latest name, so that records name who acted after the person leaves; the roles stay in the directory. The System user is the account that signs the changes no person makes, such as the initial load of the catalogue and limits.
Concept: user · System of record: company user directory (ADR-0002; formula-maker keeps the user's account, GLOSSARY user account, with the name)
Kind: master · Subject areas: Users · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| user_account_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the user account. | – |
| user_account_uid | Public Identifier | no | AK2 | – | – | – | Identifier of the user account in the API. | – |
| subject_id | Identifier | no | AK1 | – | – | personal | Identifier of the user in the company user directory, the subject of their sign-in token; `system` for the System user. | GLOSSARY user account; ADR-0002; feature grilling T-11 2026-12-09 |
| user_name | Name | yes | – | – | length 1..200 | personal | The user's first and last name as the directory gave it at the latest sign-in, shown in records and on formula sheets. Empty only within the request that creates the account (the stack's audit trail creates it from the subject alone), which fills it from the sign-in, so every account the API shows has a name; `System` for the System user (both from US-10). | FR-38; NFR-02; ADR-0002; `web/src/domain/user.ts`; feature grilling T-11 2026-12-09 |
| last_sign_in_ts | Timestamp | yes | – | – | check: last_sign_in_ts >= audit_create_ts | – | When the user last signed in and the name was refreshed; empty for the System user, which never signs in, and only within the request that creates a user's account. | ADR-0002; feature grilling T-11 2026-12-09 |

## formula
**Formula** – A product's quantitative composition in % w/w, identified by its number and name, with its versions.
Concept: formula · System of record: formula-maker
Kind: master · Subject areas: Formulas · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| formula_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the formula. | – |
| formula_uid | Public Identifier | no | AK2 | – | – | – | Identifier of the formula in the API. | – |
| formula_num | Entity Number | no | AK1 | – | pattern ^[A-ZĄĆĘŁŃÓŚŹŻ]{1,4}-[0-9]{1,4}$, rule: never changes and never reused (BR-12) | – | The formula number a technologist gives, such as KN-07. | FR-06; BR-12; GLOSSARY formula number; `web/src/domain/formula.ts` |
| formula_name | Name | no | – | – | length 1..120 | – | Name of the formula, such as Krem nawilżający 50 ml. | FR-06; `web/src/domain/formula.ts` |
| formula_status_code | Code | no | – | Formula Status | rule: discarded when its only versions were discarded and none was approved (BR-26) | – | Stage of the formula in its lifecycle. | FR-35; BR-26; domain-model formula lifecycle |
| source_formula_version_key | Surrogate Key | yes | FK | – | – | – | The version this formula was copied from; null for a formula created new. | FR-22; BR-26 |

## reserved_formula_num
**Reserved Formula Number** – The number of a discarded formula, kept with who discarded it and when and with the formula's record (its versions and their history); no new formula or copy may take it.
Concept: reserved formula number · System of record: formula-maker
Kind: event · Subject areas: Formulas

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| reserved_formula_num_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the reservation. | – |
| formula_key | Surrogate Key | no | FK, AK1 | – | rule: a formula with status discarded (BR-26) | – | The discarded formula whose number stays reserved; one reservation per formula. | FR-35; BR-12; BR-26 |
| reserved_by_user_account_key | Surrogate Key | no | FK | – | – | – | The user who discarded the formula's only version. | FR-35; BR-26 |
| reservation_ts | Timestamp | no | – | – | – | – | When the formula was discarded and its number reserved. | FR-35 |

## formula_version
**Formula Version** – One numbered state of a formula (v1, v2, ...) that goes through draft, submission and approval; until one is approved, the next version may exist as several variants, each a formula version of its own.
Concept: formula version · System of record: formula-maker
Kind: transaction · Subject areas: Formulas · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| formula_version_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the formula version. | – |
| formula_version_uid | Public Identifier | no | AK2 | – | – | – | Identifier of the formula version in the API. | – |
| formula_key | Surrogate Key | no | FK, AK1 | – | – | – | The formula the version belongs to. | FR-06; FR-32 |
| version_seq_num | Sequence Number | no | AK1 | – | >= 1, rule: open variants of one number at a time, the number after the latest approved version (BR-10) | – | The version number, 1 for the first version. | FR-32; BR-10; `web/src/domain/formula.ts` |
| variant_letter_code | Code | no | AK1 | – | pattern ^[A-Z]$, rule: never reused within a version number (BR-10) | – | The variant letter, A for the first variant of a number; shown only while the variant is not approved. | FR-32; BR-10; GLOSSARY variant |
| version_status_code | Code | no | – | Version Status | rule: submitted only with a total of 100.00 % +/-0.01 % (BR-01), at most one approved version per formula (GLOSSARY version in force; BR-11, BR-25, BR-26) | – | Stage of the version in its lifecycle. | FR-12; FR-13; FR-32; FR-35; domain-model formula version lifecycle |
| product_type_code | Code | no | – | Product Type | rule: changed only on a draft (FR-27, BR-11) | – | Whether the product is leave-on or rinse-off; it selects the limits. | FR-06; FR-27; GLOSSARY product type |
| author_user_account_key | Surrogate Key | no | FK | – | – | – | The technologist responsible for the version; changes when another technologist takes the draft over. | FR-06; FR-23; GLOSSARY author |
| approved_by_user_account_key | Surrogate Key | yes | FK | – | rule: a reviewer who never edited the version (BR-09) | – | The reviewer who approved the version; null until it is approved. | FR-13; BR-09 |
| approval_ts | Timestamp | yes | – | – | check: approval_ts >= audit_create_ts | – | When the version was approved; null until then. | FR-13 |
| discarded_by_user_account_key | Surrogate Key | yes | FK | – | rule: only the author discards, only a draft (BR-26) | – | The author who discarded the variant; null unless it is discarded. | FR-35; BR-26 |
| discard_ts | Timestamp | yes | – | – | check: discard_ts >= audit_create_ts | – | When the variant was discarded; null unless it is. | FR-35 |
| source_formula_version_key | Surrogate Key | yes | FK | – | rule: a version of the same formula (FR-32) | – | The version the variant was started from; null for the first version of a new or copied formula. | FR-32; BR-10 |
| last_change_ts | Timestamp | no | – | – | check: last_change_ts >= audit_create_ts | – | When the composition, the product type or the state last changed. | FR-05; NFR-02 |

## formula_version_editor
**Formula Version Editor** – A user who edited a formula version: its author, every author before a take-over and everyone who changed its composition or product type.
Concept: relationship user edits formula version · System of record: formula-maker
Kind: association · Subject areas: Formulas

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| formula_version_key | Surrogate Key | no | PK, FK | – | – | – | The version that was edited. | FR-13; BR-09 |
| user_account_key | Surrogate Key | no | PK, FK | – | – | – | The user who edited it; never its approver (BR-09). | FR-13; FR-15; BR-09 |
| first_edit_ts | Timestamp | no | – | – | – | – | When the user first edited the version. | NFR-02; BR-09 |

## phase
**Phase** – A group of raw materials prepared together, labelled A-E in order, with a description such as aqueous, oil or cool-down.
Concept: phase · System of record: formula-maker
Kind: transaction · Subject areas: Formulas · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| phase_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the phase. | – |
| phase_uid | Public Identifier | no | AK2 | – | – | – | Identifier of the phase in the API. | – |
| formula_version_key | Surrogate Key | no | FK, AK1 | – | – | – | The version the phase belongs to. | FR-07 |
| phase_letter_code | Code | no | AK1 | Phase Letter | rule: ordered by letter (BR-13) | – | The phase's letter, which also gives its order. | FR-07; BR-13; SRC-02@v1 §3.1 |
| phase_desc | Description | no | – | – | length 0..60 | – | What the phase is, such as wodna, olejowa or chłodzenia (cool-down). | FR-06; FR-07; `web/src/domain/composition.ts` |

## formula_line
**Formula Line** – One raw material in one phase of a formula version, with its share.
Concept: formula line · System of record: formula-maker
Kind: transaction · Subject areas: Formulas · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| formula_line_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the formula line. | – |
| formula_line_uid | Public Identifier | no | AK2 | – | – | – | Identifier of the formula line in the API. | – |
| phase_key | Surrogate Key | no | FK, AK1 | – | – | – | The phase the line belongs to. | FR-08 |
| raw_material_key | Surrogate Key | no | FK, AK1 | – | rule: an active raw material when the line is added (FR-04, BR-14), at most once per phase (BR-24) | – | The raw material of the line. | FR-08; BR-24 |
| line_share_pct | Share Percent | yes | – | – | > 0, <= 100, rule: null exactly when the line is q.s. (BR-02) | confidential | The line's share of the product, in % w/w with three decimals; null for the q.s. line, whose share is computed. | FR-08; FR-09; BR-02; BR-03; GLOSSARY share |
| qs_flag | Flag | no | – | – | rule: at most one q.s. line per version, only for water (Aqua) (BR-02) | – | Whether the line is the water line whose share makes the total 100 %. | FR-09; BR-02; GLOSSARY q.s. |
| position_seq_num | Sequence Number | no | – | – | >= 1 | – | The place of the line in its phase, in the order its author gives (BR-24). | FR-08; BR-24 |

## raw_material
**Raw Material** – A trade product from a supplier, identified by its code (such as S-002), with its composition of ingredients.
Concept: raw material · System of record: formula-maker (initial load from SRC-03@v1)
Kind: master · Subject areas: Catalogue · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| raw_material_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the raw material. | – |
| raw_material_uid | Public Identifier | no | AK2 | – | – | – | Identifier of the raw material in the API. | – |
| raw_material_code | Code | no | AK1 | – | pattern ^S-[0-9]{3,}$, rule: assigned by the product and never given again | – | The raw material's code, such as S-002. | FR-30; SRC-03@v1 §Surowce; `web/src/domain/raw-material.ts` |
| trade_name | Name | no | – | – | length 1..120 | – | The supplier's trade name, such as Gliceryna 99,5%. | FR-30; SRC-03@v1 §Surowce |
| function_desc | Description | no | – | – | length 1..80 | – | What the raw material does in a formula, such as humektant. | FR-30; SRC-03@v1 §Surowce |
| supplier_name | Name | no | – | – | length 1..120 | confidential | The company that supplies the raw material. | FR-30; SRC-03@v1 §Surowce |
| raw_material_status_code | Code | no | – | Raw Material Status | rule: deleted only when used in no formula line (BR-14) | – | Whether the raw material can be chosen for new formula lines. | FR-04; BR-14; domain-model raw material lifecycle |
| changed_by_user_account_key | Surrogate Key | yes | FK | – | – | – | The senior technologist who last changed the raw material; the System user for the initial load. | NFR-02; FR-03 |
| last_change_ts | Timestamp | no | – | – | – | – | When the raw material was last changed or loaded. | NFR-02; FR-03 |

## composition
**Composition** – The ingredients a raw material consists of, each with its composition share.
Concept: relationship raw material consists of ingredient · System of record: formula-maker (initial load from SRC-03@v1)
Kind: association · Subject areas: Catalogue

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| raw_material_key | Surrogate Key | no | PK, FK | – | rule: never changes once the raw material is used in a formula line (BR-22) | – | The raw material whose composition this row records, together with one of its ingredients. | FR-30; BR-22 |
| ingredient_key | Surrogate Key | no | PK, FK | – | – | – | An ingredient the raw material consists of. | FR-30 |
| composition_share_pct | Share Percent | no | – | – | > 0, <= 100, rule: one ingredient at 100 in the first release (BR-15) | – | The mass fraction of the ingredient in the raw material, in % w/w. | FR-30; BR-15; GLOSSARY composition share |

## ingredient
**Ingredient** – A substance identified by its INCI name (International Nomenclature of Cosmetic Ingredients); limits belong to it.
Concept: ingredient · System of record: formula-maker (initial load from SRC-03@v1)
Kind: master · Subject areas: Catalogue · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| ingredient_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the ingredient. | – |
| ingredient_uid | Public Identifier | no | AK2 | – | – | – | Identifier of the ingredient in the API. | – |
| inci_name | Name | no | AK1 | – | length 1..120, rule: unique ignoring case and surrounding spaces; renamed only while no raw material consists of it (BR-23) | – | The INCI name, such as Glycerin. | FR-28; BR-23; GLOSSARY ingredient; `web/src/domain/ingredient.ts` |
| changed_by_user_account_key | Surrogate Key | yes | FK | – | – | – | The regulatory user who last changed the ingredient or its limits; the System user for the initial load. | NFR-02; FR-03; BR-18 |
| last_change_ts | Timestamp | no | – | – | – | – | When the ingredient or its limits last changed or were loaded. | NFR-02; FR-03 |

## ingredient_limit
**Ingredient Limit** – The maximum concentration of an ingredient in % w/w for a product type: a number, a text condition or not restricted, with its source and the date regulatory verified it (empty until then).
Concept: limit · System of record: formula-maker (kept by regulatory; initial load from SRC-02@v1 §5.1 and SRC-03@v1)
Kind: master · Subject areas: Catalogue

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| ingredient_limit_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the limit. | – |
| ingredient_key | Surrogate Key | no | FK, AK1 | – | – | – | The ingredient the limit applies to. | FR-28; BR-21 |
| limit_kind_code | Code | no | AK1 | Limit Kind | – | – | Whether the limit is legal (no deviation possible) or internal. | FR-28; BR-05; BR-21; GLOSSARY legal limit, internal limit |
| product_type_code | Code | no | AK1 | Product Type | – | – | The product type the limit applies to. | FR-28; BR-21 |
| limit_form_code | Code | no | – | Limit Form | – | – | Whether the limit is a number, a text condition or not restricted. | FR-28; GLOSSARY limit, not restricted |
| max_share_pct | Share Percent | yes | – | – | > 0, <= 100, rule: present exactly when the form is number | – | The maximum concentration in % w/w with three decimals. | FR-28; BR-03; SRC-03@v1 §Limity |
| condition_desc | Description | yes | – | – | length 1..200, rule: present exactly when the form is text | – | The text condition, such as wg IFRA. | FR-28; SRC-03@v1 §Limity; `web/src/domain/ingredient.ts` |
| source_desc | Description | no | – | – | length 1..200 | – | Where the limit comes from, such as CosIng - zał. V. | FR-28; `web/src/domain/ingredient.ts` |
| verification_date | Date | yes | – | – | rule: never in the future | – | The day regulatory last verified the limit; null until then. | FR-28; GLOSSARY limit, to verify |
| changed_by_user_account_key | Surrogate Key | yes | FK | – | – | – | The regulatory user who last changed or verified the limit; the System user for the initial load. | NFR-02; FR-03; BR-18 |
| last_change_ts | Timestamp | no | – | – | – | – | When the limit was last changed, verified or loaded. | NFR-02; FR-03 |

## limit_change
**Limit Change** – One recorded save, verification or removal of a limit, with the limit before and after, its source and verification date, who made it and when; the limit after it applies from that moment until the next change.
Concept: limit change · System of record: formula-maker
Kind: event · Subject areas: Catalogue · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| limit_change_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the limit change. | – |
| limit_change_uid | Public Identifier | no | AK1 | – | – | – | Identifier of the limit change in the API. | – |
| ingredient_key | Surrogate Key | no | FK | – | rule: written with every save, verification or removal of a limit and never changed (BR-27) | – | The ingredient whose limit changed. | FR-39; BR-27 |
| limit_kind_code | Code | no | – | Limit Kind | – | – | Whether the changed limit is the legal or the internal one. | FR-39; FR-28 |
| product_type_code | Code | no | – | Product Type | – | – | The product type of the changed limit. | FR-39; FR-28 |
| change_type_code | Code | no | – | Limit Change Type | – | – | What regulatory did: saved a new or changed limit, verified it, or removed it. | FR-39 |
| previous_limit_form_code | Code | yes | – | Limit Form | rule: null when there was no limit before | – | The form of the limit before the change. | FR-39 |
| previous_max_share_pct | Share Percent | yes | – | – | > 0, <= 100, rule: present exactly when previous_limit_form_code is number | – | The numeric limit before the change, in % w/w. | FR-39; BR-03 |
| previous_condition_desc | Description | yes | – | – | length 1..200, rule: present exactly when previous_limit_form_code is text | – | The text condition before the change. | FR-39 |
| new_limit_form_code | Code | yes | – | Limit Form | rule: null exactly when the limit was removed | – | The form of the limit after the change. | FR-39 |
| new_max_share_pct | Share Percent | yes | – | – | > 0, <= 100, rule: present exactly when new_limit_form_code is number | – | The numeric limit after the change, in % w/w. | FR-39; BR-03 |
| new_condition_desc | Description | yes | – | – | length 1..200, rule: present exactly when new_limit_form_code is text | – | The text condition after the change. | FR-39 |
| source_desc | Description | no | – | – | length 1..200 | – | The source of the limit after the change, or of the limit removed. | FR-39; FR-28 |
| verification_date | Date | yes | – | – | – | – | The verification day of the limit after the change; null when nobody has verified it. | FR-39; FR-28 |
| changed_by_user_account_key | Surrogate Key | yes | FK | – | – | – | The regulatory user who made the change; the System user for the initial load. | FR-39; FR-03; BR-18 |
| change_ts | Timestamp | no | – | – | – | – | When the change was made; the limit after it applies from this moment. | FR-39; BR-27 |

## applied_limit
**Applied Limit** – The effective limit of an ingredient recorded with a formula version when it is approved.
Concept: applied limit · System of record: formula-maker
Kind: event · Subject areas: Approval

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| applied_limit_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the applied limit. | – |
| formula_version_key | Surrogate Key | no | FK, AK1 | – | rule: recorded at approval and never changed (BR-11, BR-16) | – | The approved version. | FR-13; BR-16 |
| ingredient_key | Surrogate Key | no | FK, AK1 | – | – | – | An ingredient of the version. | FR-13; BR-16 |
| applied_limit_state_code | Code | no | – | Applied Limit State | – | – | What the effective limit was at approval: missing, not restricted, a number or only text conditions. | FR-13; FR-28; BR-05; BR-16 |
| max_share_pct | Share Percent | yes | – | – | > 0, <= 100, rule: present exactly when the state is number | – | The effective numeric limit applied, in % w/w. | FR-13; BR-05; BR-16 |
| limit_kind_code | Code | yes | – | Limit Kind | rule: present exactly when the state is number | – | Whether the numeric limit applied was the legal or the internal one. | FR-10; BR-05 |
| legal_condition_desc | Description | yes | – | – | length 1..200 | – | The legal text condition the approver acknowledged, if any. | FR-29; BR-08 |
| internal_condition_desc | Description | yes | – | – | length 1..200 | – | The internal text condition the approver acknowledged, if any. | FR-29; BR-08 |

## deviation
**Deviation** – Written consent of the head of R&D for one formula version to exceed an internal limit of one ingredient; never possible for a legal limit.
Concept: deviation · System of record: formula-maker
Kind: transaction · Subject areas: Approval · Exposed: yes

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| deviation_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the deviation request. | – |
| deviation_uid | Public Identifier | no | AK1 | – | – | – | Identifier of the deviation request in the API. | – |
| formula_version_key | Surrogate Key | no | FK | – | rule: deleted with the composition when its variant is discarded (BR-26) | – | The version the deviation is requested for. | FR-15; BR-07 |
| ingredient_key | Surrogate Key | no | FK | – | rule: one request waiting per version and ingredient; only over an internal limit, never a legal one (BR-06, BR-07) | – | The ingredient over its internal limit. | FR-15; BR-06; BR-07 |
| deviation_status_code | Code | no | – | Deviation Status | rule: lapses for good when the ingredient total rises above ingredient_total_share_pct or the version's product type changes (BR-07); expires when its variant is not selected (BR-25) | – | Stage of the deviation in its lifecycle. | FR-15; BR-07; BR-25; domain-model deviation lifecycle |
| ingredient_total_share_pct | Share Percent | no | – | – | >= 0 | confidential | The ingredient total of the version when requested, then when accepted, in % w/w. | FR-15; BR-07; GLOSSARY ingredient total |
| justification_desc | Description | no | – | – | length 1..500 | – | Why the author asks for the deviation. | FR-15; `web/src/domain/approval.ts` |
| requested_by_user_account_key | Surrogate Key | no | FK | – | – | – | The author who requested the deviation. | FR-15 |
| request_ts | Timestamp | no | – | – | – | – | When the deviation was requested. | FR-15 |
| decided_by_user_account_key | Surrogate Key | yes | FK | – | rule: a head of R&D who never edited the version (BR-09) | – | The head of R&D who accepted or rejected it; null until decided. | FR-15; BR-09 |
| decision_ts | Timestamp | yes | – | – | check: decision_ts >= request_ts | – | When it was accepted or rejected; null until then. | FR-15 |
| decision_comment_desc | Description | yes | – | – | length 1..500, rule: required for a rejection | – | The head of R&D's comment on the decision. | FR-15; `web/src/domain/approval.ts` |

## warning_acknowledgement
**Warning Acknowledgement** – The approver's record of having checked an ingredient that has a missing limit or a text condition for the product type.
Concept: warning acknowledgement · System of record: formula-maker
Kind: event · Subject areas: Approval

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| warning_acknowledgement_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the acknowledgement. | – |
| formula_version_key | Surrogate Key | no | FK, AK1 | – | – | – | The version being approved. | FR-29; BR-08 |
| ingredient_key | Surrogate Key | no | FK, AK1 | – | rule: an ingredient with a missing limit or a text condition for the version's product type (BR-08) | – | The ingredient the approver checked. | FR-29; BR-08 |
| given_by_user_account_key | Surrogate Key | no | FK | – | – | – | The approver who acknowledged the warning. | FR-29 |
| acknowledgement_ts | Timestamp | no | – | – | – | – | When the warning was acknowledged. | FR-29 |

## version_event
**Version Event** – One recorded step in the life of a formula version - its creation or copy, submission, withdrawal, return, a deviation request, decision or expiry, approval, being superseded, not being selected, a take-over or a discard - with who did it and when.
Concept: version event · System of record: formula-maker
Kind: event · Subject areas: Approval

| Column | Domain | Null | Key | Validation rule | Constraint | Class | Definition | Origin |
|---|---|---|---|---|---|---|---|---|
| version_event_key | Surrogate Key | no | PK | – | – | – | Surrogate key of the event. | – |
| formula_version_key | Surrogate Key | no | FK | – | – | – | The version the event happened to. | NFR-02 |
| version_event_type_code | Code | no | – | Version Event Type | – | – | What happened to the version in this step. | NFR-02; FR-12; FR-13; FR-15; FR-22; FR-23; FR-32; FR-35; `web/src/domain/approval.ts` (superseded: NFR-02, not in the prototype) |
| performed_by_user_account_key | Surrogate Key | no | FK | – | – | – | The user who did it; for superseded, not_selected and deviation_expired, the reviewer whose approval caused it. | NFR-02 |
| event_ts | Timestamp | no | – | – | – | – | The moment the step took effect; it orders the version's history. | NFR-02 |
| comment_desc | Description | yes | – | – | length 1..500 | – | The return comment, the rejection comment or the deviation's justification. | FR-13; FR-15; `web/src/domain/approval.ts` |
| ingredient_key | Surrogate Key | yes | FK | – | – | – | The ingredient of a deviation event. | FR-15 |
| ingredient_total_share_pct | Share Percent | yes | – | – | >= 0 | confidential | The ingredient total a deviation was requested or accepted for, in % w/w. | FR-15; BR-07 |
| related_formula_version_key | Surrogate Key | yes | FK | – | – | – | The version a variant was started or copied from (created, copied), the variant approved instead (not_selected) or the version that superseded it (superseded). | FR-22; FR-32; BR-25; BR-26 |
| previous_author_user_account_key | Surrogate Key | yes | FK | – | – | – | The author before a take-over, who stays among the editors. | FR-23; BR-26 |

## Validation rules

### Formula Status
List – Stage of a formula in its lifecycle (domain-model formula lifecycle, BR-26).

| Value | Display name |
|---|---|
| in_use | In use |
| discarded | Discarded |

### Version Status
List – Stage of a formula version in its lifecycle (domain-model formula version lifecycle).

| Value | Display name |
|---|---|
| draft | Draft |
| submitted | Submitted |
| approved | Approved |
| superseded | Superseded |
| not_selected | Not selected |
| discarded | Discarded |

### Product Type
List – Whether a product stays on the skin or is rinsed off; it selects the limits (GLOSSARY product type).

| Value | Display name |
|---|---|
| leave_on | Leave-on |
| rinse_off | Rinse-off |

### Limit Kind
List – Whether a limit is legal (no deviation possible) or internal (BR-05, BR-06).

| Value | Display name |
|---|---|
| legal | Legal |
| internal | Internal |

### Limit Form
List – Whether a limit is a number, a text condition or not restricted (GLOSSARY limit).

| Value | Display name |
|---|---|
| number | Number |
| text | Text condition |
| not_restricted | Not restricted |

### Limit Change Type
List – What regulatory did to a limit: saved it, verified it or removed it (FR-39).

| Value | Display name |
|---|---|
| saved | Saved |
| verified | Verified |
| removed | Removed |

### Applied Limit State
List – What the effective limit of an ingredient was when a version was approved (BR-16).

| Value | Display name |
|---|---|
| missing | Missing |
| not_restricted | Not restricted |
| number | Number |
| text | Text conditions only |

### Phase Letter
List – The letter of a phase, which also gives its order in a version (BR-13).

| Value | Display name |
|---|---|
| a | A |
| b | B |
| c | C |
| d | D |
| e | E |

### Raw Material Status
List – Whether a raw material can be chosen for new formula lines (BR-14).

| Value | Display name |
|---|---|
| active | Active |
| inactive | Inactive |

### Deviation Status
List – Stage of a deviation in its lifecycle (domain-model deviation lifecycle).

| Value | Display name |
|---|---|
| requested | Requested |
| accepted | Accepted |
| rejected | Rejected |
| lapsed | Lapsed |
| expired | Expired |

### Version Event Type
List – A step in the life of a formula version that the history records (NFR-02).

| Value | Display name |
|---|---|
| created | Created |
| copied | Copied |
| submitted | Submitted |
| withdrawn | Withdrawn |
| returned | Returned |
| deviation_requested | Deviation requested |
| deviation_accepted | Deviation accepted |
| deviation_rejected | Deviation rejected |
| deviation_expired | Deviation expired |
| approved | Approved |
| superseded | Superseded |
| not_selected | Not selected |
| taken_over | Taken over |
| discarded | Discarded |

## Computed values

### compliance_flag
The mark on an approved formula version that exceeds a limit changed after its approval.

Computed from: the version in force (`formula_version`, status approved), its applied limits (`applied_limit`), the current limits (`ingredient_limit`) and the ingredient totals of its lines (`formula_line`, `composition`); BR-16.

| Field | Domain | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_uid | Public Identifier | no | a version in force | FR-37; BR-16 |
| not_compliant_flag | Flag | no | – | FR-05; FR-37; BR-16 |

### limit_check
The check of each ingredient total of a formula version against its effective limit for the version's product type.

Computed from: the version's lines (`formula_line`, `composition`), its product type and the current limits (`ingredient_limit`); BR-04, BR-05, BR-08.

| Field | Domain | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_uid | Public Identifier | no | an existing version | FR-10 |
| ingredient_uid | Public Identifier | no | an ingredient of the version's lines | FR-10; BR-04 |
| ingredient_total_share_pct | Share Percent | no | >= 0 | FR-10; BR-04; GLOSSARY ingredient total |
| exceeded_limit_kind_code | Code | yes | a value of Limit Kind | FR-10; FR-14; BR-06; BR-07 |
| limit_warning_code | Code | yes | pattern ^(missing\|text)$: the limit is missing or only a text condition | FR-29; BR-08 |

### batch
The masses of a formula version's lines scaled to a batch size, not saved.

Computed from: the version's lines and shares (`formula_line`; a q.s. line with its computed share) and the batch size the user enters; BR-17.

| Field | Domain | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_uid | Public Identifier | no | an existing version | FR-17 |
| batch_size_gram_qty | Gram Quantity | no | range 1..1000000 | FR-17; BR-17; `web/src/domain/batch.ts` |
| line_mass_json | Structure | no | one mass in g per line, rounded to 0.1 g up to 10 kg and to 1 g above | FR-17; BR-17 |
| total_mass_gram_qty | Gram Quantity | no | >= 0 | FR-17; BR-17 |

### formula_sheet
The data of the printable card of an approved formula version for a batch size, which report-service produces.

Computed from: the formula and the approved or superseded version (`formula`, `formula_version`), its phases and lines with their raw materials and ingredients, the batch masses (`batch`), its accepted deviations (`deviation`), its approver (`user_account`) and the version that superseded it; BR-17, BR-20.

| Field | Domain | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_uid | Public Identifier | no | an approved or superseded version (BR-20) | FR-38; BR-20 |
| batch_size_gram_qty | Gram Quantity | no | range 1..1000000 | FR-38; BR-17 |
| sheet_json | Structure | no | header, phases with lines (raw material code and trade name, the INCI names of its composition, % w/w, mass), totals, accepted deviations, approver and approval date, superseding version | FR-38; SRC-02@v1 §8.1; CR-007 |

### inci_list
The INCI names of an approved formula version for marketing, in descending order of ingredient total.

Computed from: the version's lines (`formula_line`, `composition`, `ingredient`; a q.s. line with its computed share); BR-19.

| Field | Domain | Null | Constraint | Origin |
|---|---|---|---|---|
| formula_version_uid | Public Identifier | no | an approved or superseded version (BR-19) | FR-31; BR-19 |
| inci_name_json | Structure | no | the INCI names, each once, by ingredient total descending, equal totals alphabetically | FR-31; BR-19 |
