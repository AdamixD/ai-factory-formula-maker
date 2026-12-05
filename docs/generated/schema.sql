-- Generated from docs/data-model.md by scripts/data_model_ddl.py. Do not edit: change the model and regenerate.
-- Dialect: PostgreSQL 16. Logical names, meanings, data classes and rules are in COMMENT ON.
-- erwin Data Modeler: Reverse Engineer, model type Logical/Physical, database PostgreSQL, from this script.

CREATE TABLE user_account (
    id uuid NOT NULL,
    directory_id text NOT NULL,
    name text NOT NULL,
    created_at timestamp with time zone NOT NULL,
    signed_in_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_user_account PRIMARY KEY (id),
    CONSTRAINT uk_user_account_directory_id UNIQUE (directory_id),
    CONSTRAINT ck_user_account_name CHECK (char_length(name) BETWEEN 1 AND 200),
    CONSTRAINT ck_user_account_signed_in_at CHECK (signed_in_at >= created_at)
);
COMMENT ON TABLE user_account IS 'User Account: The record formula-maker keeps of a user of the company user directory: the directory''s identifier and the latest name, so that records name who acted after the person leaves; the roles stay in the directory.';
COMMENT ON COLUMN user_account.id IS 'ID: Identifier of the user account in formula-maker.';
COMMENT ON COLUMN user_account.directory_id IS 'Directory ID: Identifier of the user in the company user directory, from the sign-in. Class: personal.';
COMMENT ON COLUMN user_account.name IS 'Name: The user''s first and last name as the directory gave it at the latest sign-in, shown in records and on formula sheets. Class: personal.';
COMMENT ON COLUMN user_account.created_at IS 'Created At: When the user first signed in.';
COMMENT ON COLUMN user_account.signed_in_at IS 'Signed In At: When the user last signed in and the name was refreshed.';

CREATE TABLE formula (
    id uuid NOT NULL,
    number text NOT NULL,
    name text NOT NULL,
    status text NOT NULL,
    source_formula_version_id uuid,
    created_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_formula PRIMARY KEY (id),
    CONSTRAINT uk_formula_number UNIQUE (number),
    CONSTRAINT ck_formula_number CHECK (number ~ '^[A-ZĄĆĘŁŃÓŚŹŻ]{1,4}-[0-9]{1,4}$'),
    CONSTRAINT ck_formula_name CHECK (char_length(name) BETWEEN 1 AND 120),
    CONSTRAINT ck_formula_status_enum CHECK (status IN ('in_use', 'discarded'))
);
COMMENT ON TABLE formula IS 'Formula: A product''s quantitative composition in % w/w, identified by its number and name, with its versions.';
COMMENT ON COLUMN formula.id IS 'ID: Identifier of the formula.';
COMMENT ON COLUMN formula.number IS 'Number: The formula number a technologist gives, such as KN-07. Rule: never changes and never reused (BR-12).';
COMMENT ON COLUMN formula.name IS 'Name: Name of the formula, such as Krem nawilżający 50 ml.';
COMMENT ON COLUMN formula.status IS 'Status: Stage of the formula in its lifecycle. Rule: discarded when its only versions were discarded and none was approved (BR-26).';
COMMENT ON COLUMN formula.source_formula_version_id IS 'Source Formula Version ID: The version this formula was copied from; empty for a formula created new.';
COMMENT ON COLUMN formula.created_at IS 'Created At: When the formula was created or copied.';

CREATE TABLE reserved_formula_number (
    id uuid NOT NULL,
    formula_id uuid NOT NULL,
    reserved_by_user_account_id uuid NOT NULL,
    reserved_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_reserved_formula_number PRIMARY KEY (id),
    CONSTRAINT uk_reserved_formula_number_formula_id UNIQUE (formula_id)
);
COMMENT ON TABLE reserved_formula_number IS 'Reserved Formula Number: The number of a discarded formula, kept with who discarded it and when and with the formula''s record (its versions and their history); no new formula or copy may take it.';
COMMENT ON COLUMN reserved_formula_number.id IS 'ID: Identifier of the reservation.';
COMMENT ON COLUMN reserved_formula_number.formula_id IS 'Formula ID: The discarded formula whose number stays reserved. Rule: a formula with status discarded (BR-26).';
COMMENT ON COLUMN reserved_formula_number.reserved_by_user_account_id IS 'Reserved By User Account ID: The user who discarded the formula''s only version.';
COMMENT ON COLUMN reserved_formula_number.reserved_at IS 'Reserved At: When the formula was discarded and its number reserved.';

