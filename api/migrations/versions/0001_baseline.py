"""Baseline: docs/generated/schema.sql as of this migration (frozen copy, ADR-0039).

Revision ID: 0001
Revises:
"""

from collections.abc import Sequence

from alembic import op

revision: str = "0001"
down_revision: str | None = None
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

SCHEMA = """\
-- Generated from docs/data-model.md by scripts/data_model_ddl.py. Do not edit: change the model and regenerate.
-- Dialect: PostgreSQL 16. Logical names, definitions, data classes and rules are in COMMENT ON.
-- The erwin export package of this model is docs/generated/data-model/ (scripts/data_model_package.py).

CREATE TABLE user_account (
    user_account_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    user_account_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    subject_id varchar(100) NOT NULL,
    user_name varchar(200),
    last_sign_in_ts timestamp with time zone,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_user_account PRIMARY KEY (user_account_key),
    CONSTRAINT ak1_user_account UNIQUE (subject_id),
    CONSTRAINT ak2_user_account UNIQUE (user_account_uid),
    CONSTRAINT ck_user_account_user_name CHECK (char_length(user_name) BETWEEN 1 AND 200),
    CONSTRAINT ck_user_account_last_sign_in_ts CHECK (last_sign_in_ts >= audit_create_ts)
);
COMMENT ON TABLE user_account IS 'User Account: The record formula-maker keeps of a user of the company user directory: the directory''s identifier (the subject of their sign-in) and the latest name, so that records name who acted after the person leaves; the roles stay in the directory. The System user is the account that signs the changes no person makes, such as the initial load of the catalogue and limits.';
COMMENT ON COLUMN user_account.user_account_key IS 'User Account Key: Surrogate key of the user account.';
COMMENT ON COLUMN user_account.user_account_uid IS 'User Account UID: Identifier of the user account in the API.';
COMMENT ON COLUMN user_account.subject_id IS 'Subject Identifier: Identifier of the user in the company user directory, the subject of their sign-in token; `system` for the System user. Class: personal.';
COMMENT ON COLUMN user_account.user_name IS 'User Name: The user''s first and last name as the directory gave it at the latest sign-in, shown in records and on formula sheets. Empty only within the request that creates the account (the stack''s audit trail creates it from the subject alone), which fills it from the sign-in, so every account the API shows has a name; `System` for the System user (both from US-10). Class: personal.';
COMMENT ON COLUMN user_account.last_sign_in_ts IS 'Last Sign In Timestamp: When the user last signed in and the name was refreshed; empty for the System user, which never signs in, and only within the request that creates a user''s account.';
COMMENT ON COLUMN user_account.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN user_account.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN user_account.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN user_account.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE formula (
    formula_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    formula_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    formula_num varchar(200) NOT NULL,
    formula_name varchar(200) NOT NULL,
    formula_status_code varchar(20) NOT NULL,
    source_formula_version_key bigint,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_formula PRIMARY KEY (formula_key),
    CONSTRAINT ak1_formula UNIQUE (formula_num),
    CONSTRAINT ak2_formula UNIQUE (formula_uid),
    CONSTRAINT ck_formula_formula_num CHECK (formula_num ~ '^[A-ZĄĆĘŁŃÓŚŹŻ]{1,4}-[0-9]{1,4}$'),
    CONSTRAINT ck_formula_formula_name CHECK (char_length(formula_name) BETWEEN 1 AND 120),
    CONSTRAINT ck_formula_formula_status_code CHECK (formula_status_code IN ('in_use', 'discarded'))
);
COMMENT ON TABLE formula IS 'Formula: A product''s quantitative composition in % w/w, identified by its number and name, with its versions.';
COMMENT ON COLUMN formula.formula_key IS 'Formula Key: Surrogate key of the formula.';
COMMENT ON COLUMN formula.formula_uid IS 'Formula UID: Identifier of the formula in the API.';
COMMENT ON COLUMN formula.formula_num IS 'Formula Number: The formula number a technologist gives, such as KN-07. Rule: never changes and never reused (BR-12).';
COMMENT ON COLUMN formula.formula_name IS 'Formula Name: Name of the formula, such as Krem nawilżający 50 ml.';
COMMENT ON COLUMN formula.formula_status_code IS 'Formula Status Code: Stage of the formula in its lifecycle. Validation rule: Formula Status. Rule: discarded when its only versions were discarded and none was approved (BR-26).';
COMMENT ON COLUMN formula.source_formula_version_key IS 'Source Formula Version Key: The version this formula was copied from; null for a formula created new.';
COMMENT ON COLUMN formula.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN formula.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN formula.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN formula.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE reserved_formula_num (
    reserved_formula_num_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    formula_key bigint NOT NULL,
    reserved_by_user_account_key bigint NOT NULL,
    reservation_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_reserved_formula_num PRIMARY KEY (reserved_formula_num_key),
    CONSTRAINT ak1_reserved_formula_num UNIQUE (formula_key)
);
COMMENT ON TABLE reserved_formula_num IS 'Reserved Formula Number: The number of a discarded formula, kept with who discarded it and when and with the formula''s record (its versions and their history); no new formula or copy may take it.';
COMMENT ON COLUMN reserved_formula_num.reserved_formula_num_key IS 'Reserved Formula Number Key: Surrogate key of the reservation.';
COMMENT ON COLUMN reserved_formula_num.formula_key IS 'Formula Key: The discarded formula whose number stays reserved; one reservation per formula. Rule: a formula with status discarded (BR-26).';
COMMENT ON COLUMN reserved_formula_num.reserved_by_user_account_key IS 'Reserved By User Account Key: The user who discarded the formula''s only version.';
COMMENT ON COLUMN reserved_formula_num.reservation_ts IS 'Reservation Timestamp: When the formula was discarded and its number reserved.';
COMMENT ON COLUMN reserved_formula_num.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN reserved_formula_num.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';

CREATE TABLE formula_version (
    formula_version_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    formula_version_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    formula_key bigint NOT NULL,
    version_seq_num bigint NOT NULL,
    variant_letter_code varchar(20) NOT NULL,
    version_status_code varchar(20) NOT NULL,
    product_type_code varchar(20) NOT NULL,
    author_user_account_key bigint NOT NULL,
    approved_by_user_account_key bigint,
    approval_ts timestamp with time zone,
    discarded_by_user_account_key bigint,
    discard_ts timestamp with time zone,
    source_formula_version_key bigint,
    last_change_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_formula_version PRIMARY KEY (formula_version_key),
    CONSTRAINT ak1_formula_version UNIQUE (formula_key, version_seq_num, variant_letter_code),
    CONSTRAINT ak2_formula_version UNIQUE (formula_version_uid),
    CONSTRAINT ck_formula_version_version_seq_num CHECK (version_seq_num >= 1),
    CONSTRAINT ck_formula_version_variant_letter_code CHECK (variant_letter_code ~ '^[A-Z]$'),
    CONSTRAINT ck_formula_version_version_status_code CHECK (version_status_code IN ('draft', 'submitted', 'approved', 'superseded', 'not_selected', 'discarded')),
    CONSTRAINT ck_formula_version_product_type_code CHECK (product_type_code IN ('leave_on', 'rinse_off')),
    CONSTRAINT ck_formula_version_approval_ts CHECK (approval_ts >= audit_create_ts),
    CONSTRAINT ck_formula_version_discard_ts CHECK (discard_ts >= audit_create_ts),
    CONSTRAINT ck_formula_version_last_change_ts CHECK (last_change_ts >= audit_create_ts)
);
COMMENT ON TABLE formula_version IS 'Formula Version: One numbered state of a formula (v1, v2, ...) that goes through draft, submission and approval; until one is approved, the next version may exist as several variants, each a formula version of its own.';
COMMENT ON COLUMN formula_version.formula_version_key IS 'Formula Version Key: Surrogate key of the formula version.';
COMMENT ON COLUMN formula_version.formula_version_uid IS 'Formula Version UID: Identifier of the formula version in the API.';
COMMENT ON COLUMN formula_version.formula_key IS 'Formula Key: The formula the version belongs to.';
COMMENT ON COLUMN formula_version.version_seq_num IS 'Version Sequence Number: The version number, 1 for the first version. Rule: open variants of one number at a time, the number after the latest approved version (BR-10).';
COMMENT ON COLUMN formula_version.variant_letter_code IS 'Variant Letter Code: The variant letter, A for the first variant of a number; shown only while the variant is not approved. Rule: never reused within a version number (BR-10).';
COMMENT ON COLUMN formula_version.version_status_code IS 'Version Status Code: Stage of the version in its lifecycle. Validation rule: Version Status. Rule: submitted only with a total of 100.00 % +/-0.01 % (BR-01), at most one approved version per formula (GLOSSARY version in force; BR-11, BR-25, BR-26).';
COMMENT ON COLUMN formula_version.product_type_code IS 'Product Type Code: Whether the product is leave-on or rinse-off; it selects the limits. Validation rule: Product Type. Rule: changed only on a draft (FR-27, BR-11).';
COMMENT ON COLUMN formula_version.author_user_account_key IS 'Author User Account Key: The technologist responsible for the version; changes when another technologist takes the draft over.';
COMMENT ON COLUMN formula_version.approved_by_user_account_key IS 'Approved By User Account Key: The reviewer who approved the version; null until it is approved. Rule: a reviewer who never edited the version (BR-09).';
COMMENT ON COLUMN formula_version.approval_ts IS 'Approval Timestamp: When the version was approved; null until then.';
COMMENT ON COLUMN formula_version.discarded_by_user_account_key IS 'Discarded By User Account Key: The author who discarded the variant; null unless it is discarded. Rule: only the author discards, only a draft (BR-26).';
COMMENT ON COLUMN formula_version.discard_ts IS 'Discard Timestamp: When the variant was discarded; null unless it is.';
COMMENT ON COLUMN formula_version.source_formula_version_key IS 'Source Formula Version Key: The version the variant was started from; null for the first version of a new or copied formula. Rule: a version of the same formula (FR-32).';
COMMENT ON COLUMN formula_version.last_change_ts IS 'Last Change Timestamp: When the composition, the product type or the state last changed.';
COMMENT ON COLUMN formula_version.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN formula_version.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN formula_version.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN formula_version.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE formula_version_editor (
    formula_version_key bigint NOT NULL,
    user_account_key bigint NOT NULL,
    first_edit_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_formula_version_editor PRIMARY KEY (formula_version_key, user_account_key)
);
COMMENT ON TABLE formula_version_editor IS 'Formula Version Editor: A user who edited a formula version: its author, every author before a take-over and everyone who changed its composition or product type.';
COMMENT ON COLUMN formula_version_editor.formula_version_key IS 'Formula Version Key: The version that was edited.';
COMMENT ON COLUMN formula_version_editor.user_account_key IS 'User Account Key: The user who edited it; never its approver (BR-09).';
COMMENT ON COLUMN formula_version_editor.first_edit_ts IS 'First Edit Timestamp: When the user first edited the version.';
COMMENT ON COLUMN formula_version_editor.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN formula_version_editor.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN formula_version_editor.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN formula_version_editor.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE phase (
    phase_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    phase_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    formula_version_key bigint NOT NULL,
    phase_letter_code varchar(20) NOT NULL,
    phase_desc varchar(4000) NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_phase PRIMARY KEY (phase_key),
    CONSTRAINT ak1_phase UNIQUE (formula_version_key, phase_letter_code),
    CONSTRAINT ak2_phase UNIQUE (phase_uid),
    CONSTRAINT ck_phase_phase_letter_code CHECK (phase_letter_code IN ('a', 'b', 'c', 'd', 'e')),
    CONSTRAINT ck_phase_phase_desc CHECK (char_length(phase_desc) BETWEEN 0 AND 60)
);
COMMENT ON TABLE phase IS 'Phase: A group of raw materials prepared together, labelled A-E in order, with a description such as aqueous, oil or cool-down.';
COMMENT ON COLUMN phase.phase_key IS 'Phase Key: Surrogate key of the phase.';
COMMENT ON COLUMN phase.phase_uid IS 'Phase UID: Identifier of the phase in the API.';
COMMENT ON COLUMN phase.formula_version_key IS 'Formula Version Key: The version the phase belongs to.';
COMMENT ON COLUMN phase.phase_letter_code IS 'Phase Letter Code: The phase''s letter, which also gives its order. Validation rule: Phase Letter. Rule: ordered by letter (BR-13).';
COMMENT ON COLUMN phase.phase_desc IS 'Phase Description: What the phase is, such as wodna, olejowa or chłodzenia (cool-down).';
COMMENT ON COLUMN phase.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN phase.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN phase.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN phase.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE formula_line (
    formula_line_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    formula_line_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    phase_key bigint NOT NULL,
    raw_material_key bigint NOT NULL,
    line_share_pct numeric(6,3),
    qs_flag boolean NOT NULL,
    position_seq_num bigint NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_formula_line PRIMARY KEY (formula_line_key),
    CONSTRAINT ak1_formula_line UNIQUE (phase_key, raw_material_key),
    CONSTRAINT ak2_formula_line UNIQUE (formula_line_uid),
    CONSTRAINT ck_formula_line_line_share_pct CHECK (line_share_pct > 0 AND line_share_pct <= 100),
    CONSTRAINT ck_formula_line_position_seq_num CHECK (position_seq_num >= 1)
);
COMMENT ON TABLE formula_line IS 'Formula Line: One raw material in one phase of a formula version, with its share.';
COMMENT ON COLUMN formula_line.formula_line_key IS 'Formula Line Key: Surrogate key of the formula line.';
COMMENT ON COLUMN formula_line.formula_line_uid IS 'Formula Line UID: Identifier of the formula line in the API.';
COMMENT ON COLUMN formula_line.phase_key IS 'Phase Key: The phase the line belongs to.';
COMMENT ON COLUMN formula_line.raw_material_key IS 'Raw Material Key: The raw material of the line. Rule: an active raw material when the line is added (FR-04, BR-14), at most once per phase (BR-24).';
COMMENT ON COLUMN formula_line.line_share_pct IS 'Line Share Percent: The line''s share of the product, in % w/w with three decimals; null for the q.s. line, whose share is computed. Class: confidential. Rule: null exactly when the line is q.s. (BR-02).';
COMMENT ON COLUMN formula_line.qs_flag IS 'Quantum Satis Flag: Whether the line is the water line whose share makes the total 100 %. Rule: at most one q.s. line per version, only for water (Aqua) (BR-02).';
COMMENT ON COLUMN formula_line.position_seq_num IS 'Position Sequence Number: The place of the line in its phase, in the order its author gives (BR-24).';
COMMENT ON COLUMN formula_line.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN formula_line.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN formula_line.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN formula_line.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE raw_material (
    raw_material_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    raw_material_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    raw_material_code varchar(20) NOT NULL,
    trade_name varchar(200) NOT NULL,
    function_desc varchar(4000) NOT NULL,
    supplier_name varchar(200) NOT NULL,
    raw_material_status_code varchar(20) NOT NULL,
    changed_by_user_account_key bigint,
    last_change_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_raw_material PRIMARY KEY (raw_material_key),
    CONSTRAINT ak1_raw_material UNIQUE (raw_material_code),
    CONSTRAINT ak2_raw_material UNIQUE (raw_material_uid),
    CONSTRAINT ck_raw_material_raw_material_code CHECK (raw_material_code ~ '^S-[0-9]{3,}$'),
    CONSTRAINT ck_raw_material_trade_name CHECK (char_length(trade_name) BETWEEN 1 AND 120),
    CONSTRAINT ck_raw_material_function_desc CHECK (char_length(function_desc) BETWEEN 1 AND 80),
    CONSTRAINT ck_raw_material_supplier_name CHECK (char_length(supplier_name) BETWEEN 1 AND 120),
    CONSTRAINT ck_raw_material_raw_material_status_code CHECK (raw_material_status_code IN ('active', 'inactive'))
);
COMMENT ON TABLE raw_material IS 'Raw Material: A trade product from a supplier, identified by its code (such as S-002), with its composition of ingredients.';
COMMENT ON COLUMN raw_material.raw_material_key IS 'Raw Material Key: Surrogate key of the raw material.';
COMMENT ON COLUMN raw_material.raw_material_uid IS 'Raw Material UID: Identifier of the raw material in the API.';
COMMENT ON COLUMN raw_material.raw_material_code IS 'Raw Material Code: The raw material''s code, such as S-002. Rule: assigned by the product and never given again.';
COMMENT ON COLUMN raw_material.trade_name IS 'Trade Name: The supplier''s trade name, such as Gliceryna 99,5%.';
COMMENT ON COLUMN raw_material.function_desc IS 'Function Description: What the raw material does in a formula, such as humektant.';
COMMENT ON COLUMN raw_material.supplier_name IS 'Supplier Name: The company that supplies the raw material. Class: confidential.';
COMMENT ON COLUMN raw_material.raw_material_status_code IS 'Raw Material Status Code: Whether the raw material can be chosen for new formula lines. Validation rule: Raw Material Status. Rule: deleted only when used in no formula line (BR-14).';
COMMENT ON COLUMN raw_material.changed_by_user_account_key IS 'Changed By User Account Key: The senior technologist who last changed the raw material; null after the initial load.';
COMMENT ON COLUMN raw_material.last_change_ts IS 'Last Change Timestamp: When the raw material was last changed or loaded.';
COMMENT ON COLUMN raw_material.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN raw_material.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN raw_material.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN raw_material.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE composition (
    raw_material_key bigint NOT NULL,
    ingredient_key bigint NOT NULL,
    composition_share_pct numeric(6,3) NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_composition PRIMARY KEY (raw_material_key, ingredient_key),
    CONSTRAINT ck_composition_composition_share_pct CHECK (composition_share_pct > 0 AND composition_share_pct <= 100)
);
COMMENT ON TABLE composition IS 'Composition: The ingredients a raw material consists of, each with its composition share.';
COMMENT ON COLUMN composition.raw_material_key IS 'Raw Material Key: The raw material whose composition this row records, together with one of its ingredients. Rule: never changes once the raw material is used in a formula line (BR-22).';
COMMENT ON COLUMN composition.ingredient_key IS 'Ingredient Key: An ingredient the raw material consists of.';
COMMENT ON COLUMN composition.composition_share_pct IS 'Composition Share Percent: The mass fraction of the ingredient in the raw material, in % w/w. Rule: one ingredient at 100 in the first release (BR-15).';
COMMENT ON COLUMN composition.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN composition.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN composition.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN composition.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE ingredient (
    ingredient_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    ingredient_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    inci_name varchar(200) NOT NULL,
    changed_by_user_account_key bigint,
    last_change_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_ingredient PRIMARY KEY (ingredient_key),
    CONSTRAINT ak1_ingredient UNIQUE (inci_name),
    CONSTRAINT ak2_ingredient UNIQUE (ingredient_uid),
    CONSTRAINT ck_ingredient_inci_name CHECK (char_length(inci_name) BETWEEN 1 AND 120)
);
COMMENT ON TABLE ingredient IS 'Ingredient: A substance identified by its INCI name (International Nomenclature of Cosmetic Ingredients); limits belong to it.';
COMMENT ON COLUMN ingredient.ingredient_key IS 'Ingredient Key: Surrogate key of the ingredient.';
COMMENT ON COLUMN ingredient.ingredient_uid IS 'Ingredient UID: Identifier of the ingredient in the API.';
COMMENT ON COLUMN ingredient.inci_name IS 'INCI Name: The INCI name, such as Glycerin. Rule: unique ignoring case and surrounding spaces; renamed only while no raw material consists of it (BR-23).';
COMMENT ON COLUMN ingredient.changed_by_user_account_key IS 'Changed By User Account Key: The regulatory user who last changed the ingredient or its limits; null after the initial load.';
COMMENT ON COLUMN ingredient.last_change_ts IS 'Last Change Timestamp: When the ingredient or its limits last changed or were loaded.';
COMMENT ON COLUMN ingredient.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN ingredient.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN ingredient.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN ingredient.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE ingredient_limit (
    ingredient_limit_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    ingredient_key bigint NOT NULL,
    limit_kind_code varchar(20) NOT NULL,
    product_type_code varchar(20) NOT NULL,
    limit_form_code varchar(20) NOT NULL,
    max_share_pct numeric(6,3),
    condition_desc varchar(4000),
    source_desc varchar(4000) NOT NULL,
    verification_date date,
    changed_by_user_account_key bigint,
    last_change_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_ingredient_limit PRIMARY KEY (ingredient_limit_key),
    CONSTRAINT ak1_ingredient_limit UNIQUE (ingredient_key, limit_kind_code, product_type_code),
    CONSTRAINT ck_ingredient_limit_limit_kind_code CHECK (limit_kind_code IN ('legal', 'internal')),
    CONSTRAINT ck_ingredient_limit_product_type_code CHECK (product_type_code IN ('leave_on', 'rinse_off')),
    CONSTRAINT ck_ingredient_limit_limit_form_code CHECK (limit_form_code IN ('number', 'text', 'not_restricted')),
    CONSTRAINT ck_ingredient_limit_max_share_pct CHECK (max_share_pct > 0 AND max_share_pct <= 100),
    CONSTRAINT ck_ingredient_limit_condition_desc CHECK (char_length(condition_desc) BETWEEN 1 AND 200),
    CONSTRAINT ck_ingredient_limit_source_desc CHECK (char_length(source_desc) BETWEEN 1 AND 200)
);
COMMENT ON TABLE ingredient_limit IS 'Ingredient Limit: The maximum concentration of an ingredient in % w/w for a product type: a number, a text condition or not restricted, with its source and the date regulatory verified it (empty until then).';
COMMENT ON COLUMN ingredient_limit.ingredient_limit_key IS 'Ingredient Limit Key: Surrogate key of the limit.';
COMMENT ON COLUMN ingredient_limit.ingredient_key IS 'Ingredient Key: The ingredient the limit applies to.';
COMMENT ON COLUMN ingredient_limit.limit_kind_code IS 'Limit Kind Code: Whether the limit is legal (no deviation possible) or internal. Validation rule: Limit Kind.';
COMMENT ON COLUMN ingredient_limit.product_type_code IS 'Product Type Code: The product type the limit applies to. Validation rule: Product Type.';
COMMENT ON COLUMN ingredient_limit.limit_form_code IS 'Limit Form Code: Whether the limit is a number, a text condition or not restricted. Validation rule: Limit Form.';
COMMENT ON COLUMN ingredient_limit.max_share_pct IS 'Maximum Share Percent: The maximum concentration in % w/w with three decimals. Rule: present exactly when the form is number.';
COMMENT ON COLUMN ingredient_limit.condition_desc IS 'Condition Description: The text condition, such as wg IFRA. Rule: present exactly when the form is text.';
COMMENT ON COLUMN ingredient_limit.source_desc IS 'Source Description: Where the limit comes from, such as CosIng - zał. V.';
COMMENT ON COLUMN ingredient_limit.verification_date IS 'Verification Date: The day regulatory last verified the limit; null until then. Rule: never in the future.';
COMMENT ON COLUMN ingredient_limit.changed_by_user_account_key IS 'Changed By User Account Key: The regulatory user who last changed or verified the limit; null after the initial load.';
COMMENT ON COLUMN ingredient_limit.last_change_ts IS 'Last Change Timestamp: When the limit was last changed, verified or loaded.';
COMMENT ON COLUMN ingredient_limit.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN ingredient_limit.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN ingredient_limit.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN ingredient_limit.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE limit_change (
    limit_change_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    limit_change_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    ingredient_key bigint NOT NULL,
    limit_kind_code varchar(20) NOT NULL,
    product_type_code varchar(20) NOT NULL,
    change_type_code varchar(20) NOT NULL,
    previous_limit_form_code varchar(20),
    previous_max_share_pct numeric(6,3),
    previous_condition_desc varchar(4000),
    new_limit_form_code varchar(20),
    new_max_share_pct numeric(6,3),
    new_condition_desc varchar(4000),
    source_desc varchar(4000) NOT NULL,
    verification_date date,
    changed_by_user_account_key bigint,
    change_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_limit_change PRIMARY KEY (limit_change_key),
    CONSTRAINT ak1_limit_change UNIQUE (limit_change_uid),
    CONSTRAINT ck_limit_change_limit_kind_code CHECK (limit_kind_code IN ('legal', 'internal')),
    CONSTRAINT ck_limit_change_product_type_code CHECK (product_type_code IN ('leave_on', 'rinse_off')),
    CONSTRAINT ck_limit_change_change_type_code CHECK (change_type_code IN ('saved', 'verified', 'removed')),
    CONSTRAINT ck_limit_change_previous_limit_form_code CHECK (previous_limit_form_code IN ('number', 'text', 'not_restricted')),
    CONSTRAINT ck_limit_change_previous_max_share_pct CHECK (previous_max_share_pct > 0 AND previous_max_share_pct <= 100),
    CONSTRAINT ck_limit_change_previous_condition_desc CHECK (char_length(previous_condition_desc) BETWEEN 1 AND 200),
    CONSTRAINT ck_limit_change_new_limit_form_code CHECK (new_limit_form_code IN ('number', 'text', 'not_restricted')),
    CONSTRAINT ck_limit_change_new_max_share_pct CHECK (new_max_share_pct > 0 AND new_max_share_pct <= 100),
    CONSTRAINT ck_limit_change_new_condition_desc CHECK (char_length(new_condition_desc) BETWEEN 1 AND 200),
    CONSTRAINT ck_limit_change_source_desc CHECK (char_length(source_desc) BETWEEN 1 AND 200)
);
COMMENT ON TABLE limit_change IS 'Limit Change: One recorded save, verification or removal of a limit, with the limit before and after, its source and verification date, who made it and when; the limit after it applies from that moment until the next change.';
COMMENT ON COLUMN limit_change.limit_change_key IS 'Limit Change Key: Surrogate key of the limit change.';
COMMENT ON COLUMN limit_change.limit_change_uid IS 'Limit Change UID: Identifier of the limit change in the API.';
COMMENT ON COLUMN limit_change.ingredient_key IS 'Ingredient Key: The ingredient whose limit changed. Rule: written with every save, verification or removal of a limit and never changed (BR-27).';
COMMENT ON COLUMN limit_change.limit_kind_code IS 'Limit Kind Code: Whether the changed limit is the legal or the internal one. Validation rule: Limit Kind.';
COMMENT ON COLUMN limit_change.product_type_code IS 'Product Type Code: The product type of the changed limit. Validation rule: Product Type.';
COMMENT ON COLUMN limit_change.change_type_code IS 'Change Type Code: What regulatory did: saved a new or changed limit, verified it, or removed it. Validation rule: Limit Change Type.';
COMMENT ON COLUMN limit_change.previous_limit_form_code IS 'Previous Limit Form Code: The form of the limit before the change. Validation rule: Limit Form. Rule: null when there was no limit before.';
COMMENT ON COLUMN limit_change.previous_max_share_pct IS 'Previous Maximum Share Percent: The numeric limit before the change, in % w/w. Rule: present exactly when previous_limit_form_code is number.';
COMMENT ON COLUMN limit_change.previous_condition_desc IS 'Previous Condition Description: The text condition before the change. Rule: present exactly when previous_limit_form_code is text.';
COMMENT ON COLUMN limit_change.new_limit_form_code IS 'New Limit Form Code: The form of the limit after the change. Validation rule: Limit Form. Rule: null exactly when the limit was removed.';
COMMENT ON COLUMN limit_change.new_max_share_pct IS 'New Maximum Share Percent: The numeric limit after the change, in % w/w. Rule: present exactly when new_limit_form_code is number.';
COMMENT ON COLUMN limit_change.new_condition_desc IS 'New Condition Description: The text condition after the change. Rule: present exactly when new_limit_form_code is text.';
COMMENT ON COLUMN limit_change.source_desc IS 'Source Description: The source of the limit after the change, or of the limit removed.';
COMMENT ON COLUMN limit_change.verification_date IS 'Verification Date: The verification day of the limit after the change; null when nobody has verified it.';
COMMENT ON COLUMN limit_change.changed_by_user_account_key IS 'Changed By User Account Key: The regulatory user who made the change; null for the initial load.';
COMMENT ON COLUMN limit_change.change_ts IS 'Change Timestamp: When the change was made; the limit after it applies from this moment.';
COMMENT ON COLUMN limit_change.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN limit_change.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';

CREATE TABLE applied_limit (
    applied_limit_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    formula_version_key bigint NOT NULL,
    ingredient_key bigint NOT NULL,
    applied_limit_state_code varchar(20) NOT NULL,
    max_share_pct numeric(6,3),
    limit_kind_code varchar(20),
    legal_condition_desc varchar(4000),
    internal_condition_desc varchar(4000),
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_applied_limit PRIMARY KEY (applied_limit_key),
    CONSTRAINT ak1_applied_limit UNIQUE (formula_version_key, ingredient_key),
    CONSTRAINT ck_applied_limit_applied_limit_state_code CHECK (applied_limit_state_code IN ('missing', 'not_restricted', 'number', 'text')),
    CONSTRAINT ck_applied_limit_max_share_pct CHECK (max_share_pct > 0 AND max_share_pct <= 100),
    CONSTRAINT ck_applied_limit_limit_kind_code CHECK (limit_kind_code IN ('legal', 'internal')),
    CONSTRAINT ck_applied_limit_legal_condition_desc CHECK (char_length(legal_condition_desc) BETWEEN 1 AND 200),
    CONSTRAINT ck_applied_limit_internal_condition_desc CHECK (char_length(internal_condition_desc) BETWEEN 1 AND 200)
);
COMMENT ON TABLE applied_limit IS 'Applied Limit: The effective limit of an ingredient recorded with a formula version when it is approved.';
COMMENT ON COLUMN applied_limit.applied_limit_key IS 'Applied Limit Key: Surrogate key of the applied limit.';
COMMENT ON COLUMN applied_limit.formula_version_key IS 'Formula Version Key: The approved version. Rule: recorded at approval and never changed (BR-11, BR-16).';
COMMENT ON COLUMN applied_limit.ingredient_key IS 'Ingredient Key: An ingredient of the version.';
COMMENT ON COLUMN applied_limit.applied_limit_state_code IS 'Applied Limit State Code: What the effective limit was at approval: missing, not restricted, a number or only text conditions. Validation rule: Applied Limit State.';
COMMENT ON COLUMN applied_limit.max_share_pct IS 'Maximum Share Percent: The effective numeric limit applied, in % w/w. Rule: present exactly when the state is number.';
COMMENT ON COLUMN applied_limit.limit_kind_code IS 'Limit Kind Code: Whether the numeric limit applied was the legal or the internal one. Validation rule: Limit Kind. Rule: present exactly when the state is number.';
COMMENT ON COLUMN applied_limit.legal_condition_desc IS 'Legal Condition Description: The legal text condition the approver acknowledged, if any.';
COMMENT ON COLUMN applied_limit.internal_condition_desc IS 'Internal Condition Description: The internal text condition the approver acknowledged, if any.';
COMMENT ON COLUMN applied_limit.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN applied_limit.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';

CREATE TABLE deviation (
    deviation_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    deviation_uid uuid DEFAULT gen_random_uuid() NOT NULL,
    formula_version_key bigint NOT NULL,
    ingredient_key bigint NOT NULL,
    deviation_status_code varchar(20) NOT NULL,
    ingredient_total_share_pct numeric(6,3) NOT NULL,
    justification_desc varchar(4000) NOT NULL,
    requested_by_user_account_key bigint NOT NULL,
    request_ts timestamp with time zone NOT NULL,
    decided_by_user_account_key bigint,
    decision_ts timestamp with time zone,
    decision_comment_desc varchar(4000),
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    audit_update_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_update_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_deviation PRIMARY KEY (deviation_key),
    CONSTRAINT ak1_deviation UNIQUE (deviation_uid),
    CONSTRAINT ck_deviation_deviation_status_code CHECK (deviation_status_code IN ('requested', 'accepted', 'rejected', 'lapsed', 'expired')),
    CONSTRAINT ck_deviation_ingredient_total_share_pct CHECK (ingredient_total_share_pct >= 0),
    CONSTRAINT ck_deviation_justification_desc CHECK (char_length(justification_desc) BETWEEN 1 AND 500),
    CONSTRAINT ck_deviation_decision_ts CHECK (decision_ts >= request_ts),
    CONSTRAINT ck_deviation_decision_comment_desc CHECK (char_length(decision_comment_desc) BETWEEN 1 AND 500)
);
COMMENT ON TABLE deviation IS 'Deviation: Written consent of the head of R&D for one formula version to exceed an internal limit of one ingredient; never possible for a legal limit.';
COMMENT ON COLUMN deviation.deviation_key IS 'Deviation Key: Surrogate key of the deviation request.';
COMMENT ON COLUMN deviation.deviation_uid IS 'Deviation UID: Identifier of the deviation request in the API.';
COMMENT ON COLUMN deviation.formula_version_key IS 'Formula Version Key: The version the deviation is requested for. Rule: deleted with the composition when its variant is discarded (BR-26).';
COMMENT ON COLUMN deviation.ingredient_key IS 'Ingredient Key: The ingredient over its internal limit. Rule: one request waiting per version and ingredient; only over an internal limit, never a legal one (BR-06, BR-07).';
COMMENT ON COLUMN deviation.deviation_status_code IS 'Deviation Status Code: Stage of the deviation in its lifecycle. Validation rule: Deviation Status. Rule: lapses when the ingredient total rises above ingredient_total_share_pct (BR-07); expires when its variant is not selected (BR-25).';
COMMENT ON COLUMN deviation.ingredient_total_share_pct IS 'Ingredient Total Share Percent: The ingredient total of the version when requested, then when accepted, in % w/w. Class: confidential.';
COMMENT ON COLUMN deviation.justification_desc IS 'Justification Description: Why the author asks for the deviation.';
COMMENT ON COLUMN deviation.requested_by_user_account_key IS 'Requested By User Account Key: The author who requested the deviation.';
COMMENT ON COLUMN deviation.request_ts IS 'Request Timestamp: When the deviation was requested.';
COMMENT ON COLUMN deviation.decided_by_user_account_key IS 'Decided By User Account Key: The head of R&D who accepted or rejected it; null until decided. Rule: a head of R&D who never edited the version (BR-09).';
COMMENT ON COLUMN deviation.decision_ts IS 'Decision Timestamp: When it was accepted or rejected; null until then.';
COMMENT ON COLUMN deviation.decision_comment_desc IS 'Decision Comment Description: The head of R&D''s comment on the decision. Rule: required for a rejection.';
COMMENT ON COLUMN deviation.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN deviation.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';
COMMENT ON COLUMN deviation.audit_update_ts IS 'Audit Update Timestamp: When this row was last changed; the application sets it on every update.';
COMMENT ON COLUMN deviation.audit_update_by_user_account_key IS 'Audit Update By User Account Key: The user who last changed this row.';

CREATE TABLE warning_acknowledgement (
    warning_acknowledgement_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    formula_version_key bigint NOT NULL,
    ingredient_key bigint NOT NULL,
    given_by_user_account_key bigint NOT NULL,
    acknowledgement_ts timestamp with time zone NOT NULL,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_warning_acknowledgement PRIMARY KEY (warning_acknowledgement_key),
    CONSTRAINT ak1_warning_acknowledgement UNIQUE (formula_version_key, ingredient_key)
);
COMMENT ON TABLE warning_acknowledgement IS 'Warning Acknowledgement: The approver''s record of having checked an ingredient that has a missing limit or a text condition for the product type.';
COMMENT ON COLUMN warning_acknowledgement.warning_acknowledgement_key IS 'Warning Acknowledgement Key: Surrogate key of the acknowledgement.';
COMMENT ON COLUMN warning_acknowledgement.formula_version_key IS 'Formula Version Key: The version being approved.';
COMMENT ON COLUMN warning_acknowledgement.ingredient_key IS 'Ingredient Key: The ingredient the approver checked. Rule: an ingredient with a missing limit or a text condition for the version''s product type (BR-08).';
COMMENT ON COLUMN warning_acknowledgement.given_by_user_account_key IS 'Given By User Account Key: The approver who acknowledged the warning.';
COMMENT ON COLUMN warning_acknowledgement.acknowledgement_ts IS 'Acknowledgement Timestamp: When the warning was acknowledged.';
COMMENT ON COLUMN warning_acknowledgement.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN warning_acknowledgement.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';

CREATE TABLE version_event (
    version_event_key bigint GENERATED ALWAYS AS IDENTITY NOT NULL,
    formula_version_key bigint NOT NULL,
    version_event_type_code varchar(20) NOT NULL,
    performed_by_user_account_key bigint NOT NULL,
    event_ts timestamp with time zone NOT NULL,
    comment_desc varchar(4000),
    ingredient_key bigint,
    ingredient_total_share_pct numeric(6,3),
    related_formula_version_key bigint,
    previous_author_user_account_key bigint,
    audit_create_ts timestamp with time zone DEFAULT now() NOT NULL,
    audit_create_by_user_account_key bigint NOT NULL,
    CONSTRAINT pk_version_event PRIMARY KEY (version_event_key),
    CONSTRAINT ck_version_event_version_event_type_code CHECK (version_event_type_code IN ('created', 'copied', 'submitted', 'withdrawn', 'returned', 'deviation_requested', 'deviation_accepted', 'deviation_rejected', 'deviation_expired', 'approved', 'superseded', 'not_selected', 'taken_over', 'discarded')),
    CONSTRAINT ck_version_event_comment_desc CHECK (char_length(comment_desc) BETWEEN 1 AND 500),
    CONSTRAINT ck_version_event_ingredient_total_share_pct CHECK (ingredient_total_share_pct >= 0)
);
COMMENT ON TABLE version_event IS 'Version Event: One recorded step in the life of a formula version - its creation or copy, submission, withdrawal, return, a deviation request, decision or expiry, approval, being superseded, not being selected, a take-over or a discard - with who did it and when.';
COMMENT ON COLUMN version_event.version_event_key IS 'Version Event Key: Surrogate key of the event.';
COMMENT ON COLUMN version_event.formula_version_key IS 'Formula Version Key: The version the event happened to.';
COMMENT ON COLUMN version_event.version_event_type_code IS 'Version Event Type Code: What happened to the version in this step. Validation rule: Version Event Type.';
COMMENT ON COLUMN version_event.performed_by_user_account_key IS 'Performed By User Account Key: The user who did it; for superseded, not_selected and deviation_expired, the reviewer whose approval caused it.';
COMMENT ON COLUMN version_event.event_ts IS 'Event Timestamp: The moment the step took effect; it orders the version''s history.';
COMMENT ON COLUMN version_event.comment_desc IS 'Comment Description: The return comment, the rejection comment or the deviation''s justification.';
COMMENT ON COLUMN version_event.ingredient_key IS 'Ingredient Key: The ingredient of a deviation event.';
COMMENT ON COLUMN version_event.ingredient_total_share_pct IS 'Ingredient Total Share Percent: The ingredient total a deviation was requested or accepted for, in % w/w. Class: confidential.';
COMMENT ON COLUMN version_event.related_formula_version_key IS 'Related Formula Version Key: The version a variant was started or copied from (created, copied), the variant approved instead (not_selected) or the version that superseded it (superseded).';
COMMENT ON COLUMN version_event.previous_author_user_account_key IS 'Previous Author User Account Key: The author before a take-over, who stays among the editors.';
COMMENT ON COLUMN version_event.audit_create_ts IS 'Audit Create Timestamp: When this row was created, set by the database.';
COMMENT ON COLUMN version_event.audit_create_by_user_account_key IS 'Audit Create By User Account Key: The user who created this row.';

ALTER TABLE formula_version ADD CONSTRAINT fk_formula_formula_version FOREIGN KEY (formula_key) REFERENCES formula (formula_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_formula_version ON formula_version IS 'Formula has Formula Version; Formula Version belongs to Formula. Cardinality 1 : 1..n.';
ALTER TABLE reserved_formula_num ADD CONSTRAINT fk_formula_reserved_formula_num FOREIGN KEY (formula_key) REFERENCES formula (formula_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_reserved_formula_num ON reserved_formula_num IS 'Formula is kept by (once discarded) Reserved Formula Number; Reserved Formula Number keeps the record of Formula. Cardinality 1 : 0..1.';
ALTER TABLE formula ADD CONSTRAINT fk_formula_version_formula_source FOREIGN KEY (source_formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_formula_source ON formula IS 'Formula Version is the source of Formula; Formula is copied from Formula Version. Cardinality 0..1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_formula_version_formula_version_source FOREIGN KEY (source_formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_formula_version_source ON formula_version IS 'Formula Version is the source of Formula Version; Formula Version is started from (a variant) Formula Version. Cardinality 0..1 : 0..n.';
ALTER TABLE phase ADD CONSTRAINT fk_formula_version_phase FOREIGN KEY (formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_formula_version_phase ON phase IS 'Formula Version is divided into Phase; Phase belongs to Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE formula_line ADD CONSTRAINT fk_phase_formula_line FOREIGN KEY (phase_key) REFERENCES phase (phase_key) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_phase_formula_line ON formula_line IS 'Phase contains Formula Line; Formula Line belongs to Phase. Cardinality 1 : 0..n.';
ALTER TABLE formula_line ADD CONSTRAINT fk_raw_material_formula_line FOREIGN KEY (raw_material_key) REFERENCES raw_material (raw_material_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_raw_material_formula_line ON formula_line IS 'Raw Material is used in Formula Line; Formula Line uses Raw Material. Cardinality 1 : 0..n.';
ALTER TABLE composition ADD CONSTRAINT fk_raw_material_composition FOREIGN KEY (raw_material_key) REFERENCES raw_material (raw_material_key) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_raw_material_composition ON composition IS 'Raw Material consists of Composition; Composition is part of Raw Material. Cardinality 1 : 1..n.';
ALTER TABLE composition ADD CONSTRAINT fk_ingredient_composition FOREIGN KEY (ingredient_key) REFERENCES ingredient (ingredient_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_ingredient_composition ON composition IS 'Ingredient is part of Composition; Composition consists of Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE ingredient_limit ADD CONSTRAINT fk_ingredient_ingredient_limit FOREIGN KEY (ingredient_key) REFERENCES ingredient (ingredient_key) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_ingredient_ingredient_limit ON ingredient_limit IS 'Ingredient has Ingredient Limit; Ingredient Limit applies to Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE limit_change ADD CONSTRAINT fk_ingredient_limit_change FOREIGN KEY (ingredient_key) REFERENCES ingredient (ingredient_key) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_ingredient_limit_change ON limit_change IS 'Ingredient has the history of Limit Change; Limit Change is a change of a limit of Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE applied_limit ADD CONSTRAINT fk_formula_version_applied_limit FOREIGN KEY (formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_applied_limit ON applied_limit IS 'Formula Version records Applied Limit; Applied Limit is recorded with Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE applied_limit ADD CONSTRAINT fk_ingredient_applied_limit FOREIGN KEY (ingredient_key) REFERENCES ingredient (ingredient_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_ingredient_applied_limit ON applied_limit IS 'Ingredient is subject of Applied Limit; Applied Limit concerns Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_formula_version_deviation FOREIGN KEY (formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_deviation ON deviation IS 'Formula Version has Deviation; Deviation is granted for Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_ingredient_deviation FOREIGN KEY (ingredient_key) REFERENCES ingredient (ingredient_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_ingredient_deviation ON deviation IS 'Ingredient is subject of Deviation; Deviation concerns Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE warning_acknowledgement ADD CONSTRAINT fk_formula_version_warning_acknowledgement FOREIGN KEY (formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_warning_acknowledgement ON warning_acknowledgement IS 'Formula Version has Warning Acknowledgement; Warning Acknowledgement is given for Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE warning_acknowledgement ADD CONSTRAINT fk_ingredient_warning_acknowledgement FOREIGN KEY (ingredient_key) REFERENCES ingredient (ingredient_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_ingredient_warning_acknowledgement ON warning_acknowledgement IS 'Ingredient is subject of Warning Acknowledgement; Warning Acknowledgement concerns Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE formula_version_editor ADD CONSTRAINT fk_formula_version_formula_version_editor FOREIGN KEY (formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_formula_version_editor ON formula_version_editor IS 'Formula Version is edited by Formula Version Editor; Formula Version Editor edits Formula Version. Cardinality 1 : 1..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_formula_version_version_event FOREIGN KEY (formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_version_event ON version_event IS 'Formula Version records Version Event; Version Event is recorded with Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_ingredient_version_event FOREIGN KEY (ingredient_key) REFERENCES ingredient (ingredient_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_ingredient_version_event ON version_event IS 'Ingredient is subject of Version Event; Version Event concerns Ingredient. Cardinality 0..1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_formula_version_version_event_related FOREIGN KEY (related_formula_version_key) REFERENCES formula_version (formula_version_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_version_event_related ON version_event IS 'Formula Version is referred to by Version Event; Version Event refers to Formula Version. Cardinality 0..1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_user_account_formula_version_author FOREIGN KEY (author_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_author ON formula_version IS 'User Account authors Formula Version; Formula Version is authored by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_user_account_formula_version_approved_by FOREIGN KEY (approved_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_approved_by ON formula_version IS 'User Account approves Formula Version; Formula Version is approved by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_user_account_formula_version_discarded_by FOREIGN KEY (discarded_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_discarded_by ON formula_version IS 'User Account discards Formula Version; Formula Version is discarded by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE formula_version_editor ADD CONSTRAINT fk_user_account_formula_version_editor FOREIGN KEY (user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_editor ON formula_version_editor IS 'User Account edits Formula Version Editor; Formula Version Editor is made by User Account. Cardinality 1 : 0..n.';
ALTER TABLE reserved_formula_num ADD CONSTRAINT fk_user_account_reserved_formula_num_reserved_by FOREIGN KEY (reserved_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_reserved_formula_num_reserved_by ON reserved_formula_num IS 'User Account reserves (by discarding the formula) Reserved Formula Number; Reserved Formula Number is reserved by User Account. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_user_account_deviation_requested_by FOREIGN KEY (requested_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_deviation_requested_by ON deviation IS 'User Account requests Deviation; Deviation is requested by User Account. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_user_account_deviation_decided_by FOREIGN KEY (decided_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_deviation_decided_by ON deviation IS 'User Account decides Deviation; Deviation is decided by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE warning_acknowledgement ADD CONSTRAINT fk_user_account_warning_acknowledgement_given_by FOREIGN KEY (given_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_warning_acknowledgement_given_by ON warning_acknowledgement IS 'User Account gives Warning Acknowledgement; Warning Acknowledgement is given by User Account. Cardinality 1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_user_account_version_event_performed_by FOREIGN KEY (performed_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_version_event_performed_by ON version_event IS 'User Account performs Version Event; Version Event is performed by User Account. Cardinality 1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_user_account_version_event_previous_author FOREIGN KEY (previous_author_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_version_event_previous_author ON version_event IS 'User Account is replaced as author in Version Event; Version Event replaces the author User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE raw_material ADD CONSTRAINT fk_user_account_raw_material_changed_by FOREIGN KEY (changed_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_raw_material_changed_by ON raw_material IS 'User Account last changed Raw Material; Raw Material was last changed by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE ingredient ADD CONSTRAINT fk_user_account_ingredient_changed_by FOREIGN KEY (changed_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_ingredient_changed_by ON ingredient IS 'User Account last changed Ingredient; Ingredient was last changed by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE ingredient_limit ADD CONSTRAINT fk_user_account_ingredient_limit_changed_by FOREIGN KEY (changed_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_ingredient_limit_changed_by ON ingredient_limit IS 'User Account last changed Ingredient Limit; Ingredient Limit was last changed by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE limit_change ADD CONSTRAINT fk_user_account_limit_change_changed_by FOREIGN KEY (changed_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_limit_change_changed_by ON limit_change IS 'User Account makes Limit Change; Limit Change is made by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE user_account ADD CONSTRAINT fk_user_account_user_account_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_user_account_audit_create_by ON user_account IS 'User Account creates User Account; User Account is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE user_account ADD CONSTRAINT fk_user_account_user_account_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_user_account_audit_update_by ON user_account IS 'User Account last updates User Account; User Account is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula ADD CONSTRAINT fk_user_account_formula_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_audit_create_by ON formula IS 'User Account creates Formula; Formula is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula ADD CONSTRAINT fk_user_account_formula_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_audit_update_by ON formula IS 'User Account last updates Formula; Formula is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE reserved_formula_num ADD CONSTRAINT fk_user_account_reserved_formula_num_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_reserved_formula_num_audit_create_by ON reserved_formula_num IS 'User Account creates Reserved Formula Number; Reserved Formula Number is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_user_account_formula_version_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_audit_create_by ON formula_version IS 'User Account creates Formula Version; Formula Version is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_user_account_formula_version_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_audit_update_by ON formula_version IS 'User Account last updates Formula Version; Formula Version is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_version_editor ADD CONSTRAINT fk_user_account_formula_version_editor_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_editor_audit_create_by ON formula_version_editor IS 'User Account creates Formula Version Editor; Formula Version Editor is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_version_editor ADD CONSTRAINT fk_user_account_formula_version_editor_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_version_editor_audit_update_by ON formula_version_editor IS 'User Account last updates Formula Version Editor; Formula Version Editor is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE phase ADD CONSTRAINT fk_user_account_phase_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_phase_audit_create_by ON phase IS 'User Account creates Phase; Phase is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE phase ADD CONSTRAINT fk_user_account_phase_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_phase_audit_update_by ON phase IS 'User Account last updates Phase; Phase is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_line ADD CONSTRAINT fk_user_account_formula_line_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_line_audit_create_by ON formula_line IS 'User Account creates Formula Line; Formula Line is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_line ADD CONSTRAINT fk_user_account_formula_line_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_formula_line_audit_update_by ON formula_line IS 'User Account last updates Formula Line; Formula Line is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE raw_material ADD CONSTRAINT fk_user_account_raw_material_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_raw_material_audit_create_by ON raw_material IS 'User Account creates Raw Material; Raw Material is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE raw_material ADD CONSTRAINT fk_user_account_raw_material_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_raw_material_audit_update_by ON raw_material IS 'User Account last updates Raw Material; Raw Material is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE composition ADD CONSTRAINT fk_user_account_composition_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_composition_audit_create_by ON composition IS 'User Account creates Composition; Composition is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE composition ADD CONSTRAINT fk_user_account_composition_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_composition_audit_update_by ON composition IS 'User Account last updates Composition; Composition is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE ingredient ADD CONSTRAINT fk_user_account_ingredient_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_ingredient_audit_create_by ON ingredient IS 'User Account creates Ingredient; Ingredient is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE ingredient ADD CONSTRAINT fk_user_account_ingredient_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_ingredient_audit_update_by ON ingredient IS 'User Account last updates Ingredient; Ingredient is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE ingredient_limit ADD CONSTRAINT fk_user_account_ingredient_limit_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_ingredient_limit_audit_create_by ON ingredient_limit IS 'User Account creates Ingredient Limit; Ingredient Limit is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE ingredient_limit ADD CONSTRAINT fk_user_account_ingredient_limit_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_ingredient_limit_audit_update_by ON ingredient_limit IS 'User Account last updates Ingredient Limit; Ingredient Limit is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE limit_change ADD CONSTRAINT fk_user_account_limit_change_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_limit_change_audit_create_by ON limit_change IS 'User Account creates Limit Change; Limit Change is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE applied_limit ADD CONSTRAINT fk_user_account_applied_limit_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_applied_limit_audit_create_by ON applied_limit IS 'User Account creates Applied Limit; Applied Limit is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_user_account_deviation_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_deviation_audit_create_by ON deviation IS 'User Account creates Deviation; Deviation is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_user_account_deviation_audit_update_by FOREIGN KEY (audit_update_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_deviation_audit_update_by ON deviation IS 'User Account last updates Deviation; Deviation is last updated by User Account. Cardinality 1 : 0..n.';
ALTER TABLE warning_acknowledgement ADD CONSTRAINT fk_user_account_warning_acknowledgement_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_warning_acknowledgement_audit_create_by ON warning_acknowledgement IS 'User Account creates Warning Acknowledgement; Warning Acknowledgement is created by User Account. Cardinality 1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_user_account_version_event_audit_create_by FOREIGN KEY (audit_create_by_user_account_key) REFERENCES user_account (user_account_key) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_user_account_version_event_audit_create_by ON version_event IS 'User Account creates Version Event; Version Event is created by User Account. Cardinality 1 : 0..n.';

CREATE INDEX if1_user_account ON user_account (audit_create_by_user_account_key);
CREATE INDEX if2_user_account ON user_account (audit_update_by_user_account_key);
CREATE INDEX if1_formula ON formula (source_formula_version_key);
CREATE INDEX if2_formula ON formula (audit_create_by_user_account_key);
CREATE INDEX if3_formula ON formula (audit_update_by_user_account_key);
CREATE INDEX if1_reserved_formula_num ON reserved_formula_num (formula_key);
CREATE INDEX if2_reserved_formula_num ON reserved_formula_num (reserved_by_user_account_key);
CREATE INDEX if3_reserved_formula_num ON reserved_formula_num (audit_create_by_user_account_key);
CREATE INDEX if1_formula_version ON formula_version (formula_key);
CREATE INDEX if2_formula_version ON formula_version (source_formula_version_key);
CREATE INDEX if3_formula_version ON formula_version (author_user_account_key);
CREATE INDEX if4_formula_version ON formula_version (approved_by_user_account_key);
CREATE INDEX if5_formula_version ON formula_version (discarded_by_user_account_key);
CREATE INDEX if6_formula_version ON formula_version (audit_create_by_user_account_key);
CREATE INDEX if7_formula_version ON formula_version (audit_update_by_user_account_key);
CREATE INDEX if1_formula_version_editor ON formula_version_editor (formula_version_key);
CREATE INDEX if2_formula_version_editor ON formula_version_editor (user_account_key);
CREATE INDEX if3_formula_version_editor ON formula_version_editor (audit_create_by_user_account_key);
CREATE INDEX if4_formula_version_editor ON formula_version_editor (audit_update_by_user_account_key);
CREATE INDEX if1_phase ON phase (formula_version_key);
CREATE INDEX if2_phase ON phase (audit_create_by_user_account_key);
CREATE INDEX if3_phase ON phase (audit_update_by_user_account_key);
CREATE INDEX if1_formula_line ON formula_line (phase_key);
CREATE INDEX if2_formula_line ON formula_line (raw_material_key);
CREATE INDEX if3_formula_line ON formula_line (audit_create_by_user_account_key);
CREATE INDEX if4_formula_line ON formula_line (audit_update_by_user_account_key);
CREATE INDEX if1_raw_material ON raw_material (changed_by_user_account_key);
CREATE INDEX if2_raw_material ON raw_material (audit_create_by_user_account_key);
CREATE INDEX if3_raw_material ON raw_material (audit_update_by_user_account_key);
CREATE INDEX if1_composition ON composition (raw_material_key);
CREATE INDEX if2_composition ON composition (ingredient_key);
CREATE INDEX if3_composition ON composition (audit_create_by_user_account_key);
CREATE INDEX if4_composition ON composition (audit_update_by_user_account_key);
CREATE INDEX if1_ingredient ON ingredient (changed_by_user_account_key);
CREATE INDEX if2_ingredient ON ingredient (audit_create_by_user_account_key);
CREATE INDEX if3_ingredient ON ingredient (audit_update_by_user_account_key);
CREATE INDEX if1_ingredient_limit ON ingredient_limit (ingredient_key);
CREATE INDEX if2_ingredient_limit ON ingredient_limit (changed_by_user_account_key);
CREATE INDEX if3_ingredient_limit ON ingredient_limit (audit_create_by_user_account_key);
CREATE INDEX if4_ingredient_limit ON ingredient_limit (audit_update_by_user_account_key);
CREATE INDEX if1_limit_change ON limit_change (ingredient_key);
CREATE INDEX if2_limit_change ON limit_change (changed_by_user_account_key);
CREATE INDEX if3_limit_change ON limit_change (audit_create_by_user_account_key);
CREATE INDEX if1_applied_limit ON applied_limit (formula_version_key);
CREATE INDEX if2_applied_limit ON applied_limit (ingredient_key);
CREATE INDEX if3_applied_limit ON applied_limit (audit_create_by_user_account_key);
CREATE INDEX if1_deviation ON deviation (formula_version_key);
CREATE INDEX if2_deviation ON deviation (ingredient_key);
CREATE INDEX if3_deviation ON deviation (requested_by_user_account_key);
CREATE INDEX if4_deviation ON deviation (decided_by_user_account_key);
CREATE INDEX if5_deviation ON deviation (audit_create_by_user_account_key);
CREATE INDEX if6_deviation ON deviation (audit_update_by_user_account_key);
CREATE INDEX if1_warning_acknowledgement ON warning_acknowledgement (formula_version_key);
CREATE INDEX if2_warning_acknowledgement ON warning_acknowledgement (ingredient_key);
CREATE INDEX if3_warning_acknowledgement ON warning_acknowledgement (given_by_user_account_key);
CREATE INDEX if4_warning_acknowledgement ON warning_acknowledgement (audit_create_by_user_account_key);
CREATE INDEX if1_version_event ON version_event (formula_version_key);
CREATE INDEX if2_version_event ON version_event (ingredient_key);
CREATE INDEX if3_version_event ON version_event (related_formula_version_key);
CREATE INDEX if4_version_event ON version_event (performed_by_user_account_key);
CREATE INDEX if5_version_event ON version_event (previous_author_user_account_key);
CREATE INDEX if6_version_event ON version_event (audit_create_by_user_account_key);
"""

