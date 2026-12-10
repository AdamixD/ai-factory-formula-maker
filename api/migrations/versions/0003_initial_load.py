"""The initial load of the catalogue and limits (FR-03; US-11, specs/094 research R1 to R3, R7).

The raw materials S-001…S-016 of SRC-03@v1 §Surowce, their 15 ingredients and the 32 limits of
SRC-03@v1 §Limity and SRC-02@v1 §5.1 (the procedure wins for internal limits), as the accepted
prototype's initial data without its invented records (spec Q2; research R2). Every loaded row and
each limit's change `saved` is signed by the System user at the transaction's time (Q3, Q10). The
texts keep the sources' Polish. Alembic runs a revision once, so later edits are never overwritten.

Also: the sequence of raw material codes, which never goes back (R3), and the comments of the four
`changed_by_user_account_key` columns as `docs/generated/schema.sql` words them since US-11 (R7).

Revision ID: 0003
Revises: 0002
"""

from collections.abc import Sequence
from decimal import Decimal

import sqlalchemy as sa
from alembic import op

revision: str = "0003"
down_revision: str | None = "0002"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

RAW_MATERIALS: list[tuple[str, str, str, str, str]] = [
    # code, trade name, ingredient (INCI), function, supplier: SRC-03@v1 §Surowce, no price (CR-002)
    ("S-001", "Woda demineralizowana", "Aqua", "rozpuszczalnik", "produkcja własna"),
    ("S-002", "Gliceryna 99,5%", "Glycerin", "humektant", "ChemPol"),
    ("S-003", "Glycerine Pharma", "Glycerin", "humektant", "Nordchem GmbH"),  # Glycerine → Glycerin (FR-03)
    ("S-004", "Niacinamide PC", "Niacinamide", "składnik aktywny", "Nordchem GmbH"),
    ("S-005", "HyaluronLow", "Sodium Hyaluronate", "humektant", "BioActiva"),
    ("S-006", "MCT Oil", "Caprylic/Capric Triglyceride", "emolient", "ChemPol"),
    ("S-007", "Lanette O", "Cetearyl Alcohol", "emulgator / zagęstnik", "ChemPol"),
    ("S-008", "GMS SE", "Glyceryl Stearate", "emulgator", "ChemPol"),
    ("S-009", "Masło shea rafinowane", "Butyrospermum Parkii Butter", "emolient", "AfriLipids"),
    ("S-010", "Vit E 70", "Tocopherol", "przeciwutleniacz", "Nordchem GmbH"),
    ("S-011", "PHENOXETOL-P", "Phenoxyethanol", "konserwant", "Nordchem GmbH"),
    ("S-012", "Sensiva SC 50", "Ethylhexylglycerin", "konserwant wspomagający", "Nordchem GmbH"),
    ("S-013", "Kwas salicylowy", "Salicylic Acid", "składnik aktywny", "ChemPol"),
    ("S-014", "Kompozycja Fresh Linen 22", "Parfum", "kompozycja zapachowa", "AromaLab"),
    ("S-015", "Keltrol CG", "Xanthan Gum", "zagęstnik", "ChemPol"),
    ("S-016", "Kwas cytrynowy 50%", "Citric Acid", "regulator pH", "ChemPol"),
]

INGREDIENTS: list[str] = list(dict.fromkeys(inci for _, _, inci, _, _ in RAW_MATERIALS))

Form = tuple[str, Decimal | None, str | None]  # limit form code, maximum share, text condition
Origin = tuple[str, str | None]  # source, verification date

NOT_RESTRICTED: Form = ("not_restricted", None, None)
PO_DECISION: Origin = ("decyzja PO 2026-12-03", None)
SHEET: Origin = ("wewnętrzny (arkusz limitów)", "2026-09-02")
PROCEDURE: Origin = ("PR-RD-04 pkt 5.1", "2026-06-15")


def number_form(value: str) -> Form:
    return ("number", Decimal(value), None)


def text_form(condition: str) -> Form:
    return ("text", None, condition)


