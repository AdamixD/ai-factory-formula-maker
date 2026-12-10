"""The raw material catalogue (FR-30, FR-04; US-11 spec Q4 to Q9, research R3 to R8).

Every write ensures the caller's account first (US-10 Q2), locks the raw material's row before it
checks its usage (R5), and sets who changed it last and when (NFR-02). Refusals are `DomainError`s
with stable codes (R6).
"""

from __future__ import annotations

import uuid
from http import HTTPStatus
from typing import Annotated

from fastapi import Depends
from sqlalchemy.exc import DBAPIError

from app.accounts import repository as accounts
from app.accounts.models import UserAccount
from app.accounts.schemas import UserRef
from app.accounts.service import AccountService
from app.core.audit import AuditedSession
from app.core.problems import DomainError
from app.formulas.versions import version_name
from app.ingredients import repository as ingredients
from app.ingredients.models import Ingredient
from app.raw_materials import models, repository, schemas


def not_found() -> DomainError:
    return DomainError("raw-material-not-found", "No such raw material.", HTTPStatus.NOT_FOUND)


def ingredient_unknown() -> DomainError:
    return DomainError(
        "ingredient-unknown", "The ingredient is not in the dictionary; it may have been deleted."
    )


class RawMaterialService:
    def __init__(self, session: AuditedSession, accounts: Annotated[AccountService, Depends()]) -> None:
        self.session = session
        self.accounts = accounts

    # ------------------------------------------------------------------ reads

    def all(self) -> list[schemas.RawMaterialSummary]:
        rows = repository.all_raw_materials(self.session)
        compositions = repository.compositions_of(self.session, [row.raw_material_key for row in rows])
        used = repository.used_keys(self.session)
        return [
            schemas.RawMaterialSummary(
                id=row.raw_material_uid,
                raw_material_code=row.raw_material_code,
                trade_name=row.trade_name,
                inci_name=", ".join(
                    ingredient.inci_name for _, ingredient in compositions[row.raw_material_key]
                ),
                function_desc=row.function_desc,
                supplier_name=row.supplier_name,
                raw_material_status_code=schemas.RawMaterialStatus(row.raw_material_status_code),
                in_use=row.raw_material_key in used,
            )
            for row in rows
        ]

    def get(self, uid: uuid.UUID) -> schemas.RawMaterial:
        return self.detail(self.found(uid))

    # ------------------------------------------------------------------ writes

    def create(self, data: schemas.RawMaterialInput) -> schemas.RawMaterial:
        account = self.accounts.ensure(signed_in=False)
        ingredient = self.known_ingredient(data.ingredient_id)
        raw_material = models.RawMaterial(
            raw_material_code=repository.next_code(self.session),
            trade_name=data.trade_name,
            function_desc=data.function_desc,
            supplier_name=data.supplier_name,
            raw_material_status_code=schemas.RawMaterialStatus.ACTIVE,
        )
        self.touch(raw_material, account)
        self.session.add(raw_material)
        self.session.flush()
        repository.replace_composition(self.session, raw_material, ingredient)
        return self.finish(raw_material)

    def update(self, uid: uuid.UUID, data: schemas.RawMaterialInput) -> schemas.RawMaterial:
        account = self.accounts.ensure(signed_in=False)
        raw_material = self.found(uid, lock=True)
        ingredient = self.known_ingredient(data.ingredient_id)
        current = repository.compositions_of(self.session, [raw_material.raw_material_key])
        current_keys = {
            composition.ingredient_key for composition, _ in current[raw_material.raw_material_key]
        }
        if current_keys != {ingredient.ingredient_key}:
            if repository.in_use(self.session, raw_material.raw_material_key):
                raise DomainError(
                    "raw-material-composition-locked",
                    "A formula line uses the raw material, so its composition is fixed; add a new raw material (BR-22).",
                )
            repository.replace_composition(self.session, raw_material, ingredient)
        raw_material.trade_name = data.trade_name
        raw_material.function_desc = data.function_desc
        raw_material.supplier_name = data.supplier_name
        self.touch(raw_material, account)
        return self.finish(raw_material)

    def delete(self, uid: uuid.UUID) -> None:
        self.accounts.ensure(signed_in=False)
        raw_material = self.found(uid, lock=True)
        if repository.in_use(self.session, raw_material.raw_material_key):
            raise DomainError(
                "raw-material-in-use",
                "A formula line uses the raw material, so it cannot be deleted; mark it inactive (BR-14).",
            )
        repository.delete_raw_material(self.session, raw_material)
        self.session.commit()

    def set_status(self, uid: uuid.UUID, data: schemas.RawMaterialStatusInput) -> schemas.RawMaterial:
        """Any raw material, used or not; the status it already has changes nothing (Q8, R8)."""
        account = self.accounts.ensure(signed_in=False)
        raw_material = self.found(uid, lock=True)
        if raw_material.raw_material_status_code != data.raw_material_status_code:
            raw_material.raw_material_status_code = data.raw_material_status_code
            self.touch(raw_material, account)
        self.session.commit()
        return self.detail(raw_material)

    # ------------------------------------------------------------------ helpers

    def found(self, uid: uuid.UUID, *, lock: bool = False) -> models.RawMaterial:
        raw_material = repository.by_uid(self.session, uid, lock=lock)
        if raw_material is None:
            raise not_found()
        return raw_material

    def known_ingredient(self, uid: uuid.UUID) -> Ingredient:
        ingredient = repository.ingredient_by_uid(self.session, uid)
        if ingredient is None:
            raise ingredient_unknown()
        return ingredient

    def touch(self, raw_material: models.RawMaterial, account: UserAccount) -> None:
        raw_material.changed_by_user_account_key = account.user_account_key
        raw_material.last_change_ts = ingredients.now(self.session)

    def finish(self, raw_material: models.RawMaterial) -> schemas.RawMaterial:
        """Commit; an ingredient deleted meanwhile (its key lock lost to the deletion) is a 409 (R5).

        pg8000 raises a foreign key violation (SQLSTATE 23503) as `ProgrammingError`, not as
        `IntegrityError`, so the constraint is matched on any driver error and others are raised.
        """
        try:
            self.session.flush()
        except DBAPIError as exc:
            self.session.rollback()
            if "fk_ingredient_composition" in str(exc.orig):
                raise ingredient_unknown() from exc
            raise
        self.session.commit()
        return self.detail(raw_material)

    def detail(self, raw_material: models.RawMaterial) -> schemas.RawMaterial:
        compositions = repository.compositions_of(self.session, [raw_material.raw_material_key])
        usage: dict[uuid.UUID, schemas.RawMaterialUsage] = {}
        for row in repository.usage_of(self.session, raw_material.raw_material_key):
            name = version_name(row.version_seq_num, row.variant_letter_code, row.version_status_code)
            entry = usage.setdefault(
                row.formula_uid,
                schemas.RawMaterialUsage(
                    formula_id=row.formula_uid,
                    formula_num=row.formula_num,
                    formula_name=row.formula_name,
                    version_names=[name],
                ),
            )
            if name not in entry.version_names:
                entry.version_names.append(name)
        changer = raw_material.changed_by_user_account_key
        changed_by = accounts.by_keys(self.session, {changer}) if changer is not None else {}
        return schemas.RawMaterial(
            id=raw_material.raw_material_uid,
            raw_material_code=raw_material.raw_material_code,
            trade_name=raw_material.trade_name,
            function_desc=raw_material.function_desc,
            supplier_name=raw_material.supplier_name,
            raw_material_status_code=schemas.RawMaterialStatus(raw_material.raw_material_status_code),
            composition=[
                schemas.RawMaterialComposition(
                    ingredient_id=ingredient.ingredient_uid,
                    inci_name=ingredient.inci_name,
                    composition_share_pct=composition.composition_share_pct,
                )
                for composition, ingredient in compositions[raw_material.raw_material_key]
            ],
            changed_by=next((UserRef.from_row(row) for row in changed_by.values()), None),
            last_change_ts=raw_material.last_change_ts,
            used_in=list(usage.values()),
        )