CREATE TABLE formula_version (
    id uuid NOT NULL,
    formula_id uuid NOT NULL,
    version_number integer NOT NULL,
    letter text NOT NULL,
    status text NOT NULL,
    product_type text NOT NULL,
    author_user_account_id uuid NOT NULL,
    approved_by_user_account_id uuid,
    approved_at timestamp with time zone,
    discarded_by_user_account_id uuid,
    discarded_at timestamp with time zone,
    source_formula_version_id uuid,
    created_at timestamp with time zone NOT NULL,
    changed_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_formula_version PRIMARY KEY (id),
    CONSTRAINT uk_formula_version_formula_id_version_number_letter UNIQUE (formula_id, version_number, letter),
    CONSTRAINT ck_formula_version_version_number CHECK (version_number >= 1),
    CONSTRAINT ck_formula_version_letter CHECK (letter ~ '^[A-Z]$'),
    CONSTRAINT ck_formula_version_status_enum CHECK (status IN ('draft', 'submitted', 'approved', 'superseded', 'not_selected', 'discarded')),
    CONSTRAINT ck_formula_version_product_type_enum CHECK (product_type IN ('leave-on', 'rinse-off')),
    CONSTRAINT ck_formula_version_approved_at CHECK (approved_at >= created_at),
    CONSTRAINT ck_formula_version_discarded_at CHECK (discarded_at >= created_at),
    CONSTRAINT ck_formula_version_changed_at CHECK (changed_at >= created_at)
);
COMMENT ON TABLE formula_version IS 'Formula Version: One numbered state of a formula (v1, v2, …) that goes through draft, submission and approval; until one is approved, the next version may exist as several variants, each a formula version of its own.';
COMMENT ON COLUMN formula_version.id IS 'ID: Identifier of the formula version.';
COMMENT ON COLUMN formula_version.formula_id IS 'Formula ID: The formula the version belongs to.';
COMMENT ON COLUMN formula_version.version_number IS 'Version Number: The version number, 1 for the first version. Rule: open variants of one number at a time, the number after the latest approved version (BR-10).';
COMMENT ON COLUMN formula_version.letter IS 'Letter: The variant letter, A for the first variant of a number; shown only while the variant is not approved. Rule: never reused within a version number (BR-10).';
COMMENT ON COLUMN formula_version.status IS 'Status: Stage of the version in its lifecycle. Rule: submitted only with a total of 100.00 % ±0.01 % (BR-01), at most one approved version per formula (GLOSSARY version in force; BR-11, BR-25, BR-26).';
COMMENT ON COLUMN formula_version.product_type IS 'Product Type: Whether the product is leave-on or rinse-off; it selects the limits. Rule: changed only on a draft (FR-27, BR-11).';
COMMENT ON COLUMN formula_version.author_user_account_id IS 'Author User Account ID: The technologist responsible for the version; changes when another technologist takes the draft over.';
COMMENT ON COLUMN formula_version.approved_by_user_account_id IS 'Approved By User Account ID: The reviewer who approved the version; empty until it is approved. Rule: a reviewer who never edited the version (BR-09).';
COMMENT ON COLUMN formula_version.approved_at IS 'Approved At: When the version was approved; empty until then.';
COMMENT ON COLUMN formula_version.discarded_by_user_account_id IS 'Discarded By User Account ID: The author who discarded the variant; empty unless it is discarded. Rule: only the author discards, only a draft (BR-26).';
COMMENT ON COLUMN formula_version.discarded_at IS 'Discarded At: When the variant was discarded; empty unless it is.';
COMMENT ON COLUMN formula_version.source_formula_version_id IS 'Source Formula Version ID: The version the variant was started from; empty for the first version of a new or copied formula. Rule: a version of the same formula (FR-32).';
COMMENT ON COLUMN formula_version.created_at IS 'Created At: When the version was created.';
COMMENT ON COLUMN formula_version.changed_at IS 'Changed At: When the composition, the product type or the state last changed.';

CREATE TABLE formula_version_editor (
    id uuid NOT NULL,
    formula_version_id uuid NOT NULL,
    user_account_id uuid NOT NULL,
    added_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_formula_version_editor PRIMARY KEY (id),
    CONSTRAINT uk_formula_version_editor_formula_version_id_user_account_id UNIQUE (formula_version_id, user_account_id)
);
COMMENT ON TABLE formula_version_editor IS 'Formula Version Editor: A user who edited a formula version: its author, every author before a take-over and everyone who changed its composition or product type.';
COMMENT ON COLUMN formula_version_editor.id IS 'ID: Identifier of the editor record.';
COMMENT ON COLUMN formula_version_editor.formula_version_id IS 'Formula Version ID: The version that was edited.';
COMMENT ON COLUMN formula_version_editor.user_account_id IS 'User Account ID: The user who edited it; never its approver (BR-09).';
COMMENT ON COLUMN formula_version_editor.added_at IS 'Added At: When the user first edited the version.';

CREATE TABLE phase (
    id uuid NOT NULL,
    formula_version_id uuid NOT NULL,
    letter text NOT NULL,
    description text NOT NULL,
    CONSTRAINT pk_phase PRIMARY KEY (id),
    CONSTRAINT uk_phase_formula_version_id_letter UNIQUE (formula_version_id, letter),
    CONSTRAINT ck_phase_letter_enum CHECK (letter IN ('A', 'B', 'C', 'D', 'E')),
    CONSTRAINT ck_phase_description CHECK (char_length(description) BETWEEN 0 AND 60)
);
COMMENT ON TABLE phase IS 'Phase: A group of raw materials prepared together, labelled A–E in order, with a description such as aqueous, oil or cool-down.';
COMMENT ON COLUMN phase.id IS 'ID: Identifier of the phase.';
COMMENT ON COLUMN phase.formula_version_id IS 'Formula Version ID: The version the phase belongs to.';
COMMENT ON COLUMN phase.letter IS 'Letter: The phase''s letter, which also gives its order. Rule: ordered by letter (BR-13).';
COMMENT ON COLUMN phase.description IS 'Description: What the phase is, such as wodna, olejowa or chłodzenia (cool-down).';