# ingredient, kind, leave-on form, rinse-off form, origin: research R2 (prototype research R5)
LIMITS: list[tuple[str, str, Form, Form, Origin]] = [
    *[
        (inci, "legal", NOT_RESTRICTED, NOT_RESTRICTED, PO_DECISION)
        for inci in (
            "Aqua",
            "Caprylic/Capric Triglyceride",
            "Cetearyl Alcohol",
            "Glyceryl Stearate",
            "Butyrospermum Parkii Butter",
        )
    ],
    ("Glycerin", "internal", number_form("15.000"), number_form("20.000"), SHEET),
    ("Niacinamide", "internal", number_form("5.000"), number_form("5.000"), PROCEDURE),
    ("Sodium Hyaluronate", "internal", number_form("2.000"), number_form("2.000"), PROCEDURE),
    ("Tocopherol", "internal", number_form("1.000"), number_form("1.000"), SHEET),
    (
        "Phenoxyethanol",
        "legal",
        number_form("1.000"),
        number_form("1.000"),
        ("CosIng \u2013 zał. V", "2026-09-02"),
    ),
    ("Phenoxyethanol", "internal", number_form("0.800"), number_form("1.000"), PROCEDURE),
    (
        "Salicylic Acid",
        "legal",
        number_form("2.000"),
        number_form("3.000"),
        ("CosIng \u2013 zał. III", "2026-09-02"),
    ),
    ("Salicylic Acid", "internal", number_form("2.000"), number_form("3.000"), PROCEDURE),
    (
        "Parfum",
        "legal",
        text_form("wg IFRA"),
        text_form("wg IFRA"),
        ("certyfikat IFRA dostawcy", "2026-10-15"),
    ),
    ("Xanthan Gum", "internal", number_form("1.500"), number_form("1.500"), SHEET),
    ("Citric Acid", "internal", text_form("q.s. do pH 5,0\u20135,5"), text_form("q.s."), SHEET),
    # Ethylhexylglycerin: no limit (missing).
]

# The sources' en dashes are written as \u2013 (ruff RUF001); the strings equal the sources.

# Every statement is static SQL with bound values, so the offline SQL (`alembic upgrade --sql`,
# Squawk) is the same load; the System user is joined by its subject.
INSERT_INGREDIENT = sa.text(
    "INSERT INTO ingredient (inci_name, changed_by_user_account_key, last_change_ts, "
    "audit_create_by_user_account_key, audit_update_by_user_account_key) "
    "SELECT :inci, user_account_key, now(), user_account_key, user_account_key "
    "FROM user_account WHERE subject_id = 'system'"
)
INSERT_LIMIT = sa.text(
    "INSERT INTO ingredient_limit (ingredient_key, limit_kind_code, product_type_code, limit_form_code, "
    "max_share_pct, condition_desc, source_desc, verification_date, changed_by_user_account_key, "
    "last_change_ts, audit_create_by_user_account_key, audit_update_by_user_account_key) "
    "SELECT i.ingredient_key, :kind, :product_type, :form, CAST(:share AS numeric(6, 3)), "
    "CAST(:condition AS varchar), :source, CAST(:verified AS date), u.user_account_key, now(), "
    "u.user_account_key, u.user_account_key "
    "FROM ingredient i, user_account u WHERE i.inci_name = :inci AND u.subject_id = 'system'"
)
INSERT_LIMIT_CHANGE = sa.text(
    "INSERT INTO limit_change (ingredient_key, limit_kind_code, product_type_code, change_type_code, "
    "new_limit_form_code, new_max_share_pct, new_condition_desc, source_desc, verification_date, "
    "changed_by_user_account_key, change_ts, audit_create_by_user_account_key) "
    "SELECT i.ingredient_key, :kind, :product_type, 'saved', :form, CAST(:share AS numeric(6, 3)), "
    "CAST(:condition AS varchar), :source, CAST(:verified AS date), u.user_account_key, now(), "
    "u.user_account_key "
    "FROM ingredient i, user_account u WHERE i.inci_name = :inci AND u.subject_id = 'system'"
)
INSERT_RAW_MATERIAL = sa.text(
    "INSERT INTO raw_material (raw_material_code, trade_name, function_desc, supplier_name, "
    "raw_material_status_code, changed_by_user_account_key, last_change_ts, "
    "audit_create_by_user_account_key, audit_update_by_user_account_key) "
    "SELECT :code, :trade_name, :function, :supplier, 'active', user_account_key, now(), "
    "user_account_key, user_account_key FROM user_account WHERE subject_id = 'system'"
)
INSERT_COMPOSITION = sa.text(
    "INSERT INTO composition (raw_material_key, ingredient_key, composition_share_pct, "
    "audit_create_by_user_account_key, audit_update_by_user_account_key) "
    "SELECT r.raw_material_key, i.ingredient_key, 100, u.user_account_key, u.user_account_key "
    "FROM raw_material r, ingredient i, user_account u "
    "WHERE r.raw_material_code = :code AND i.inci_name = :inci AND u.subject_id = 'system'"
)
DELETE_RAW_MATERIAL = sa.text("DELETE FROM raw_material WHERE raw_material_code = :code")
DELETE_INGREDIENT = sa.text("DELETE FROM ingredient WHERE inci_name = :inci")

