# Data model change: user_account (T-11)

Kind: our model (core ADR-0039, `af-derive-model` Change). Requirement path: none – no FR or NFR
states these columns; the product owner accepted the change in the T-11 feature grilling.

## user_account

| Column | Before | After |
|---|---|---|
| directory_id | Identifier, Null no, AK1, personal | renamed `subject_id`: Identifier, Null no, AK1, personal – "Identifier of the user in the company user directory, the subject of their sign-in token; `system` for the System user." |
| user_name | Name, Null no, length 1..200, personal | Null **yes** – "… Empty only within the request that creates the account, which fills it from the sign-in, so every account the API shows has a name; `System` for the System user (both from US-10)." |
| last_sign_in_ts | Timestamp, Null no, check `>= audit_create_ts` | Null **yes** – "…; empty for the System user, which never signs in, and only within the request that creates a user's account." |

The table definition, the same text as the GLOSSARY's `user account`, adds the subject and the System
user, which signs the changes no person makes, such as the initial load (FR-03); the domain model's
`user` concept says the same.

Unchanged: keys `user_account_key` (PK), `user_account_uid` (AK2), the audit columns, every
relationship from `user_account`.

## Effects

- `docs/generated/schema.sql`, `docs/generated/data-model/**` and the two diagrams regenerate.
- Contract: none. `UserRef.userName` and `CurrentUser.userName` map to `user_name` and stay
  required: an account the API shows always has a name, because the request that creates an
  account fills it from the sign-in and the System user is named `System` (both US-10; review
  R1-3). `subject_id` and `last_sign_in_ts` map to no property.
- Vectors: none.
- Migration: none in T-11 (no database holds data); US-10 writes the baseline with the models of
  every table (research R7). The baseline script, dry-run on this branch, freezes the new
  schema and seeds `INSERT INTO user_account (user_account_key, subject_id,
  audit_create_by_user_account_key, audit_update_by_user_account_key) OVERRIDING SYSTEM VALUE
  VALUES (1, 'system', 1, 1)`.
- Glossary `user account`: names the subject and the System user.
