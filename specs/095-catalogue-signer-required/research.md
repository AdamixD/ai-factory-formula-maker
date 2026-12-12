# Research: Every catalogue change has its signer

## R1 – What the narrowing touches

- **Decision**: only responses. `changedBy` is `readOnly` output that the server sets from the signed-in user; no request body of the contract carries a signer.
- **Rationale**: the contract's request schemas (RawMaterialInput, IngredientInput, LimitInput, …) have no `changedBy`; the services set `changed_by_user_account_key` from the account on every write (`touch`, `create`, `save_limit`, `verify`, `remove`).
- **Clients**: the prototype in `web/` is the only client of the contract until T-12. report-service is an upstream formula-maker calls (`contracts/upstreams.yaml`); it does not read this contract. `contracts/idp.yaml` holds roles only. None is affected beyond the prototype.

## R2 – The migration

- **Decision**: migration `0005_catalogue_signer_required` first counts the rows without a signer in each table and raises with the table's name and count if any exists; then `ALTER TABLE … ALTER COLUMN changed_by_user_account_key SET NOT NULL` on the four tables. The downgrade drops the NOT NULL.
- **Rationale**: a signer cannot be invented after the fact (NFR-02), so the migration refuses instead of filling one in. The check is a static SQL `DO` block, so its offline SQL is the same change (docs/tech.md, Schema). Squawk's `adding-not-nullable-field` refuses `SET NOT NULL` (its table scan under the lock); the tables are small and nothing runs in production yet (P4), so the lock is accepted: each statement carries `-- squawk-ignore adding-not-nullable-field`, and the migration's docstring gives the reason. The foreign keys' comments carry the cardinality, so the migration sets them as `schema.sql` has them (core ADR-0093). A migration that raises left its engine's pool open in `migrations/env.py`; the engine is now disposed in `finally`.
- **Alternatives considered**: a `CHECK (… IS NOT NULL) NOT VALID` then `VALIDATE` then `SET NOT NULL` (the expand/contract way for large tables in production) – unnecessary before production; filling in the System user – would forge the audit trail.

## R3 – The contract version

- **Decision**: 0.6.0 with a "Changes from 0.5.0" note; the four `changedBy` become `$ref: UserRef` with their descriptions.
- **Rationale**: the contract rules' version table: until the backend is accepted a narrower type bumps `x` of `0.x.y`.

## R4 – The prototype

- **Decision**: the domain schemas lose `.nullable()` on `changedBy`; `isInitialLoad(changedBy: UserRef)` recognises the System user by name only; the mocks already sign the initial load with the System user, and the test samples with `changedBy: null` get the System user.
- **Rationale**: the prototype speaks the contract (T-08); a null that the contract no longer allows must fail its schema.
