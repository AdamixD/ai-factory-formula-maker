"""The API's routers. Every domain router is included in `v1`, which requires a principal.

Every operation also declares the role it needs, deny by default (GR-AUTH-004):
`@router.get("", dependencies=[require_role("Item.Reader")])` with
`from app.core.auth import require_role`; per-object rules go to `app/authz.py`.
Add a domain: `from app.<domain>.router import router as <domain>` and
`v1.include_router(<domain>)`. Paths, schemas and statuses follow `contracts/openapi.yaml`.
"""

from __future__ import annotations

from fastapi import APIRouter, Depends

from app.accounts.router import router as accounts
from app.approvals.router import router as approvals
from app.compositions.router import router as compositions
from app.core.auth import current_principal
from app.formulas.router import router as formulas
from app.ingredients.router import router as ingredients
from app.outputs.router import router as outputs
from app.raw_materials.router import router as raw_materials

v1 = APIRouter(prefix="/v1", dependencies=[Depends(current_principal)])
v1.include_router(accounts)
v1.include_router(formulas)
v1.include_router(compositions)
v1.include_router(approvals)
v1.include_router(outputs)
v1.include_router(ingredients)
v1.include_router(raw_materials)
