"""The ingredient dictionary, its limits and their history (FR-28, FR-37, FR-39; spec Q3 to Q8).

Every write ensures the caller's account first (spec Q2), serialises the changes of one ingredient
by locking its row, records each save, verification and removal of a limit as a limit change
(BR-27) and sets who changed the ingredient last and when (Q8). Refusals are `DomainError`s with
stable codes (research R11).
"""

from __future__ import annotations

import datetime
import uuid
from dataclasses import dataclass
from decimal import Decimal
from http import HTTPStatus
from typing import Annotated

from fastapi import Depends
from sqlalchemy.exc import IntegrityError

from app.accounts import repository as accounts
from app.accounts.models import UserAccount
from app.accounts.schemas import UserRef
from app.accounts.service import AccountService
from app.common.types import company_today
from app.compliance.service import ComplianceService
from app.core.audit import AuditedSession
from app.core.problems import DomainError
from app.ingredients import models, repository, schemas
from app.ingredients.limits import (
    LimitLike,
    ProductType,
    effective_limit,
    limit_order,
    oldest_verification,
    to_verify,
)


@dataclass(frozen=True)
class PreviewedLimit:
    """A limit as it would be after the previewed change (implements `LimitLike`)."""

    limit_kind_code: str
    product_type_code: str
    limit_form_code: str
    max_share_pct: Decimal | None
    condition_desc: str | None


def not_found() -> DomainError:
    return DomainError("ingredient-not-found", "No such ingredient.", HTTPStatus.NOT_FOUND)


def name_taken() -> DomainError:
    return DomainError("ingredient-name-taken", "Another ingredient has this INCI name.")


def form_of(limit: LimitLike) -> schemas.LimitForm:
    return schemas.LimitForm(
        limit_form_code=schemas.LimitFormType(limit.limit_form_code),
        max_share_pct=limit.max_share_pct,
        condition_desc=limit.condition_desc,
    )


