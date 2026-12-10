"""The initial load of the catalogue and limits (US-11 spec US1; FR-001, FR-002, SC-002).

A database of its own, migrated afresh: the shared test database is emptied before each endpoint
test. The expected values are research R2 of specs/094-raw-material-catalogue-backend.
"""

from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path
from typing import Any

import pytest
from alembic import command
from alembic.config import Config
from fastapi import FastAPI
from sqlalchemy import URL, Engine, create_engine, text

from tests.api_support import SENIOR_TECHNOLOGIST, Api
from tests.databases import throwaway_database

pytestmark = pytest.mark.db

API = Path(__file__).resolve().parents[1]

RAW_MATERIALS = [
    ("S-001", "Woda demineralizowana", "Aqua", "rozpuszczalnik", "produkcja własna"),
    ("S-002", "Gliceryna 99,5%", "Glycerin", "humektant", "ChemPol"),
    ("S-003", "Glycerine Pharma", "Glycerin", "humektant", "Nordchem GmbH"),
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

PO = ("decyzja PO 2026-12-03", None)
SHEET = ("wewnętrzny (arkusz limitów)", "2026-09-02")
PROCEDURE = ("PR-RD-04 pkt 5.1", "2026-06-15")
EN_DASH = chr(0x2013)  # the sources' en dash

# (ingredient, kind, product type) → (form, max share, condition, source, verification date)
LIMITS: dict[tuple[str, str, str], tuple[str, str | None, str | None, str, str | None]] = {}


def pair(
    inci: str,
    kind: str,
    leave_on: tuple[str, Any, Any],
    rinse_off: tuple[str, Any, Any],
    origin: tuple[str, str | None],
) -> None:
    LIMITS[(inci, kind, "leave_on")] = (*leave_on, *origin)
    LIMITS[(inci, kind, "rinse_off")] = (*rinse_off, *origin)


NR = ("not_restricted", None, None)
for _inci in (
    "Aqua",
    "Caprylic/Capric Triglyceride",
    "Cetearyl Alcohol",
    "Glyceryl Stearate",
    "Butyrospermum Parkii Butter",
):
    pair(_inci, "legal", NR, NR, PO)
pair("Glycerin", "internal", ("number", "15.000", None), ("number", "20.000", None), SHEET)
pair("Niacinamide", "internal", ("number", "5.000", None), ("number", "5.000", None), PROCEDURE)
pair("Sodium Hyaluronate", "internal", ("number", "2.000", None), ("number", "2.000", None), PROCEDURE)
pair("Tocopherol", "internal", ("number", "1.000", None), ("number", "1.000", None), SHEET)
pair(
    "Phenoxyethanol",
    "legal",
    ("number", "1.000", None),
    ("number", "1.000", None),
    (f"CosIng {EN_DASH} zał. V", "2026-09-02"),
)
pair("Phenoxyethanol", "internal", ("number", "0.800", None), ("number", "1.000", None), PROCEDURE)
pair(
    "Salicylic Acid",
    "legal",
    ("number", "2.000", None),
    ("number", "3.000", None),
    (f"CosIng {EN_DASH} zał. III", "2026-09-02"),
)
pair("Salicylic Acid", "internal", ("number", "2.000", None), ("number", "3.000", None), PROCEDURE)
pair(
    "Parfum",
    "legal",
    ("text", None, "wg IFRA"),
    ("text", None, "wg IFRA"),
    ("certyfikat IFRA dostawcy", "2026-10-15"),
)
pair("Xanthan Gum", "internal", ("number", "1.500", None), ("number", "1.500", None), SHEET)
pair("Citric Acid", "internal", ("text", None, f"q.s. do pH 5,0{EN_DASH}5,5"), ("text", None, "q.s."), SHEET)


def migrate(url: URL) -> None:
    config = Config(str(API / "alembic.ini"))
    config.attributes["url"] = url
    command.upgrade(config, "head")


@pytest.fixture(scope="module")
def loaded_url() -> Iterator[URL]:
    """A database migrated afresh to head, shared by this module's tests. Two of them write: one
    adds a raw material after the load's S-016, one changes S-001 and upgrades again; the others
    read only the loaded rows, which neither changes except S-001's status."""
    with throwaway_database() as url:
        migrate(url)
        yield url


@pytest.fixture
def engine(loaded_url: URL) -> Iterator[Engine]:
    found = create_engine(loaded_url)
    yield found
    found.dispose()


@pytest.fixture
def api(app: FastAPI, engine: Engine) -> Iterator[Api]:
    found = Api(app, engine)  # no reset: the loaded rows are what this module tests
    with found.client:
        yield found


def rows(engine: Engine, sql: str) -> list[dict[str, Any]]:
    with engine.connect() as connection:
        return [dict(row._mapping) for row in connection.execute(text(sql))]


def system_key(engine: Engine) -> int:
    return int(
        rows(engine, "SELECT user_account_key FROM user_account WHERE subject_id = 'system'")[0][
            "user_account_key"
        ]
    )


def test_the_load_holds_the_raw_materials_of_the_sheet_without_the_invented_ones(engine: Engine) -> None:
    found = rows(
        engine,
        "SELECT r.raw_material_code, r.trade_name, i.inci_name, r.function_desc, r.supplier_name, "
        "r.raw_material_status_code, c.composition_share_pct FROM raw_material r "
        "JOIN composition c USING (raw_material_key) JOIN ingredient i USING (ingredient_key) "
        "ORDER BY r.raw_material_code",
    )
    assert [
        (r["raw_material_code"], r["trade_name"], r["inci_name"], r["function_desc"], r["supplier_name"])
        for r in found
    ] == RAW_MATERIALS
    assert {r["raw_material_status_code"] for r in found} == {"active"}
    assert {str(r["composition_share_pct"]) for r in found} == {"100.000"}
    names = {r["inci_name"] for r in rows(engine, "SELECT inci_name FROM ingredient")}
    assert names == {inci for _, _, inci, _, _ in RAW_MATERIALS}
    assert len(names) == 15
    assert not names & {"Panthenol", "Allantoin", "Glycerine"}


def test_the_load_holds_the_limits_of_the_sheet_and_the_procedure(engine: Engine) -> None:
    found = rows(
        engine,
        "SELECT i.inci_name, l.limit_kind_code, l.product_type_code, l.limit_form_code, "
        "l.max_share_pct, l.condition_desc, l.source_desc, l.verification_date "
        "FROM ingredient_limit l JOIN ingredient i USING (ingredient_key)",
    )
    assert {
        (r["inci_name"], r["limit_kind_code"], r["product_type_code"]): (
            r["limit_form_code"],
            None if r["max_share_pct"] is None else str(r["max_share_pct"]),
            r["condition_desc"],
            r["source_desc"],
            None if r["verification_date"] is None else r["verification_date"].isoformat(),
        )
        for r in found
    } == LIMITS
    assert len(found) == 32


def test_every_loaded_limit_has_one_saved_change_with_no_previous_limit(engine: Engine) -> None:
    found = rows(
        engine,
        "SELECT i.inci_name, c.limit_kind_code, c.product_type_code, c.change_type_code, "
        "c.previous_limit_form_code, c.new_limit_form_code, c.new_max_share_pct, c.new_condition_desc, "
        "c.source_desc, c.verification_date FROM limit_change c JOIN ingredient i USING (ingredient_key)",
    )
    assert len(found) == 32
    assert {r["change_type_code"] for r in found} == {"saved"}
    assert {r["previous_limit_form_code"] for r in found} == {None}
    assert {
        (r["inci_name"], r["limit_kind_code"], r["product_type_code"]): (
            r["new_limit_form_code"],
            None if r["new_max_share_pct"] is None else str(r["new_max_share_pct"]),
            r["new_condition_desc"],
            r["source_desc"],
            None if r["verification_date"] is None else r["verification_date"].isoformat(),
        )
        for r in found
    } == LIMITS


SIGNERS = {
    "raw_material": (
        "SELECT DISTINCT changed_by_user_account_key AS c, audit_create_by_user_account_key AS a, "
        "audit_update_by_user_account_key AS u FROM raw_material"
    ),
    "ingredient": (
        "SELECT DISTINCT changed_by_user_account_key AS c, audit_create_by_user_account_key AS a, "
        "audit_update_by_user_account_key AS u FROM ingredient"
    ),
    "ingredient_limit": (
        "SELECT DISTINCT changed_by_user_account_key AS c, audit_create_by_user_account_key AS a, "
        "audit_update_by_user_account_key AS u FROM ingredient_limit"
    ),
}


def test_the_system_user_signs_every_loaded_row(engine: Engine) -> None:
    system = system_key(engine)
    for table, query in SIGNERS.items():
        assert rows(engine, query) == [{"c": system, "a": system, "u": system}], table
    signers = rows(
        engine,
        "SELECT DISTINCT changed_by_user_account_key AS c, audit_create_by_user_account_key AS a FROM limit_change",
    )
    assert signers == [{"c": system, "a": system}]
    assert rows(engine, "SELECT DISTINCT audit_create_by_user_account_key AS a FROM composition") == [
        {"a": system}
    ]


def test_the_api_shows_the_load_as_signed_by_system(api: Api) -> None:
    listed = api.call("GET", "/v1/raw-materials", roles=SENIOR_TECHNOLOGIST, subject="senior-1").json()
    assert [row["rawMaterialCode"] for row in listed] == [code for code, *_ in RAW_MATERIALS]
    assert not any(row["inUse"] for row in listed)
    s003 = next(row for row in listed if row["rawMaterialCode"] == "S-003")
    detail = api.call(
        "GET", f"/v1/raw-materials/{s003['id']}", roles=SENIOR_TECHNOLOGIST, subject="senior-1"
    ).json()
    assert detail["composition"][0]["inciName"] == "Glycerin"
    assert detail["composition"][0]["compositionSharePct"] == "100"
    assert detail["changedBy"]["userName"] == "System"
    assert detail["usedIn"] == []

    dictionary = api.call("GET", "/v1/ingredients").json()
    phenoxyethanol = next(row for row in dictionary if row["inciName"] == "Phenoxyethanol")
    assert phenoxyethanol["leaveOn"]["maxSharePct"] == "0.8"
    assert phenoxyethanol["leaveOn"]["limitKindCode"] == "internal"
    glycerin = next(row for row in dictionary if row["inciName"] == "Glycerin")
    assert glycerin["rawMaterialCount"] == 2
    ethylhexylglycerin = next(row for row in dictionary if row["inciName"] == "Ethylhexylglycerin")
    assert ethylhexylglycerin["leaveOn"]["appliedLimitStateCode"] == "missing"

    history = api.call("GET", f"/v1/ingredients/{glycerin['id']}/limit-changes").json()
    assert len(history) == 2
    assert {change["changedBy"]["userName"] for change in history} == {"System"}
    assert {change["previous"] is None for change in history} == {True}


def test_the_first_new_raw_material_gets_s017(api: Api, engine: Engine) -> None:
    glycerin = rows(engine, "SELECT ingredient_uid FROM ingredient WHERE inci_name = 'Glycerin'")[0][
        "ingredient_uid"
    ]
    body = {
        "tradeName": "Gliceryna roślinna",
        "functionDesc": "humektant",
        "supplierName": "ChemPol",
        "ingredientId": str(glycerin),
    }
    created = api.call("POST", "/v1/raw-materials", body, roles=SENIOR_TECHNOLOGIST, subject="senior-1")
    assert created.status_code == 201, created.text
    assert created.json()["rawMaterialCode"] == "S-017"


def test_an_upgrade_again_keeps_a_users_change(api: Api, engine: Engine, loaded_url: URL) -> None:
    listed = api.call("GET", "/v1/raw-materials", roles=SENIOR_TECHNOLOGIST, subject="senior-1").json()
    before = sorted(row["rawMaterialCode"] for row in listed)
    s001 = next(row for row in listed if row["rawMaterialCode"] == "S-001")
    changed = api.call(
        "PUT",
        f"/v1/raw-materials/{s001['id']}/status",
        {"rawMaterialStatusCode": "inactive"},
        roles=SENIOR_TECHNOLOGIST,
        subject="senior-1",
    )
    assert changed.status_code == 200, changed.text
    migrate(loaded_url)
    assert rows(
        engine, "SELECT raw_material_status_code FROM raw_material WHERE raw_material_code = 'S-001'"
    ) == [{"raw_material_status_code": "inactive"}]
    after = sorted(r["raw_material_code"] for r in rows(engine, "SELECT raw_material_code FROM raw_material"))
    assert after == before  # the load did not run again