CREATE TABLE formula_line (
    id uuid NOT NULL,
    phase_id uuid NOT NULL,
    raw_material_id uuid NOT NULL,
    share numeric(6,3),
    qs boolean NOT NULL,
    position integer NOT NULL,
    CONSTRAINT pk_formula_line PRIMARY KEY (id),
    CONSTRAINT uk_formula_line_phase_id_raw_material_id UNIQUE (phase_id, raw_material_id),
    CONSTRAINT ck_formula_line_share CHECK (share > 0 AND share <= 100),
    CONSTRAINT ck_formula_line_position CHECK (position >= 1)
);
COMMENT ON TABLE formula_line IS 'Formula Line: One raw material in one phase of a formula version, with its share.';
COMMENT ON COLUMN formula_line.id IS 'ID: Identifier of the formula line.';
COMMENT ON COLUMN formula_line.phase_id IS 'Phase ID: The phase the line belongs to.';
COMMENT ON COLUMN formula_line.raw_material_id IS 'Raw Material ID: The raw material of the line. Rule: an active raw material when the line is added (FR-04, BR-14), at most once per phase (BR-24).';
COMMENT ON COLUMN formula_line.share IS 'Share: The line''s share of the product, in % w/w with three decimals; empty for the q.s. line, whose share is computed. Class: confidential. Rule: empty exactly when the line is q.s. (BR-02).';
COMMENT ON COLUMN formula_line.qs IS 'Qs: Whether the line is the water line whose share makes the total 100 %. Rule: at most one q.s. line per version, only for water (Aqua) (BR-02).';
COMMENT ON COLUMN formula_line.position IS 'Position: The place of the line in its phase, in the order its author gives (BR-24).';

CREATE TABLE raw_material (
    id uuid NOT NULL,
    code text NOT NULL,
    trade_name text NOT NULL,
    function text NOT NULL,
    supplier text NOT NULL,
    status text NOT NULL,
    changed_by_user_account_id uuid,
    changed_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_raw_material PRIMARY KEY (id),
    CONSTRAINT uk_raw_material_code UNIQUE (code),
    CONSTRAINT ck_raw_material_code CHECK (code ~ '^S-[0-9]{3,}$'),
    CONSTRAINT ck_raw_material_trade_name CHECK (char_length(trade_name) BETWEEN 1 AND 120),
    CONSTRAINT ck_raw_material_function CHECK (char_length(function) BETWEEN 1 AND 80),
    CONSTRAINT ck_raw_material_supplier CHECK (char_length(supplier) BETWEEN 1 AND 120),
    CONSTRAINT ck_raw_material_status_enum CHECK (status IN ('active', 'inactive'))
);
COMMENT ON TABLE raw_material IS 'Raw Material: A trade product from a supplier, identified by its code (such as S-002), with its composition of ingredients.';
COMMENT ON COLUMN raw_material.id IS 'ID: Identifier of the raw material.';
COMMENT ON COLUMN raw_material.code IS 'Code: The raw material''s code, such as S-002. Rule: assigned by the product and never given again.';
COMMENT ON COLUMN raw_material.trade_name IS 'Trade Name: The supplier''s trade name, such as Gliceryna 99,5%.';
COMMENT ON COLUMN raw_material.function IS 'Function: What the raw material does in a formula, such as humektant.';
COMMENT ON COLUMN raw_material.supplier IS 'Supplier: The company that supplies the raw material. Class: confidential.';
COMMENT ON COLUMN raw_material.status IS 'Status: Whether the raw material can be chosen for new formula lines. Rule: deleted only when used in no formula line (BR-14).';
COMMENT ON COLUMN raw_material.changed_by_user_account_id IS 'Changed By User Account ID: The senior technologist who last changed the raw material; empty after the initial load.';
COMMENT ON COLUMN raw_material.changed_at IS 'Changed At: When the raw material was last changed or loaded.';

CREATE TABLE composition (
    id uuid NOT NULL,
    raw_material_id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    composition_share numeric(6,3) NOT NULL,
    CONSTRAINT pk_composition PRIMARY KEY (id),
    CONSTRAINT uk_composition_raw_material_id_ingredient_id UNIQUE (raw_material_id, ingredient_id),
    CONSTRAINT ck_composition_composition_share CHECK (composition_share > 0 AND composition_share <= 100)
);
COMMENT ON TABLE composition IS 'Composition: The ingredients a raw material consists of, each with its composition share.';
COMMENT ON COLUMN composition.id IS 'ID: Identifier of the composition row.';
COMMENT ON COLUMN composition.raw_material_id IS 'Raw Material ID: The raw material. Rule: never changes once the raw material is used in a formula line (BR-22).';
COMMENT ON COLUMN composition.ingredient_id IS 'Ingredient ID: An ingredient the raw material consists of.';
COMMENT ON COLUMN composition.composition_share IS 'Composition Share: The mass fraction of the ingredient in the raw material, in %. Rule: one ingredient at 100 in the first release (BR-15).';

