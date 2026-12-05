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
| CR-002 | Batch cost and raw material prices leave the product: costing is done in ERP | withdraw | FR-18, FR-02 → FR-30, FR-21 → FR-31 | SRC-01@v2 §4.6; product owner 2026-12-04 | roadmap US-02, US-07, US-08, E2 and a new task that removes the cost and the prices from the prototype and its sample data; GLOSSARY batch cost, price (marked withdrawn); domain-model BR-18, BR-19; the P3 data model gets no price (af-derive-model) | #23 | accepted |
| CR-003 | A formula has parallel variants of its next version, one of which a reviewer approves as that version while the others stay read-only as not selected, and two variants can be compared side by side | change | FR-16 → FR-32, FR-33, FR-34 | SRC-01@v2 §4.4; product owner 2026-12-04 | roadmap US-05 (one draft at a time, approval flow ready for variants), US-06, E2; GLOSSARY formula version, variant, not selected, variant comparison; domain-model formula version, BR-10, BR-11, BR-25, formula version lifecycle | #23 | accepted |
| CR-004 | Discarding a draft variant keeps a record of it (who, when) and a discarded formula keeps its number reserved, instead of deleting them | change | FR-24 → FR-35 | feature grilling US-09 2026-12-04; maintainer via the PO-proxy session 2026-12-04: "Przyjmuję CR-004 i FR-35" | roadmap US-09, E2; GLOSSARY discarded variant, reserved formula number; domain-model reserved formula number, BR-12, BR-26, formula and formula version lifecycles | #34 | accepted |
| CR-005 | The comparison of two versions or variants marks a different total, with the signed difference (right minus left) as for a different share ("inna suma +0,020") | change | FR-33 → FR-36 | prototype-v1 (2026-12-05), product owner (KN-07 v3 A 99,980 % beside v3 B 100,000 %); maintainer via the PO-proxy session 2026-12-05: "Przyjmuję CR-005 i FR-36 w podanym brzmieniu" (maintainer decisions delegated to the PO-proxy session by the user, 2026-12-04) | roadmap E2, T-03 (builds the marker before P3), US-06 (Done, FR-33 → FR-36); GLOSSARY variant comparison; domain model unchanged (no term, relationship, rule or lifecycle changes); acceptance record prototype-v1 | #45 | accepted |
