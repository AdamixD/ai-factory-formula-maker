# Data model change: user_account (T-11)

Kind: our model (core ADR-0039, `af-derive-model` Change). Requirement path: none – no FR or NFR
states these columns; the product owner accepted the change in the T-11 feature grilling.

## user_account

| Column | Before | After |
|---|---|---|
| directory_id | Identifier, Null no, AK1, personal | renamed `subject_id`: Identifier, Null no, AK1, personal – "Identifier of the user in the company user directory, the subject of their sign-in token; `system` for the System user." |
| user_name | Name, Null no, length 1..200, personal | Null **yes** – "…; empty until the user's first sign-in fills it (US-10), and for the System user." |
| last_sign_in_ts | Timestamp, Null no, check `>= audit_create_ts` | Null **yes** – "…; empty until the first sign-in, and for the System user." |

The table definition adds: the first row is the System user (subject `system`), which signs the
changes no person makes, such as the initial load (FR-03).

Unchanged: keys `user_account_key` (PK), `user_account_uid` (AK2), the audit columns, every
relationship from `user_account`.

## Effects

- `docs/generated/schema.sql`, `docs/generated/data-model/**` and the two diagrams regenerate.
- Contract: none (no property maps to these columns).
- Vectors: none.
- Migration: none in T-11 (no database holds data); US-10 writes the baseline with the models of
  every table (research R7). The baseline script, dry-run on this branch, freezes the new
  schema and seeds `INSERT INTO user_account (user_account_key, subject_id,
  audit_create_by_user_account_key, audit_update_by_user_account_key) OVERRIDING SYSTEM VALUE
  VALUES (1, 'system', 1, 1)`.
- Glossary `user account`: names the subject and the System user.