CREATE TABLE ingredient (
    id uuid NOT NULL,
    inci text NOT NULL,
    changed_by_user_account_id uuid,
    changed_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_ingredient PRIMARY KEY (id),
    CONSTRAINT uk_ingredient_inci UNIQUE (inci),
    CONSTRAINT ck_ingredient_inci CHECK (char_length(inci) BETWEEN 1 AND 120)
);
COMMENT ON TABLE ingredient IS 'Ingredient: A substance identified by its INCI name (International Nomenclature of Cosmetic Ingredients); limits belong to it.';
COMMENT ON COLUMN ingredient.id IS 'ID: Identifier of the ingredient.';
COMMENT ON COLUMN ingredient.inci IS 'Inci: The INCI name, such as Glycerin. Rule: unique ignoring case and surrounding spaces; renamed only while no raw material consists of it (BR-23).';
COMMENT ON COLUMN ingredient.changed_by_user_account_id IS 'Changed By User Account ID: The regulatory user who last changed the ingredient or its limits; empty after the initial load.';
COMMENT ON COLUMN ingredient.changed_at IS 'Changed At: When the ingredient or its limits last changed or were loaded.';

CREATE TABLE ingredient_limit (
    id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    kind text NOT NULL,
    product_type text NOT NULL,
    form text NOT NULL,
    value numeric(6,3),
    condition text,
    source text NOT NULL,
    verified_on date,
    changed_by_user_account_id uuid,
    changed_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_ingredient_limit PRIMARY KEY (id),
    CONSTRAINT uk_ingredient_limit_ingredient_id_kind_product_type UNIQUE (ingredient_id, kind, product_type),
    CONSTRAINT ck_ingredient_limit_kind_enum CHECK (kind IN ('legal', 'internal')),
    CONSTRAINT ck_ingredient_limit_product_type_enum CHECK (product_type IN ('leave-on', 'rinse-off')),
    CONSTRAINT ck_ingredient_limit_form_enum CHECK (form IN ('number', 'text', 'not-restricted')),
    CONSTRAINT ck_ingredient_limit_value CHECK (value > 0 AND value <= 100),
    CONSTRAINT ck_ingredient_limit_condition CHECK (char_length(condition) BETWEEN 1 AND 200),
    CONSTRAINT ck_ingredient_limit_source CHECK (char_length(source) BETWEEN 1 AND 200)
);
COMMENT ON TABLE ingredient_limit IS 'Ingredient Limit: The maximum concentration of an ingredient in % w/w for a product type: a number, a text condition or not restricted, with its source and the date regulatory verified it (empty until then).';
COMMENT ON COLUMN ingredient_limit.id IS 'ID: Identifier of the limit.';
COMMENT ON COLUMN ingredient_limit.ingredient_id IS 'Ingredient ID: The ingredient the limit applies to.';
COMMENT ON COLUMN ingredient_limit.kind IS 'Kind: Whether the limit is legal (no deviation possible) or internal.';
COMMENT ON COLUMN ingredient_limit.product_type IS 'Product Type: The product type the limit applies to.';
COMMENT ON COLUMN ingredient_limit.form IS 'Form: Whether the limit is a number, a text condition or not restricted.';
COMMENT ON COLUMN ingredient_limit.value IS 'Value: The maximum concentration in % w/w with three decimals. Rule: present exactly when the form is number.';
COMMENT ON COLUMN ingredient_limit.condition IS 'Condition: The text condition, such as wg IFRA. Rule: present exactly when the form is text.';
COMMENT ON COLUMN ingredient_limit.source IS 'Source: Where the limit comes from, such as CosIng – zał. V.';
COMMENT ON COLUMN ingredient_limit.verified_on IS 'Verified On: The day regulatory last verified the limit; empty until then. Rule: never in the future.';
COMMENT ON COLUMN ingredient_limit.changed_by_user_account_id IS 'Changed By User Account ID: The regulatory user who last changed or verified the limit; empty after the initial load.';
COMMENT ON COLUMN ingredient_limit.changed_at IS 'Changed At: When the limit was last changed, verified or loaded.';

