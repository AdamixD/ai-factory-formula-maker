# Architecture Decision Records

Format: MADR 4.0, one file per decision, `ADR-NNNN-kebab-title.md`. The `af-adr`
skill writes them.

- Frontmatter: `status`, `date`, `decision-date`, `deciders`, `supersedes`, `superseded-by`, `refines`.
- A new ADR is `proposed`; only the owner changes its status.
- Numbers are the next free number and are never reused. Decisions are not rewritten – a new ADR supersedes the old one.
- CI (`Document IDs`) checks that numbers are unique and that this index lists every ADR with its current status.

| ADR | Title | Status | Refined by |
|---|---|---|---|
| [ADR-0001](ADR-0001-users-and-roles-from-the-company-directory.md) | Users sign in with the company account and get their roles from the company user directory | accepted | ADR-0002 |
| [ADR-0002](ADR-0002-application-roles-as-permissions-assigned-to-directory-groups.md) | Operations require application roles that are permissions, which IT assigns to the five directory groups | proposed | – |
