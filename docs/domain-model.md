# Domain model (conceptual) – formula-maker

The business concepts of formula-maker and how they relate, independent of storage.
Terms and definitions: `docs/GLOSSARY.md`. Derived from product grilling
(2026-12-03), SRC-01@v1, SRC-01@v2, SRC-02@v1, SRC-03@v1, SRC-04@v1 and SRC-06@v1,
and completed at P3 (feature grilling T-06 2026-12-05). The logical model is
`docs/data-model.md`.

```mermaid
erDiagram
  FORMULA ||--|{ FORMULA_VERSION : has
  FORMULA_VERSION ||--o{ PHASE : "is divided into"
  PHASE ||--o{ FORMULA_LINE : contains
  RAW_MATERIAL ||--o{ FORMULA_LINE : "is used in"
  RAW_MATERIAL }o--|{ INGREDIENT : "consists of"
  INGREDIENT ||--o{ LIMIT : has
  INGREDIENT ||--o{ LIMIT_CHANGE : "has the history of"
  USER |o--o{ LIMIT_CHANGE : makes
  INGREDIENT |o--o{ VERSION_EVENT : "is subject of"
  FORMULA_VERSION |o--o{ VERSION_EVENT : "is referred to by"
  USER |o--o{ VERSION_EVENT : "is replaced as author in"
  USER |o--o{ RAW_MATERIAL : "last changed"
  USER |o--o{ INGREDIENT : "last changed"
  USER |o--o{ LIMIT : "last changed"
  FORMULA_VERSION ||--o{ APPLIED_LIMIT : records
  INGREDIENT ||--o{ APPLIED_LIMIT : "is subject of"
  FORMULA_VERSION ||--o| COMPLIANCE_FLAG : "is marked with"
  FORMULA_VERSION ||--o{ DEVIATION : has
  INGREDIENT ||--o{ DEVIATION : "is subject of"
  FORMULA_VERSION ||--o{ WARNING_ACKNOWLEDGEMENT : has
  INGREDIENT ||--o{ WARNING_ACKNOWLEDGEMENT : "is subject of"
  FORMULA_VERSION |o--o{ FORMULA : "is the source of"
  FORMULA_VERSION |o--o{ FORMULA_VERSION : "is the source of"
  FORMULA_VERSION ||--o{ BATCH : "is scaled to"
  BATCH ||--o{ FORMULA_SHEET : "is printed as"
  USER ||--o{ FORMULA_VERSION : authors
  USER |o--o{ FORMULA_VERSION : approves
  USER }|--o{ FORMULA_VERSION : edits
  USER ||--o{ DEVIATION : requests
  USER |o--o{ DEVIATION : decides
  USER ||--o{ WARNING_ACKNOWLEDGEMENT : gives
  USER |o--o{ FORMULA_VERSION : discards
  USER }o--o{ FORMULA_VERSION : "takes over"
  RESERVED_FORMULA_NUMBER |o--|| FORMULA : "keeps the record of"
  USER ||--o{ RESERVED_FORMULA_NUMBER : reserves
  FORMULA_VERSION ||--o{ VERSION_EVENT : records
  USER ||--o{ VERSION_EVENT : performs
```

## Concepts

