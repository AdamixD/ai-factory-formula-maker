# Data model mapping: T-06 format → core's data model convention (T-07)

Every T-06 table, column and relationship, and its place in the migrated model
(`docs/data-model.md`). "audit" means that a generated audit column replaces the column (research
R3). The API name is the column's camelCase name, `id` for the public identifier and `<parent>Id`
for a foreign key (contract rules). The mapping table of contract 0.2.0 is built from this list.

Domains: Surrogate Key (SK), Public Identifier (UID), Identifier, Entity Number, Code, Name,
Description, Flag, Sequence Number, Date, Timestamp, Structure; the product's Share Percent and Gram
Quantity (research R5).

## Tables

| T-06 table | Table | Kind · area · exposed |
|---|---|---|
| user_account | user_account | master · Users · yes |
| formula | formula | master · Formulas · yes |
| reserved_formula_number | reserved_formula_num | event · Formulas |
| formula_version | formula_version | transaction · Formulas · yes |
| formula_version_editor | formula_version_editor | association · Formulas |
| phase | phase | transaction · Formulas · yes |
| formula_line | formula_line | transaction · Formulas · yes |
| raw_material | raw_material | master · Catalogue · yes |
| composition | composition | association · Catalogue |
| ingredient | ingredient | master · Catalogue · yes |
| ingredient_limit | ingredient_limit | master · Catalogue |
| limit_change | limit_change | event · Catalogue · yes |
| applied_limit | applied_limit | event · Approval |
| deviation | deviation | transaction · Approval · yes |
| warning_acknowledgement | warning_acknowledgement | event · Approval |
| version_event | version_event | event · Approval |

## Columns

A key column `id` becomes `<table>_key` (SK, PK); an exposed table also gets `<table>_uid` (UID,
its own AK). A foreign key `<x>_id` to table `t` becomes `<x>_key` where `x` is `t`, or
`<role>_<t>_key`.