CREATE TABLE limit_change (
    id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    kind text NOT NULL,
    product_type text NOT NULL,
    change_type text NOT NULL,
    previous_form text,
    previous_value numeric(6,3),
    previous_condition text,
    new_form text,
    new_value numeric(6,3),
    new_condition text,
    source text NOT NULL,
    verified_on date,
    changed_by_user_account_id uuid,
    changed_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_limit_change PRIMARY KEY (id),
    CONSTRAINT ck_limit_change_kind_enum CHECK (kind IN ('legal', 'internal')),
    CONSTRAINT ck_limit_change_product_type_enum CHECK (product_type IN ('leave-on', 'rinse-off')),
    CONSTRAINT ck_limit_change_change_type_enum CHECK (change_type IN ('saved', 'verified', 'removed')),
    CONSTRAINT ck_limit_change_previous_form_enum CHECK (previous_form IN ('number', 'text', 'not-restricted')),
    CONSTRAINT ck_limit_change_previous_value CHECK (previous_value > 0 AND previous_value <= 100),
    CONSTRAINT ck_limit_change_previous_condition CHECK (char_length(previous_condition) BETWEEN 1 AND 200),
    CONSTRAINT ck_limit_change_new_form_enum CHECK (new_form IN ('number', 'text', 'not-restricted')),
    CONSTRAINT ck_limit_change_new_value CHECK (new_value > 0 AND new_value <= 100),
    CONSTRAINT ck_limit_change_new_condition CHECK (char_length(new_condition) BETWEEN 1 AND 200),
    CONSTRAINT ck_limit_change_source CHECK (char_length(source) BETWEEN 1 AND 200)
);
COMMENT ON TABLE limit_change IS 'Limit Change: One recorded save, verification or removal of a limit, with the limit before and after, its source and verification date, who made it and when; the limit after it applies from that moment until the next change.';
COMMENT ON COLUMN limit_change.id IS 'ID: Identifier of the limit change.';
COMMENT ON COLUMN limit_change.ingredient_id IS 'Ingredient ID: The ingredient whose limit changed. Rule: written with every save, verification or removal of a limit and never changed (BR-27).';
COMMENT ON COLUMN limit_change.kind IS 'Kind: Whether the changed limit is the legal or the internal one.';
COMMENT ON COLUMN limit_change.product_type IS 'Product Type: The product type of the changed limit.';
COMMENT ON COLUMN limit_change.change_type IS 'Change Type: What regulatory did: saved a new or changed limit, verified it, or removed it.';
COMMENT ON COLUMN limit_change.previous_form IS 'Previous Form: The form of the limit before the change. Rule: empty when there was no limit before.';
COMMENT ON COLUMN limit_change.previous_value IS 'Previous Value: The numeric limit before the change, in % w/w. Rule: present exactly when previous_form is number.';
COMMENT ON COLUMN limit_change.previous_condition IS 'Previous Condition: The text condition before the change. Rule: present exactly when previous_form is text.';
COMMENT ON COLUMN limit_change.new_form IS 'New Form: The form of the limit after the change. Rule: empty exactly when the limit was removed.';
COMMENT ON COLUMN limit_change.new_value IS 'New Value: The numeric limit after the change, in % w/w. Rule: present exactly when new_form is number.';
COMMENT ON COLUMN limit_change.new_condition IS 'New Condition: The text condition after the change. Rule: present exactly when new_form is text.';
COMMENT ON COLUMN limit_change.source IS 'Source: The source of the limit after the change, or of the limit removed.';
COMMENT ON COLUMN limit_change.verified_on IS 'Verified On: The verification day of the limit after the change; empty when nobody has verified it.';
COMMENT ON COLUMN limit_change.changed_by_user_account_id IS 'Changed By User Account ID: The regulatory user who made the change; empty for the initial load.';
COMMENT ON COLUMN limit_change.changed_at IS 'Changed At: When the change was made; the limit after it applies from this moment.';

CREATE TABLE applied_limit (
    id uuid NOT NULL,
    formula_version_id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    state text NOT NULL,
    value numeric(6,3),
    value_kind text,
    legal_condition text,
    internal_condition text,
    CONSTRAINT pk_applied_limit PRIMARY KEY (id),
    CONSTRAINT uk_applied_limit_formula_version_id_ingredient_id UNIQUE (formula_version_id, ingredient_id),
    CONSTRAINT ck_applied_limit_state_enum CHECK (state IN ('missing', 'not-restricted', 'number', 'text')),
    CONSTRAINT ck_applied_limit_value CHECK (value > 0 AND value <= 100),
    CONSTRAINT ck_applied_limit_value_kind_enum CHECK (value_kind IN ('legal', 'internal')),
    CONSTRAINT ck_applied_limit_legal_condition CHECK (char_length(legal_condition) BETWEEN 1 AND 200),
    CONSTRAINT ck_applied_limit_internal_condition CHECK (char_length(internal_condition) BETWEEN 1 AND 200)
);
COMMENT ON TABLE applied_limit IS 'Applied Limit: The effective limit of an ingredient recorded with a formula version when it is approved.';
COMMENT ON COLUMN applied_limit.id IS 'ID: Identifier of the applied limit.';
COMMENT ON COLUMN applied_limit.formula_version_id IS 'Formula Version ID: The approved version. Rule: recorded at approval and never changed (BR-11, BR-16).';
COMMENT ON COLUMN applied_limit.ingredient_id IS 'Ingredient ID: An ingredient of the version.';
COMMENT ON COLUMN applied_limit.state IS 'State: What the effective limit was at approval: missing, not restricted, a number or only text conditions.';
COMMENT ON COLUMN applied_limit.value IS 'Value: The effective numeric limit applied, in % w/w. Rule: present exactly when the state is number.';
COMMENT ON COLUMN applied_limit.value_kind IS 'Value Kind: Whether the numeric limit applied was the legal or the internal one. Rule: present exactly when the state is number.';
COMMENT ON COLUMN applied_limit.legal_condition IS 'Legal Condition: The legal text condition the approver acknowledged, if any.';
COMMENT ON COLUMN applied_limit.internal_condition IS 'Internal Condition: The internal text condition the approver acknowledged, if any.';