# The system user (core US-32): app.core.audit attributes jobs and new users to it.
SEED = """\
INSERT INTO user_account (user_account_key, subject_id, audit_create_by_user_account_key, audit_update_by_user_account_key) OVERRIDING SYSTEM VALUE VALUES (1, 'system', 1, 1);
SELECT setval(pg_get_serial_sequence('user_account', 'user_account_key'), 1);
"""


def upgrade() -> None:
    op.execute(SCHEMA)
    op.execute(SEED)


def downgrade() -> None:
    op.execute("DROP TABLE IF EXISTS version_event CASCADE")
    op.execute("DROP TABLE IF EXISTS warning_acknowledgement CASCADE")
    op.execute("DROP TABLE IF EXISTS deviation CASCADE")
    op.execute("DROP TABLE IF EXISTS applied_limit CASCADE")
    op.execute("DROP TABLE IF EXISTS limit_change CASCADE")
    op.execute("DROP TABLE IF EXISTS ingredient_limit CASCADE")
    op.execute("DROP TABLE IF EXISTS ingredient CASCADE")
    op.execute("DROP TABLE IF EXISTS composition CASCADE")
    op.execute("DROP TABLE IF EXISTS raw_material CASCADE")
    op.execute("DROP TABLE IF EXISTS formula_line CASCADE")
    op.execute("DROP TABLE IF EXISTS phase CASCADE")
    op.execute("DROP TABLE IF EXISTS formula_version_editor CASCADE")
    op.execute("DROP TABLE IF EXISTS formula_version CASCADE")
    op.execute("DROP TABLE IF EXISTS reserved_formula_num CASCADE")
    op.execute("DROP TABLE IF EXISTS formula CASCADE")
    op.execute("DROP TABLE IF EXISTS user_account CASCADE")