| Concept | Definition | System of record | Stored by this product | Lifecycle |
|---|---|---|---|---|
| formula | A product's quantitative composition in % w/w, identified by its number and name, with its versions. | formula-maker | yes | [formula](#formula) |
| formula version | One numbered state of a formula (v1, v2, ...) that goes through draft, submission and approval; until one is approved, the next version may exist as several variants, each a formula version of its own. | formula-maker | yes | [formula version](#formula-version) |
| reserved formula number | The number of a discarded formula, kept with who discarded it and when and with the formula's record (its versions and their history); no new formula or copy may take it. | formula-maker | yes | – |
| phase | A group of raw materials prepared together, labelled A-E in order, with a description such as aqueous, oil or cool-down. | formula-maker | yes | – |
| formula line | One raw material in one phase of a formula version, with its share. | formula-maker | yes | – |
| raw material | A trade product from a supplier, identified by its code (such as S-002), with its composition of ingredients. | formula-maker (initial load from SRC-03@v1) | yes | [raw material](#raw-material) |
| ingredient | A substance identified by its INCI name (International Nomenclature of Cosmetic Ingredients); limits belong to it. | formula-maker (initial load from SRC-03@v1) | yes | – |
| limit | The maximum concentration of an ingredient in % w/w for a product type: a number, a text condition or not restricted, with its source and the date regulatory verified it (empty until then). | formula-maker (kept by regulatory; initial load from SRC-02@v1 §5.1 and SRC-03@v1) | yes | – |
| limit change | One recorded save, verification or removal of a limit, with the limit before and after, its source and verification date, who made it and when; the limit after it applies from that moment until the next change. | formula-maker | yes | – |
| applied limit | The effective limit of an ingredient recorded with a formula version when it is approved. | formula-maker | yes | – |
| compliance flag | The mark on an approved formula version that exceeds a limit changed after its approval. | formula-maker | no, computed on request | – |
| deviation | Written consent of the head of R&D for one formula version to exceed an internal limit of one ingredient; never possible for a legal limit. | formula-maker | yes | [deviation](#deviation) |
| warning acknowledgement | The approver's record of having checked an ingredient that has a missing limit or a text condition for the product type. | formula-maker | yes | – |
| user | A person who signs in to formula-maker with their company account and one or more roles granted in the company user directory: technologist, senior technologist, head of R&D, regulatory, marketing viewer; with several roles they have every right of each. | company user directory (identity and roles; feature grilling T-06 2026-12-05) | yes, as a user account: the directory's identifier (the subject of their sign-in) and the latest name, never the roles; one more account, the System user, signs the changes no person makes, such as the initial load (FR-03; feature grilling T-11 2026-12-09) | – |
| version event | One recorded step in the life of a formula version - its creation or copy, submission, withdrawal, return, a deviation request, decision or expiry, approval, being superseded, not being selected, a take-over or a discard - with who did it and when. | formula-maker | yes | – |
| batch | A production quantity of a product of a given mass; a pilot batch is typically 5 kg, a production batch 250–500 kg. | formula-maker | no, computed on request | – |
| formula sheet | The printable card of an approved formula version for a batch size, produced by report-service. | report-service (report type formula-sheet) | no, computed on request | – |

## Relationships

| From | Phrase (from → to) | To | Phrase (to → from) | To per from | From per to | Origin |
|---|---|---|---|---|---|---|
| formula | has | formula version | belongs to | 1..n | 1 | FR-06, FR-32 |
| reserved formula number | keeps the record of | formula | is kept by (once discarded) | 1 | 0..1 | FR-35 (CR-004), BR-12, BR-26 |
| formula version | is divided into | phase | belongs to | 0..n | 1 | FR-06, FR-07; 1..n while the version is not discarded, none once discarded (BR-26) |
| phase | contains | formula line | belongs to | 0..n | 1 | FR-08 |
| raw material | is used in | formula line | uses | 0..n | 1 | FR-08 |
| raw material | consists of | ingredient | is part of | 1..n | 0..n | FR-30 |
| ingredient | has | limit | applies to | 0..n | 1 | FR-28 |
| ingredient | has the history of | limit change | is a change of a limit of | 0..n | 1 | FR-39 (CR-008) |
| user | makes | limit change | is made by | 0..n | 0..1 | FR-39 (CR-008); the System user for the initial load (FR-03, T-11) |
| formula version | records | applied limit | is recorded with | 0..n | 1 | FR-13 |
| ingredient | is subject of | applied limit | concerns | 0..n | 1 | FR-13 |
| formula version | is marked with | compliance flag | marks | 0..1 | 1 | FR-37 (CR-006) |
| formula version | has | deviation | is granted for | 0..n | 1 | FR-15 |
| ingredient | is subject of | deviation | concerns | 0..n | 1 | FR-15 |
| formula version | has | warning acknowledgement | is given for | 0..n | 1 | FR-29 |
| ingredient | is subject of | warning acknowledgement | concerns | 0..n | 1 | FR-29 |
| formula version | is the source of | formula | is copied from | 0..n | 0..1 | FR-22, BR-26 |
| formula version | is the source of | formula version | is started from (a variant) | 0..n | 0..1 | FR-32 |
| formula version | is scaled to | batch | scales | 0..n | 1 | FR-17 |
| batch | is printed as | formula sheet | presents | 0..n | 1 | FR-38 (CR-007) |
| user | authors | formula version | is authored by | 0..n | 1 | FR-06, FR-23 |
| user | approves | formula version | is approved by | 0..n | 0..1 | FR-13 |
| user | edits | formula version | is edited by | 0..n | 1..n | FR-13; product grilling 2026-12-03 |
| user | requests | deviation | is requested by | 0..n | 1 | FR-15 |
| user | decides | deviation | is decided by | 0..n | 0..1 | FR-15 |
| user | gives | warning acknowledgement | is given by | 0..n | 1 | FR-29 |
| user | discards | formula version | is discarded by | 0..n | 0..1 | FR-35, BR-26 |
| user | takes over | formula version | is taken over by | 0..n | 0..n | FR-23, BR-26; recorded as version events of type taken-over (performer and previous author) |
| user | reserves (by discarding the formula) | reserved formula number | is reserved by | 0..n | 1 | FR-35, BR-12 |
| formula version | records | version event | is recorded with | 0..n | 1 | NFR-02 |
| user | performs | version event | is performed by | 0..n | 1 | NFR-02 |
| ingredient | is subject of | version event | concerns (a deviation event) | 0..n | 0..1 | FR-15, NFR-02 |
| formula version | is referred to by | version event | refers to (the source of a variant or copy, the variant approved instead, the superseding version) | 0..n | 0..1 | FR-22, FR-32, BR-25, NFR-02 |
| user | is replaced as author in | version event | replaces the author (a take-over) | 0..n | 0..1 | FR-23, BR-26 |
| user | last changed | raw material | was last changed by | 0..n | 0..1 | FR-03, NFR-02; the System user for the initial load (T-11) |
| user | last changed | ingredient | was last changed by | 0..n | 0..1 | FR-03, NFR-02; the System user for the initial load (T-11) |
| user | last changed | limit | was last changed by | 0..n | 0..1 | FR-03, NFR-02; the System user for the initial load (T-11) |

Read a row as: each formula has 1..n formula versions; each formula version belongs to 1 formula.

## Business rules

| ID | Rule | Origin |
|---|---|---|
| BR-01 | A formula version can be submitted only when its total is 100.00 % ±0.01 %. | FR-12; SRC-02@v1 §4.1, §4.2 |
| BR-02 | A formula version has at most one q.s. line, and only for water (Aqua); its share is 100 % minus the other lines. | FR-09; SRC-02@v1 §3.3 |
| BR-03 | Shares are recorded in % w/w with up to 3 decimals. | FR-08; SRC-04@v1 §Ustalenia |
| BR-04 | The limit check sums each ingredient over all lines of a version (all phases, all raw materials) into its ingredient total and compares it with the effective limit for the version's product type. | FR-10, FR-27; SRC-02@v1 §3.2, §5.1 |
| BR-05 | The effective limit is the lower of the legal and the internal limit. | FR-10; SRC-02@v1 §5.1 |
| BR-06 | A version that exceeds a legal limit can never be approved; no deviation is possible. | FR-14, FR-15; product grilling 2026-12-03 |
| BR-07 | A version that exceeds an internal limit can be approved only with an accepted deviation for that version and that ingredient; the deviation covers the ingredient's total when it was accepted and lapses for good when that total rises above it or the version's product type changes; after a rejection or a lapse the author may request again. | FR-14, FR-15; SRC-02@v1 §5.2; feature grilling US-05 2026-12-04; feature grilling US-13 2026-12-11 (the product type) |
| BR-08 | An ingredient of a version with a missing limit or a text condition for the product type needs a warning acknowledgement by the approver; its numeric limit, if any, is still checked; an ingredient whose limits are only not restricted needs none. | FR-29 (CR-001) |
| BR-09 | Only a user with reviewer rights (senior technologist or head of R&D) approves, and never one who edited that version, whatever roles they hold; this departs from SRC-02@v1 §6.1, which names the head of R&D. Likewise only a head of R&D who did not edit the version decides its deviations. Its editors are its author, every author before a take-over (BR-26) and everyone who changed its composition or product type. | FR-13, FR-15; SRC-02@v1 §6.1; product grilling 2026-12-03; feature grilling US-05 2026-12-04; feature grilling US-09 2026-12-04; feature grilling T-06 2026-12-05 |
| BR-10 | Each variant is a formula version of its own, identified by its formula, version number and letter; the open variants (drafts and submitted versions) of a formula all belong to its next version number, and a formula has open variants of one version number at a time, the number after its latest approved version. An approved variant becomes that version: it is named by its number alone, its letter kept only as the record of which variant it was; an open, not-selected or discarded variant is named by number and letter. Letters are never reused within a version number. | FR-32 (CR-003); SRC-01@v2 §4.4; feature grilling US-06 2026-12-04 |
| BR-11 | An approved version is never changed or deleted; a change, including of its product type, is a new version. | FR-32, FR-27, NFR-03; SRC-02@v1 §6.2 |
| BR-12 | A formula number is unique, never changes and is never reused, also after its formula was discarded. | FR-06, FR-35 (CR-004); feature grilling US-09 2026-12-04 |
| BR-13 | A formula version has phases labelled A to E, at most one of each letter, ordered by letter. | FR-07; SRC-02@v1 §3.1 |
| BR-14 | A raw material used in any formula line is never deleted, only made inactive; an inactive raw material is not chosen for new lines. | FR-04 |
| BR-15 | In the first release each raw material consists of exactly one ingredient at a composition share of 100 %. | FR-30; product grilling 2026-12-03 |
| BR-16 | An approval records the effective limits it applied as applied limits; the version in force gets the compliance flag when, for an ingredient, the version's ingredient total exceeds the current numeric effective limit and that limit is lower than the applied limit or the applied limit was not a number (missing, a text condition or not restricted). | FR-13, FR-37 (CR-006) |
| BR-17 | A batch is 1 g to 1 000 kg; batch masses are rounded to 0.1 g for batches up to 10 kg and to 1 g above. | FR-17; SRC-02@v1 §7.1; specs/018-batch-scaling FR-002 (the bound) |
| BR-18 | Only regulatory changes ingredients and limits; only senior technologists change raw materials. | FR-28, FR-30 (CR-002), FR-20 |
| BR-19 | A marketing viewer sees only approved versions (in force or superseded), as INCI names in descending order of ingredient total, equal totals alphabetically, without shares or masses; no separate order for ingredients below 1 %. | FR-31 (CR-002); SRC-01@v2 §6; feature grilling US-08 2026-12-04; feature grilling T-06 2026-12-05 |
| BR-20 | A formula sheet is produced only for an approved version, in force or superseded; the sheet of a superseded version says which version replaced it and when. Its PDF is exported for a batch size in whole grams and refused when a line's batch mass rounds to 0.0 g (naming the raw material) or when the version's total share is not exactly 100 %, which report-service requires (a version without water q.s. approved at a total other than exactly 100 % has the sheet data but no PDF). | FR-38 (CR-007); SRC-02@v1 §8.1; feature grilling US-08 2026-12-04; #79 P5; US-14 clarify 2026-12-11 (PO proxy) |
| BR-21 | An ingredient has at most one legal and one internal limit per product type. | FR-28; SRC-02@v1 §5.1 |
| BR-22 | The composition of a raw material used in any formula line never changes; a changed composition is a new raw material. | FR-30, NFR-03; feature grilling US-02 2026-12-03 |
| BR-23 | An ingredient is renamed or deleted only while no raw material consists of it. | FR-28; feature grilling US-02 2026-12-03 |
| BR-24 | A raw material appears at most once in a phase of a formula version (it may appear in several phases); the lines of a phase keep the order their author gives them. | FR-08; SRC-02@v1 §3.2; feature grilling US-03 2026-12-03 |
| BR-25 | When a reviewer approves one variant of a version, every other variant of that version becomes not selected: read-only, kept in history and never approved later; its deviation requests still waiting for a decision expire and are never decided. | FR-32 (CR-003); SRC-01@v2 §4.4; feature grilling US-06 2026-12-04 |
| BR-26 | Only a variant in draft is taken over or discarded: another technologist takes it over and becomes its author, its previous author staying among its editors; only its author discards it. A discarded variant loses its composition and deviation requests but stays on record with who discarded it and when, and its letter is never reused; discarding the only version of a formula without an approved version discards the formula: it leaves every screen, its record (versions and history, without compositions) stays with its reserved number, and the number is never given again. A copy records its source's formula number and version name, which outlive a later discard of the source. | FR-22, FR-23, FR-35 (CR-004), NFR-02; feature grilling US-09 2026-12-04 |
| BR-27 | Every save, verification or removal of a limit is kept as a limit change and never changed; a limit applies from the moment regulatory saves it until its next change, so the history tells which limit applied on a given day; the history of a deleted ingredient's limits goes with it (BR-23: no raw material consists of it). | FR-39 (CR-008); feature grilling T-06 2026-12-05 |

## Lifecycles

### formula

```mermaid
stateDiagram-v2
  [*] --> in_use : created or copied (FR-06, FR-22)
  in_use --> discarded : its only remaining version is discarded and none was approved (BR-26)
  discarded --> [*] : its number stays reserved, with who and when (BR-12)
```

### formula version

```mermaid
stateDiagram-v2
  state "not selected" as not_selected
  [*] --> draft : formula created, copied or a variant started
  draft --> submitted : author submits (total within tolerance)
  submitted --> draft : author withdraws
  submitted --> draft : reviewer returns with a comment
  submitted --> approved : reviewer approves
  draft --> draft : another technologist takes it over
  draft --> discarded : author discards (BR-26)
  approved --> superseded : a newer version is approved
  draft --> not_selected : another variant of the version is approved
  submitted --> not_selected : another variant of the version is approved
  discarded --> [*]
```

### deviation

```mermaid
stateDiagram-v2
  [*] --> requested : author requests with a justification
  requested --> accepted : head of R&D accepts
  requested --> rejected : head of R&D rejects (with a comment)
  accepted --> lapsed : the ingredient's total rises above the accepted total, or the version's product type changes (BR-07)
  requested --> expired : its variant is not selected (BR-25)
  requested --> [*] : its variant is discarded, deleting the request (BR-26)
  accepted --> [*]
  rejected --> [*] : for good; the author may request again, a new deviation
  lapsed --> [*] : for good; the author may request again, a new deviation
  expired --> [*]
```

### raw material

```mermaid
stateDiagram-v2
  [*] --> active : senior technologist adds it
  active --> inactive : marked inactive
  inactive --> active : reactivated
  active --> [*] : deleted (only when used in no formula line)
  inactive --> [*] : deleted (only when used in no formula line)
```