CREATE TABLE deviation (
    id uuid NOT NULL,
    formula_version_id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    status text NOT NULL,
    ingredient_total numeric(6,3) NOT NULL,
    justification text NOT NULL,
    requested_by_user_account_id uuid NOT NULL,
    requested_at timestamp with time zone NOT NULL,
    decided_by_user_account_id uuid,
    decided_at timestamp with time zone,
    decision_comment text,
    CONSTRAINT pk_deviation PRIMARY KEY (id),
    CONSTRAINT ck_deviation_status_enum CHECK (status IN ('requested', 'accepted', 'rejected', 'lapsed', 'expired')),
    CONSTRAINT ck_deviation_ingredient_total CHECK (ingredient_total >= 0),
    CONSTRAINT ck_deviation_justification CHECK (char_length(justification) BETWEEN 1 AND 500),
    CONSTRAINT ck_deviation_decided_at CHECK (decided_at >= requested_at),
    CONSTRAINT ck_deviation_decision_comment CHECK (char_length(decision_comment) BETWEEN 1 AND 500)
);
COMMENT ON TABLE deviation IS 'Deviation: Written consent of the head of R&D for one formula version to exceed an internal limit of one ingredient; never possible for a legal limit.';
COMMENT ON COLUMN deviation.id IS 'ID: Identifier of the deviation request.';
COMMENT ON COLUMN deviation.formula_version_id IS 'Formula Version ID: The version the deviation is requested for. Rule: deleted with the composition when its variant is discarded (BR-26).';
COMMENT ON COLUMN deviation.ingredient_id IS 'Ingredient ID: The ingredient over its internal limit. Rule: one request waiting per version and ingredient; only over an internal limit, never a legal one (BR-06, BR-07).';
COMMENT ON COLUMN deviation.status IS 'Status: Stage of the deviation in its lifecycle. Rule: lapses when the ingredient total rises above ingredient_total (BR-07); expires when its variant is not selected (BR-25).';
COMMENT ON COLUMN deviation.ingredient_total IS 'Ingredient Total: The ingredient total of the version when requested, then when accepted, in % w/w. Class: confidential.';
COMMENT ON COLUMN deviation.justification IS 'Justification: Why the author asks for the deviation.';
COMMENT ON COLUMN deviation.requested_by_user_account_id IS 'Requested By User Account ID: The author who requested the deviation.';
COMMENT ON COLUMN deviation.requested_at IS 'Requested At: When the deviation was requested.';
COMMENT ON COLUMN deviation.decided_by_user_account_id IS 'Decided By User Account ID: The head of R&D who accepted or rejected it; empty until decided. Rule: a head of R&D who never edited the version (BR-09).';
COMMENT ON COLUMN deviation.decided_at IS 'Decided At: When it was accepted or rejected; empty until then.';
COMMENT ON COLUMN deviation.decision_comment IS 'Decision Comment: The head of R&D''s comment on the decision. Rule: required for a rejection.';

CREATE TABLE warning_acknowledgement (
    id uuid NOT NULL,
    formula_version_id uuid NOT NULL,
    ingredient_id uuid NOT NULL,
    given_by_user_account_id uuid NOT NULL,
    given_at timestamp with time zone NOT NULL,
    CONSTRAINT pk_warning_acknowledgement PRIMARY KEY (id),
    CONSTRAINT uk_warning_acknowledgement_formula_version_id_ingredient_id UNIQUE (formula_version_id, ingredient_id)
);
COMMENT ON TABLE warning_acknowledgement IS 'Warning Acknowledgement: The approver''s record of having checked an ingredient that has a missing limit or a text condition for the product type.';
COMMENT ON COLUMN warning_acknowledgement.id IS 'ID: Identifier of the acknowledgement.';
COMMENT ON COLUMN warning_acknowledgement.formula_version_id IS 'Formula Version ID: The version being approved.';
COMMENT ON COLUMN warning_acknowledgement.ingredient_id IS 'Ingredient ID: The ingredient the approver checked. Rule: an ingredient with a missing limit or a text condition for the version''s product type (BR-08).';
COMMENT ON COLUMN warning_acknowledgement.given_by_user_account_id IS 'Given By User Account ID: The approver who acknowledged the warning.';
COMMENT ON COLUMN warning_acknowledgement.given_at IS 'Given At: When the warning was acknowledged.';