| Table | T-06 column | Column | Domain | Note |
|---|---|---|---|---|
| user_account | directory_id | directory_id | Identifier | AK1 |
| user_account | name | user_name | Name | |
| user_account | created_at | – | – | audit |
| user_account | signed_in_at | last_sign_in_ts | Timestamp | |
| formula | number | formula_num | Entity Number | AK1 |
| formula | name | formula_name | Name | |
| formula | status | formula_status_code | Code | rule Formula Status |
| formula | source_formula_version_id | source_formula_version_key | SK | FK |
| formula | created_at | – | – | audit |
| reserved_formula_num | formula_id | formula_key | SK | FK, AK1 |
| reserved_formula_num | reserved_by_user_account_id | reserved_by_user_account_key | SK | FK |
| reserved_formula_num | reserved_at | reservation_ts | Timestamp | |
| formula_version | formula_id | formula_key | SK | FK, AK1 |
| formula_version | version_number | version_seq_num | Sequence Number | AK1 |
| formula_version | letter | variant_letter_code | Code | AK1, pattern ^[A-Z]$ |
| formula_version | status | version_status_code | Code | rule Version Status |
| formula_version | product_type | product_type_code | Code | rule Product Type |
| formula_version | author_user_account_id | author_user_account_key | SK | FK |
| formula_version | approved_by_user_account_id | approved_by_user_account_key | SK | FK |
| formula_version | approved_at | approval_ts | Timestamp | |
| formula_version | discarded_by_user_account_id | discarded_by_user_account_key | SK | FK |
| formula_version | discarded_at | discard_ts | Timestamp | |
| formula_version | source_formula_version_id | source_formula_version_key | SK | FK |
| formula_version | created_at | – | – | audit |
| formula_version | changed_at | last_change_ts | Timestamp | |
| formula_version_editor | id | – | – | PK is the two foreign keys |
| formula_version_editor | formula_version_id | formula_version_key | SK | PK, FK |
| formula_version_editor | user_account_id | user_account_key | SK | PK, FK |
| formula_version_editor | added_at | first_edit_ts | Timestamp | |
| phase | formula_version_id | formula_version_key | SK | FK, AK1 |
| phase | letter | phase_letter_code | Code | AK1, rule Phase Letter |
| phase | description | phase_desc | Description | |
| formula_line | phase_id | phase_key | SK | FK, AK1 |
| formula_line | raw_material_id | raw_material_key | SK | FK, AK1 |
| formula_line | share | line_share_pct | Share Percent | |
| formula_line | qs | qs_flag | Flag | |
| formula_line | position | position_seq_num | Sequence Number | |
| raw_material | code | raw_material_code | Code | AK1 |
| raw_material | trade_name | trade_name | Name | |
| raw_material | function | function_desc | Description | |
| raw_material | supplier | supplier_name | Name | |
| raw_material | status | raw_material_status_code | Code | rule Raw Material Status |
| raw_material | changed_by_user_account_id | changed_by_user_account_key | SK | FK |
| raw_material | changed_at | last_change_ts | Timestamp | |
| composition | id | – | – | PK is the two foreign keys |
| composition | raw_material_id | raw_material_key | SK | PK, FK |
| composition | ingredient_id | ingredient_key | SK | PK, FK |
| composition | composition_share | composition_share_pct | Share Percent | |
| ingredient | inci | inci_name | Name | AK1 |
| ingredient | changed_by_user_account_id | changed_by_user_account_key | SK | FK |
| ingredient | changed_at | last_change_ts | Timestamp | |
| ingredient_limit | ingredient_id | ingredient_key | SK | FK, AK1 |
| ingredient_limit | kind | limit_kind_code | Code | AK1, rule Limit Kind |
| ingredient_limit | product_type | product_type_code | Code | AK1, rule Product Type |
| ingredient_limit | form | limit_form_code | Code | rule Limit Form |
| ingredient_limit | value | max_share_pct | Share Percent | |
| ingredient_limit | condition | condition_desc | Description | |
| ingredient_limit | source | source_desc | Description | |
| ingredient_limit | verified_on | verification_date | Date | |
| ingredient_limit | changed_by_user_account_id | changed_by_user_account_key | SK | FK |
| ingredient_limit | changed_at | last_change_ts | Timestamp | |
| limit_change | ingredient_id | ingredient_key | SK | FK |
| limit_change | kind | limit_kind_code | Code | rule Limit Kind |
| limit_change | product_type | product_type_code | Code | rule Product Type |
| limit_change | change_type | change_type_code | Code | rule Limit Change Type |
| limit_change | previous_form | previous_limit_form_code | Code | rule Limit Form |
| limit_change | previous_value | previous_max_share_pct | Share Percent | |
| limit_change | previous_condition | previous_condition_desc | Description | |
| limit_change | new_form | new_limit_form_code | Code | rule Limit Form |
| limit_change | new_value | new_max_share_pct | Share Percent | |
| limit_change | new_condition | new_condition_desc | Description | |
| limit_change | source | source_desc | Description | |
| limit_change | verified_on | verification_date | Date | |
| limit_change | changed_by_user_account_id | changed_by_user_account_key | SK | FK |
| limit_change | changed_at | change_ts | Timestamp | |
| applied_limit | formula_version_id | formula_version_key | SK | FK, AK1 |
| applied_limit | ingredient_id | ingredient_key | SK | FK, AK1 |
| applied_limit | state | applied_limit_state_code | Code | rule Applied Limit State |
| applied_limit | value | max_share_pct | Share Percent | |
| applied_limit | value_kind | limit_kind_code | Code | rule Limit Kind |
| applied_limit | legal_condition | legal_condition_desc | Description | |
| applied_limit | internal_condition | internal_condition_desc | Description | |
| deviation | formula_version_id | formula_version_key | SK | FK |
| deviation | ingredient_id | ingredient_key | SK | FK |
| deviation | status | deviation_status_code | Code | rule Deviation Status |
| deviation | ingredient_total | ingredient_total_share_pct | Share Percent | |
| deviation | justification | justification_desc | Description | |
| deviation | requested_by_user_account_id | requested_by_user_account_key | SK | FK |
| deviation | requested_at | request_ts | Timestamp | |
| deviation | decided_by_user_account_id | decided_by_user_account_key | SK | FK |
| deviation | decided_at | decision_ts | Timestamp | |
| deviation | decision_comment | decision_comment_desc | Description | |
| warning_acknowledgement | formula_version_id | formula_version_key | SK | FK, AK1 |
| warning_acknowledgement | ingredient_id | ingredient_key | SK | FK, AK1 |
| warning_acknowledgement | given_by_user_account_id | given_by_user_account_key | SK | FK |
| warning_acknowledgement | given_at | acknowledgement_ts | Timestamp | |
| version_event | formula_version_id | formula_version_key | SK | FK |
| version_event | type | version_event_type_code | Code | rule Version Event Type |
| version_event | performed_by_user_account_id | performed_by_user_account_key | SK | FK |
| version_event | occurred_at | event_ts | Timestamp | |
| version_event | comment | comment_desc | Description | |
| version_event | ingredient_id | ingredient_key | SK | FK |
| version_event | ingredient_total | ingredient_total_share_pct | Share Percent | |
| version_event | related_formula_version_id | related_formula_version_key | SK | FK |
| version_event | previous_author_user_account_id | previous_author_user_account_key | SK | FK |

## Computed values

| Value | T-06 field | Field | Domain |
|---|---|---|---|
| compliance_flag | formula_version_id | formula_version_uid | UID |
| compliance_flag | not_compliant | not_compliant_flag | Flag |
| limit_check | formula_version_id, ingredient_id | formula_version_uid, ingredient_uid | UID |
| limit_check | ingredient_total | ingredient_total_share_pct | Share Percent |
| limit_check | exceeded_kind | exceeded_limit_kind_code | Code (rule Limit Kind) |
| limit_check | warning | limit_warning_code | Code (pattern ^(missing\|text)$) |
| batch | formula_version_id | formula_version_uid | UID |
| batch | batch_size | batch_size_gram_qty | Gram Quantity |
| batch | line_masses | line_mass_json | Structure |
| batch | total_mass | total_mass_gram_qty | Gram Quantity (was (9,1)) |
| formula_sheet | formula_version_id | formula_version_uid | UID |
| formula_sheet | batch_size | batch_size_gram_qty | Gram Quantity |
| formula_sheet | sheet | sheet_json | Structure |
| inci_list | formula_version_id | formula_version_uid | UID |
| inci_list | inci_names | inci_name_json | Structure |

## Relationships

Every T-06 relationship stays, with the same parent, child, phrases, cardinality and on-delete, except:
`formula → reserved_formula_num` is `1 : 0..1` (it was `1 : 0..n` in the table, against the T-06 prose and
the unique key on the formula), and the phrase child → parent of `user_account → formula_version_editor` is
"is made by" (was "is the edit of"). The T-06 checks against `created_at` compare with the generated
`audit_create_ts`.
Its foreign key takes the column's new name. The two association relationships become
identifying. The generated audit relationships (user_account → every table, "creates" and "last
updates") are added by the generator.