# The four comments as docs/generated/schema.sql words them since US-11 (research R7), and before.
COMMENTS_NOW = (
    "COMMENT ON COLUMN raw_material.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The senior technologist who last changed the raw material; the System user for the initial load.'",
    "COMMENT ON COLUMN ingredient.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The regulatory user who last changed the ingredient or its limits; the System user for the "
    "initial load.'",
    "COMMENT ON COLUMN ingredient_limit.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The regulatory user who last changed or verified the limit; the System user for the initial load.'",
    "COMMENT ON COLUMN limit_change.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The regulatory user who made the change; the System user for the initial load.'",
)
COMMENTS_BEFORE = (
    "COMMENT ON COLUMN raw_material.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The senior technologist who last changed the raw material; null after the initial load.'",
    "COMMENT ON COLUMN ingredient.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The regulatory user who last changed the ingredient or its limits; null after the initial load.'",
    "COMMENT ON COLUMN ingredient_limit.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The regulatory user who last changed or verified the limit; null after the initial load.'",
    "COMMENT ON COLUMN limit_change.changed_by_user_account_key IS 'Changed By User Account Key: "
    "The regulatory user who made the change; null for the initial load.'",
)


def upgrade() -> None:
    for inci in INGREDIENTS:
        op.execute(INSERT_INGREDIENT.bindparams(inci=inci))
    for inci, kind, leave_on, rinse_off, (source, verified) in LIMITS:
        for product_type, (form, share, condition) in (("leave_on", leave_on), ("rinse_off", rinse_off)):
            values = {
                "inci": inci,
                "kind": kind,
                "product_type": product_type,
                "form": form,
                "share": share,
                "condition": condition,
                "source": source,
                "verified": verified,
            }
            op.execute(INSERT_LIMIT.bindparams(**values))
            op.execute(INSERT_LIMIT_CHANGE.bindparams(**values))
    for code, trade_name, inci, function, supplier in RAW_MATERIALS:
        op.execute(
            INSERT_RAW_MATERIAL.bindparams(
                code=code, trade_name=trade_name, function=function, supplier=supplier
            )
        )
        op.execute(INSERT_COMPOSITION.bindparams(code=code, inci=inci))
    op.execute("CREATE SEQUENCE raw_material_code_seq START WITH 17")
    for comment in COMMENTS_NOW:
        op.execute(comment)


def downgrade() -> None:
    for comment in COMMENTS_BEFORE:
        op.execute(comment)
    op.execute("DROP SEQUENCE raw_material_code_seq")
    for code, *_ in RAW_MATERIALS:
        op.execute(DELETE_RAW_MATERIAL.bindparams(code=code))
    for inci in INGREDIENTS:
        op.execute(DELETE_INGREDIENT.bindparams(inci=inci))