CREATE TABLE version_event (
    id uuid NOT NULL,
    formula_version_id uuid NOT NULL,
    type text NOT NULL,
    performed_by_user_account_id uuid NOT NULL,
    occurred_at timestamp with time zone NOT NULL,
    comment text,
    ingredient_id uuid,
    ingredient_total numeric(6,3),
    related_formula_version_id uuid,
    previous_author_user_account_id uuid,
    CONSTRAINT pk_version_event PRIMARY KEY (id),
    CONSTRAINT ck_version_event_type_enum CHECK (type IN ('created', 'copied', 'submitted', 'withdrawn', 'returned', 'deviation-requested', 'deviation-accepted', 'deviation-rejected', 'deviation-expired', 'approved', 'superseded', 'not-selected', 'taken-over', 'discarded')),
    CONSTRAINT ck_version_event_comment CHECK (char_length(comment) BETWEEN 1 AND 500),
    CONSTRAINT ck_version_event_ingredient_total CHECK (ingredient_total >= 0)
);
COMMENT ON TABLE version_event IS 'Version Event: One recorded step in the life of a formula version – its creation or copy, submission, withdrawal, return, a deviation request, decision or expiry, approval, being superseded, not being selected, a take-over or a discard – with who did it and when.';
COMMENT ON COLUMN version_event.id IS 'ID: Identifier of the event.';
COMMENT ON COLUMN version_event.formula_version_id IS 'Formula Version ID: The version the event happened to.';
COMMENT ON COLUMN version_event.type IS 'Type: What happened.';
COMMENT ON COLUMN version_event.performed_by_user_account_id IS 'Performed By User Account ID: The user who did it; for superseded, not-selected and deviation-expired, the reviewer whose approval caused it.';
COMMENT ON COLUMN version_event.occurred_at IS 'Occurred At: When it happened.';
COMMENT ON COLUMN version_event.comment IS 'Comment: The return comment, the rejection comment or the deviation''s justification.';
COMMENT ON COLUMN version_event.ingredient_id IS 'Ingredient ID: The ingredient of a deviation event.';
COMMENT ON COLUMN version_event.ingredient_total IS 'Ingredient Total: The ingredient total a deviation was requested or accepted for, in % w/w. Class: confidential.';
COMMENT ON COLUMN version_event.related_formula_version_id IS 'Related Formula Version ID: The version a variant was started or copied from (created, copied), the variant approved instead (not-selected) or the version that superseded it (superseded).';
COMMENT ON COLUMN version_event.previous_author_user_account_id IS 'Previous Author User Account ID: The author before a take-over, who stays among the editors.';