class IngredientService:
    def __init__(self, session: AuditedSession, accounts: Annotated[AccountService, Depends()]) -> None:
        self.session = session
        self.accounts = accounts

    # ------------------------------------------------------------------ reads

    def all(self) -> list[schemas.IngredientSummary]:
        ingredients = repository.all_ingredients(self.session)
        limits: dict[int, list[models.IngredientLimit]] = {i.ingredient_key: [] for i in ingredients}
        for limit in repository.limits_of(self.session, list(limits)):
            limits[limit.ingredient_key].append(limit)
        counts = repository.raw_material_counts(self.session)
        return [
            schemas.IngredientSummary(
                id=ingredient.ingredient_uid,
                inci_name=ingredient.inci_name,
                leave_on=schemas.EffectiveLimit.of(
                    effective_limit(limits[ingredient.ingredient_key], ProductType.LEAVE_ON)
                ),
                rinse_off=schemas.EffectiveLimit.of(
                    effective_limit(limits[ingredient.ingredient_key], ProductType.RINSE_OFF)
                ),
                verification_date=oldest_verification(limits[ingredient.ingredient_key]),
                to_verify=to_verify(limits[ingredient.ingredient_key]),
                raw_material_count=counts.get(ingredient.ingredient_key, 0),
            )
            for ingredient in ingredients
        ]

    def get(self, uid: uuid.UUID) -> schemas.Ingredient:
        return self.detail(self.found(uid))

    def changes(self, uid: uuid.UUID) -> list[schemas.LimitChange]:
        ingredient = self.found(uid)
        rows = repository.changes_of(self.session, ingredient.ingredient_key)
        users = self.users({row.changed_by_user_account_key for row in rows})
        return [
            schemas.LimitChange(
                id=row.limit_change_uid,
                limit_kind_code=schemas.LimitKind(row.limit_kind_code),
                product_type_code=schemas.ProductType(row.product_type_code),
                change_type_code=row.change_type_code,  # type: ignore[arg-type]
                previous=self.change_form(
                    row.previous_limit_form_code, row.previous_max_share_pct, row.previous_condition_desc
                ),
                new=self.change_form(row.new_limit_form_code, row.new_max_share_pct, row.new_condition_desc),
                source_desc=row.source_desc,
                verification_date=row.verification_date,
                changed_by=users.get(row.changed_by_user_account_key),
                change_ts=row.change_ts,
            )
            for row in rows
        ]

    def preview(
        self,
        uid: uuid.UUID,
        kind: schemas.LimitKind,
        product_type: schemas.ProductType,
        form: schemas.LimitForm,
    ) -> list[schemas.AffectedVersion]:
        """The versions in force the previewed limit would flag; saves nothing (FR-37, Q4)."""
        ingredient = self.found(uid)
        others = [
            limit
            for limit in repository.limits_of(self.session, [ingredient.ingredient_key])
            if (limit.limit_kind_code, limit.product_type_code) != (kind, product_type)
        ]
        previewed = PreviewedLimit(
            kind, product_type, form.limit_form_code, form.max_share_pct, form.condition_desc
        )
        affected = ComplianceService(self.session).affected_by(
            ingredient.ingredient_key, product_type, [*others, previewed]
        )
        return [
            schemas.AffectedVersion(
                formula_id=version.formula_uid,
                formula_num=version.formula_num,
                version_seq_num=version.version_seq_num,
            )
            for version in affected
        ]

    # ------------------------------------------------------------------ the dictionary

    def create(self, data: schemas.IngredientInput) -> schemas.Ingredient:
        account = self.accounts.ensure(signed_in=False)
        repository.lock_name(self.session, data.inci_name)
        if repository.name_taken(self.session, data.inci_name):
            raise name_taken()
        ingredient = models.Ingredient(
            inci_name=data.inci_name,
            changed_by_user_account_key=account.user_account_key,
            last_change_ts=repository.now(self.session),
        )
        self.session.add(ingredient)
        self.flush_name(ingredient)
        self.session.commit()
        return self.detail(ingredient)

    def rename(self, uid: uuid.UUID, data: schemas.IngredientInput) -> schemas.Ingredient:
        account = self.accounts.ensure(signed_in=False)
        ingredient = self.found(uid, lock=True)
        self.refuse_in_use(ingredient)
        repository.lock_name(self.session, data.inci_name)
        if repository.name_taken(self.session, data.inci_name, other_than=ingredient.ingredient_key):
            raise name_taken()
        ingredient.inci_name = data.inci_name
        self.touch(ingredient, account)
        self.flush_name(ingredient)
        self.session.commit()
        return self.detail(ingredient)

    def delete(self, uid: uuid.UUID) -> None:
        self.accounts.ensure(signed_in=False)
        ingredient = self.found(uid, lock=True)
        self.refuse_in_use(ingredient)
        repository.delete_ingredient(self.session, ingredient)
        self.session.commit()

    # ------------------------------------------------------------------ limits

    def save_limit(
        self,
        uid: uuid.UUID,
        kind: schemas.LimitKind,
        product_type: schemas.ProductType,
        data: schemas.LimitInput,
    ) -> schemas.Ingredient:
        account = self.accounts.ensure(signed_in=False)
        ingredient = self.found(uid, lock=True)
        now = repository.now(self.session)
        limit = repository.limit(self.session, ingredient.ingredient_key, kind, product_type)
        previous = form_of(limit) if limit is not None else None
        if limit is None:
            limit = models.IngredientLimit(
                ingredient_key=ingredient.ingredient_key, limit_kind_code=kind, product_type_code=product_type
            )
            self.session.add(limit)
        limit.limit_form_code = data.limit_form_code
        limit.max_share_pct = data.max_share_pct
        limit.condition_desc = data.condition_desc
        limit.source_desc = data.source_desc
        limit.verification_date = data.verification_date
        limit.changed_by_user_account_key = account.user_account_key
        limit.last_change_ts = now
        self.record(
            ingredient,
            kind=kind,
            product_type=product_type,
            change_type="saved",
            previous=previous,
            new=data,
            source=data.source_desc,
            verification_date=data.verification_date,
            account=account,
            now=now,
        )
        return self.finish(ingredient, account, now)

    def verify_limit(
        self, uid: uuid.UUID, kind: schemas.LimitKind, product_type: schemas.ProductType
    ) -> schemas.Ingredient:
        account = self.accounts.ensure(signed_in=False)
        ingredient = self.found(uid, lock=True)
        limit = self.found_limit(ingredient, kind, product_type)
        now = repository.now(self.session)
        limit.verification_date = company_today()
        limit.changed_by_user_account_key = account.user_account_key
        limit.last_change_ts = now
        form = form_of(limit)
        self.record(
            ingredient,
            kind=kind,
            product_type=product_type,
            change_type="verified",
            previous=form,
            new=form,
            source=limit.source_desc,
            verification_date=limit.verification_date,
            account=account,
            now=now,
        )
        return self.finish(ingredient, account, now)

    def delete_limit(
        self, uid: uuid.UUID, kind: schemas.LimitKind, product_type: schemas.ProductType
    ) -> schemas.Ingredient:
        account = self.accounts.ensure(signed_in=False)
        ingredient = self.found(uid, lock=True)
        limit = self.found_limit(ingredient, kind, product_type)
        now = repository.now(self.session)
        self.record(
            ingredient,
            kind=kind,
            product_type=product_type,
            change_type="removed",
            previous=form_of(limit),
            new=None,
            source=limit.source_desc,
            verification_date=limit.verification_date,
            account=account,
            now=now,
        )
        self.session.delete(limit)
        return self.finish(ingredient, account, now)

    # ------------------------------------------------------------------ helpers

    def found(self, uid: uuid.UUID, *, lock: bool = False) -> models.Ingredient:
        ingredient = repository.by_uid(self.session, uid)
        if ingredient is None:
            raise not_found()
        if lock:
            repository.lock(self.session, ingredient)
        return ingredient

    def found_limit(
        self, ingredient: models.Ingredient, kind: schemas.LimitKind, product_type: schemas.ProductType
    ) -> models.IngredientLimit:
        limit = repository.limit(self.session, ingredient.ingredient_key, kind, product_type)
        if limit is None:
            raise DomainError("limit-not-found", "The ingredient has no such limit.", HTTPStatus.NOT_FOUND)
        return limit

    def refuse_in_use(self, ingredient: models.Ingredient) -> None:
        if repository.in_use(self.session, ingredient.ingredient_key):
            raise DomainError("ingredient-in-use", "A raw material consists of this ingredient (BR-23).")

    def flush_name(self, ingredient: models.Ingredient) -> None:
        """Flush a new or changed name; a write of the same name that `lock_name` did not see (one
        outside this service) is a 409 too (R9)."""
        try:
            self.session.flush()
        except IntegrityError as exc:
            self.session.rollback()
            if "ak1_ingredient" in str(exc.orig):
                raise name_taken() from exc
            raise
        self.session.refresh(ingredient)

    def touch(
        self, ingredient: models.Ingredient, account: UserAccount, now: datetime.datetime | None = None
    ) -> None:
        ingredient.changed_by_user_account_key = account.user_account_key
        ingredient.last_change_ts = now or repository.now(self.session)

    def record(
        self,
        ingredient: models.Ingredient,
        *,
        kind: str,
        product_type: str,
        change_type: str,
        previous: schemas.LimitForm | None,
        new: schemas.LimitForm | None,
        source: str,
        verification_date: datetime.date | None,
        account: UserAccount,
        now: datetime.datetime,
    ) -> None:
        """Keep the change for ever (BR-27); the limit after it applies from `now`."""
        self.session.add(
            models.LimitChange(
                ingredient_key=ingredient.ingredient_key,
                limit_kind_code=kind,
                product_type_code=product_type,
                change_type_code=change_type,
                previous_limit_form_code=previous.limit_form_code if previous else None,
                previous_max_share_pct=previous.max_share_pct if previous else None,
                previous_condition_desc=previous.condition_desc if previous else None,
                new_limit_form_code=new.limit_form_code if new else None,
                new_max_share_pct=new.max_share_pct if new else None,
                new_condition_desc=new.condition_desc if new else None,
                source_desc=source,
                verification_date=verification_date,
                changed_by_user_account_key=account.user_account_key,
                change_ts=now,
            )
        )

    def finish(
        self, ingredient: models.Ingredient, account: UserAccount, now: datetime.datetime
    ) -> schemas.Ingredient:
        self.touch(ingredient, account, now)
        self.session.commit()
        return self.detail(ingredient)

    @staticmethod
    def change_form(
        form: str | None, share: Decimal | None, condition: str | None
    ) -> schemas.LimitForm | None:
        if form is None:
            return None
        return schemas.LimitForm(
            limit_form_code=schemas.LimitFormType(form), max_share_pct=share, condition_desc=condition
        )

    def users(self, keys: set[int | None]) -> dict[int | None, UserRef]:
        found = accounts.by_keys(self.session, {key for key in keys if key is not None})
        return {key: UserRef.from_row(row) for key, row in found.items()}

    def detail(self, ingredient: models.Ingredient) -> schemas.Ingredient:
        limits = sorted(repository.limits_of(self.session, [ingredient.ingredient_key]), key=limit_order)
        users = self.users(
            {ingredient.changed_by_user_account_key, *(limit.changed_by_user_account_key for limit in limits)}
        )
        raw_materials = repository.raw_materials_of(self.session, ingredient.ingredient_key)
        return schemas.Ingredient(
            id=ingredient.ingredient_uid,
            inci_name=ingredient.inci_name,
            limits=[self.limit_of(limit, users) for limit in limits],
            changed_by=users.get(ingredient.changed_by_user_account_key),
            last_change_ts=ingredient.last_change_ts,
            raw_materials=[
                schemas.IngredientRawMaterial(
                    id=row.raw_material_uid,
                    raw_material_code=row.raw_material_code,
                    trade_name=row.trade_name,
                    raw_material_status_code=schemas.RawMaterialStatus(row.raw_material_status_code),
                )
                for row in raw_materials
            ],
        )

    @staticmethod
    def limit_of(limit: models.IngredientLimit, users: dict[int | None, UserRef]) -> schemas.Limit:
        return schemas.Limit(
            limit_kind_code=schemas.LimitKind(limit.limit_kind_code),
            product_type_code=schemas.ProductType(limit.product_type_code),
            limit_form_code=schemas.LimitFormType(limit.limit_form_code),
            max_share_pct=limit.max_share_pct,
            condition_desc=limit.condition_desc,
            source_desc=limit.source_desc,
            verification_date=limit.verification_date,
            changed_by=users.get(limit.changed_by_user_account_key),
            last_change_ts=limit.last_change_ts,
        )
