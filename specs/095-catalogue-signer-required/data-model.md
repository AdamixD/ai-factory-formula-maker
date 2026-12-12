# Data model delta: Every catalogue change has its signer

The canonical model is `docs/data-model.md`; this lists only what changes.

| Table | Column | Null before | Null after | Relationship to user_account before | after |
|---|---|---|---|---|---|
| raw_material | changed_by_user_account_key | yes | no | last changed / was last changed by `0..1 : 0..n` | `1 : 0..n` |
| ingredient | changed_by_user_account_key | yes | no | last changed / was last changed by `0..1 : 0..n` | `1 : 0..n` |
| ingredient_limit | changed_by_user_account_key | yes | no | last changed / was last changed by `0..1 : 0..n` | `1 : 0..n` |
| limit_change | changed_by_user_account_key | yes | no | makes / is made by `0..1 : 0..n` | `1 : 0..n` |

Domain model (`docs/domain-model.md`): the relations "user last changed raw material", "user last changed ingredient", "user last changed limit" and "user makes limit change" go from `0..1` to `1` at the user end. Delete rule unchanged (`restrict`); definitions unchanged (they already name the System user for the initial load).