ALTER TABLE formula ADD CONSTRAINT fk_formula_formula_version_source FOREIGN KEY (source_formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_formula_version_source ON formula IS 'Formula Version is the source of Formula; Formula is copied from Formula Version. Cardinality 0..1 : 0..n.';
ALTER TABLE reserved_formula_number ADD CONSTRAINT fk_reserved_formula_number_formula FOREIGN KEY (formula_id) REFERENCES formula (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_reserved_formula_number_formula ON reserved_formula_number IS 'Formula is kept by (once discarded) Reserved Formula Number; Reserved Formula Number keeps the record of Formula. Cardinality 1 : 0..n.';
ALTER TABLE reserved_formula_number ADD CONSTRAINT fk_reserved_formula_number_user_account_reserved_by FOREIGN KEY (reserved_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_reserved_formula_number_user_account_reserved_by ON reserved_formula_number IS 'User Account reserves (by discarding the formula) Reserved Formula Number; Reserved Formula Number is reserved by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_formula_version_formula FOREIGN KEY (formula_id) REFERENCES formula (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_formula ON formula_version IS 'Formula has Formula Version; Formula Version belongs to Formula. Cardinality 1 : 1..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_formula_version_user_account_author FOREIGN KEY (author_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_user_account_author ON formula_version IS 'User Account authors Formula Version; Formula Version is authored by User Account. Cardinality 1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_formula_version_user_account_approved_by FOREIGN KEY (approved_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_user_account_approved_by ON formula_version IS 'User Account approves Formula Version; Formula Version is approved by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_formula_version_user_account_discarded_by FOREIGN KEY (discarded_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_user_account_discarded_by ON formula_version IS 'User Account discards Formula Version; Formula Version is discarded by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE formula_version ADD CONSTRAINT fk_formula_version_formula_version_source FOREIGN KEY (source_formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_formula_version_source ON formula_version IS 'Formula Version is the source of Formula Version; Formula Version is started from (a variant) Formula Version. Cardinality 0..1 : 0..n.';
ALTER TABLE formula_version_editor ADD CONSTRAINT fk_formula_version_editor_formula_version FOREIGN KEY (formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_editor_formula_version ON formula_version_editor IS 'Formula Version is edited by Formula Version Editor; Formula Version Editor edits Formula Version. Cardinality 1 : 1..n.';
ALTER TABLE formula_version_editor ADD CONSTRAINT fk_formula_version_editor_user_account FOREIGN KEY (user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_version_editor_user_account ON formula_version_editor IS 'User Account edits Formula Version Editor; Formula Version Editor is the edit of User Account. Cardinality 1 : 0..n.';
ALTER TABLE phase ADD CONSTRAINT fk_phase_formula_version FOREIGN KEY (formula_version_id) REFERENCES formula_version (id) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_phase_formula_version ON phase IS 'Formula Version is divided into Phase; Phase belongs to Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE formula_line ADD CONSTRAINT fk_formula_line_phase FOREIGN KEY (phase_id) REFERENCES phase (id) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_formula_line_phase ON formula_line IS 'Phase contains Formula Line; Formula Line belongs to Phase. Cardinality 1 : 0..n.';
ALTER TABLE formula_line ADD CONSTRAINT fk_formula_line_raw_material FOREIGN KEY (raw_material_id) REFERENCES raw_material (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_formula_line_raw_material ON formula_line IS 'Raw Material is used in Formula Line; Formula Line uses Raw Material. Cardinality 1 : 0..n.';
ALTER TABLE raw_material ADD CONSTRAINT fk_raw_material_user_account_changed_by FOREIGN KEY (changed_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_raw_material_user_account_changed_by ON raw_material IS 'User Account last changed Raw Material; Raw Material was last changed by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE composition ADD CONSTRAINT fk_composition_raw_material FOREIGN KEY (raw_material_id) REFERENCES raw_material (id) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_composition_raw_material ON composition IS 'Raw Material consists of Composition; Composition is part of Raw Material. Cardinality 1 : 1..n.';
ALTER TABLE composition ADD CONSTRAINT fk_composition_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_composition_ingredient ON composition IS 'Ingredient is part of Composition; Composition consists of Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE ingredient ADD CONSTRAINT fk_ingredient_user_account_changed_by FOREIGN KEY (changed_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_ingredient_user_account_changed_by ON ingredient IS 'User Account last changed Ingredient; Ingredient was last changed by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE ingredient_limit ADD CONSTRAINT fk_ingredient_limit_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_ingredient_limit_ingredient ON ingredient_limit IS 'Ingredient has Ingredient Limit; Ingredient Limit applies to Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE ingredient_limit ADD CONSTRAINT fk_ingredient_limit_user_account_changed_by FOREIGN KEY (changed_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_ingredient_limit_user_account_changed_by ON ingredient_limit IS 'User Account last changed Ingredient Limit; Ingredient Limit was last changed by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE limit_change ADD CONSTRAINT fk_limit_change_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE CASCADE;
COMMENT ON CONSTRAINT fk_limit_change_ingredient ON limit_change IS 'Ingredient has the history of Limit Change; Limit Change is a change of a limit of Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE limit_change ADD CONSTRAINT fk_limit_change_user_account_changed_by FOREIGN KEY (changed_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_limit_change_user_account_changed_by ON limit_change IS 'User Account makes Limit Change; Limit Change is made by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE applied_limit ADD CONSTRAINT fk_applied_limit_formula_version FOREIGN KEY (formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_applied_limit_formula_version ON applied_limit IS 'Formula Version records Applied Limit; Applied Limit is recorded with Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE applied_limit ADD CONSTRAINT fk_applied_limit_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_applied_limit_ingredient ON applied_limit IS 'Ingredient is subject of Applied Limit; Applied Limit concerns Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_deviation_formula_version FOREIGN KEY (formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_deviation_formula_version ON deviation IS 'Formula Version has Deviation; Deviation is granted for Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_deviation_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_deviation_ingredient ON deviation IS 'Ingredient is subject of Deviation; Deviation concerns Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_deviation_user_account_requested_by FOREIGN KEY (requested_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_deviation_user_account_requested_by ON deviation IS 'User Account requests Deviation; Deviation is requested by User Account. Cardinality 1 : 0..n.';
ALTER TABLE deviation ADD CONSTRAINT fk_deviation_user_account_decided_by FOREIGN KEY (decided_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_deviation_user_account_decided_by ON deviation IS 'User Account decides Deviation; Deviation is decided by User Account. Cardinality 0..1 : 0..n.';
ALTER TABLE warning_acknowledgement ADD CONSTRAINT fk_warning_acknowledgement_formula_version FOREIGN KEY (formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_warning_acknowledgement_formula_version ON warning_acknowledgement IS 'Formula Version has Warning Acknowledgement; Warning Acknowledgement is given for Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE warning_acknowledgement ADD CONSTRAINT fk_warning_acknowledgement_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_warning_acknowledgement_ingredient ON warning_acknowledgement IS 'Ingredient is subject of Warning Acknowledgement; Warning Acknowledgement concerns Ingredient. Cardinality 1 : 0..n.';
ALTER TABLE warning_acknowledgement ADD CONSTRAINT fk_warning_acknowledgement_user_account_given_by FOREIGN KEY (given_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_warning_acknowledgement_user_account_given_by ON warning_acknowledgement IS 'User Account gives Warning Acknowledgement; Warning Acknowledgement is given by User Account. Cardinality 1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_version_event_formula_version FOREIGN KEY (formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_version_event_formula_version ON version_event IS 'Formula Version records Version Event; Version Event is recorded with Formula Version. Cardinality 1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_version_event_user_account_performed_by FOREIGN KEY (performed_by_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_version_event_user_account_performed_by ON version_event IS 'User Account performs Version Event; Version Event is performed by User Account. Cardinality 1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_version_event_ingredient FOREIGN KEY (ingredient_id) REFERENCES ingredient (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_version_event_ingredient ON version_event IS 'Ingredient is subject of Version Event; Version Event concerns Ingredient. Cardinality 0..1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_version_event_formula_version_related FOREIGN KEY (related_formula_version_id) REFERENCES formula_version (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_version_event_formula_version_related ON version_event IS 'Formula Version is referred to by Version Event; Version Event refers to Formula Version. Cardinality 0..1 : 0..n.';
ALTER TABLE version_event ADD CONSTRAINT fk_version_event_user_account_previous_author FOREIGN KEY (previous_author_user_account_id) REFERENCES user_account (id) ON DELETE RESTRICT;
COMMENT ON CONSTRAINT fk_version_event_user_account_previous_author ON version_event IS 'User Account is replaced as author in Version Event; Version Event replaces the author User Account. Cardinality 0..1 : 0..n.';
