# Change requests

Changes to the requirements after the baseline: the product passed stage P0b (`docs/roadmap.md` exists).
The `af-requirements` skill maintains it; the format is in its
`references/change-requests.md`.

Rules:
- IDs `CR-NNN` are never reused; new rows are appended with the next free ID on `develop`.
- Type: `add`, `change` or `withdraw`. Status: `proposed → accepted | rejected`.
- The register's Source column, `docs/roadmap.md` and acceptance records cite a change
  request by its ID; CI (`Document IDs`) rejects duplicate and unknown CR IDs.

| ID | Change | Type | Requirements | Origin | Impact | Issue | Status |
|---|---|---|---|---|---|---|---|
| CR-001 | A limit can be recorded as not restricted, distinct from a missing limit, and only a missing limit or a text condition raises the approver's warning | change | FR-01 → FR-28, FR-11 → FR-29 | product owner, feature grilling US-02 2026-12-03 | roadmap US-02, US-04, E2; GLOSSARY limit, legal limit, not restricted, missing limit; domain-model limit, BR-08 | #11 | accepted |
