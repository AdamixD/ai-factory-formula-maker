# Research: Raw material catalogue and ingredient dictionary with limits

Decisions of the plan for US-02 (#11). Product decisions are in the spec's Clarifications; these
are the technical ones made within them.

## R1 – Where a raw material is used, before compositions exist

- **Decision**: the mock data gains `mocks/data/usage.ts`: for each formula version, the codes of
  the raw materials its lines use, consistent with KN-07 as in SRC-06@v1 rows 3–16 and with the
  notes of `mocks/data/formulas.ts` (KR-15 Phenoxyethanol, BL-05 S-002 and S-003, SR-11
  Niacinamide, SZ-02 citric acid and Parfum, ŻM-04 and TN-03 Salicylic Acid). The raw material
  handler derives "Używany w recepturach" (formula number, name, version numbers) and the delete
  rule from it.
- **Rationale**: FR-04 and BR-22 need usage now; full lines with phases and shares are US-03's
  work and its grilling.
- **Alternatives considered**: full formula lines now (would pre-empt US-03's decisions on
  phases and q.s.); a hard-coded `inUse` flag (could not show which formulas).

## R2 – The effective limit and the "to verify" state as pure domain functions

- **Decision**: `domain/ingredient.ts` exports `effectiveLimit(limits, productType)` and
  `toVerify(ingredient)`; the mock computes the list from them and the pages show their result.
  Effective limit: no limit → missing; any numbers → the lowest, its kind (legal on a tie), plus
  `withCondition` when a text condition exists too; only texts → the texts with their kinds;
  only not restricted → not restricted. To verify: a product type with a missing limit, or a
  limit without a verification date.
- **Rationale**: the same rules feed the limit check of US-04 (BR-05, BR-08); unit tests pin
  them now.
- **Alternatives considered**: computing in the page (untestable without rendering; duplicated
  in US-04).

## R3 – Limits as four slots of an ingredient

- **Decision**: an ingredient holds at most one limit per kind (legal, internal) and product
  type (leave-on, rinse-off) (BR-21); a limit's form is a number, a text or not restricted; a
  missing limit is the absence of the slot. The API addresses a slot as
  `/api/ingredients/:id/limits/:kind/:productType` (PUT sets it, DELETE makes it missing, POST
  `…/confirm` renews its verification date).
- **Rationale**: matches FR-28 and the details page's four rows; the P3 derivation gets a clean
  shape (ingredient 1–n limit with a unique key).

## R4 – Who and when (NFR-02) and the initial load

- **Decision**: raw materials, ingredients and limits carry `changed: { by: PersonRef | null,
  at: datetime }`; `by: null` is the initial load, shown as "Wczytanie początkowe". The mock sets
  `by` to the signed-in person on every change. Only the last change is kept (spec Clarifications).
- **Rationale**: the initial load has no person; inventing one would mislead the product owner.

## R5 – Initial data

- **Decision**: 16 raw materials of SRC-03@v1 §Surowce plus one fictitious unused raw material
  (S-017 "D-Pantenol 75 L", Panthenol, BioActiva, 85.00 PLN/kg) and one fictitious ingredient no
  raw material uses (Allantoin, missing), so both deletions can be shown. Limits:

  | INCI | Legal (leave-on / rinse-off) | Internal (leave-on / rinse-off) |
  |---|---|---|
  | Phenoxyethanol | 1.000 / 1.000, "CosIng – zał. V", 2026-09-02 | 0.800 / 1.000, "PR-RD-04 pkt 5.1", 2026-06-15 |
  | Niacinamide | – | 5.000 / 5.000, "PR-RD-04 pkt 5.1", 2026-06-15 |
  | Salicylic Acid | 2.000 / 3.000, "CosIng – zał. III", 2026-09-02 | 2.000 / 3.000, "PR-RD-04 pkt 5.1", 2026-06-15 |
  | Sodium Hyaluronate | – | 2.000 / 2.000, "PR-RD-04 pkt 5.1", 2026-06-15 |
  | Tocopherol | – | 1.000 / 1.000, "wewnętrzny (arkusz limitów)", 2026-09-02 |
  | Glycerin | – | 15.000 / 20.000, "wewnętrzny (arkusz limitów)", 2026-09-02 |
  | Xanthan Gum | – | 1.500 / 1.500, "wewnętrzny (arkusz limitów)", 2026-09-02 |
  | Parfum | "wg IFRA" / "wg IFRA", "certyfikat IFRA dostawcy", 2026-10-15 | – |
  | Citric Acid | – | "q.s. do pH 5,0–5,5" / "q.s.", "wewnętrzny (arkusz limitów)", 2026-09-02 |
  | Aqua, Caprylic/Capric Triglyceride, Cetearyl Alcohol, Glyceryl Stearate, Butyrospermum Parkii Butter | not restricted / not restricted, "decyzja PO 2026-12-03", no date | – |
  | Ethylhexylglycerin, Panthenol, Allantoin | – | – |

  Raw material prices carry the price date 2026-09-02 (the sheet's verification date; the sheet
  has no price date). The not-restricted rows are stored as legal (no maximum in the regulation).
- **Rationale**: FR-03, SRC-02@v1 §5.1 wins over the sheet for internal limits; the procedure
  took effect on 2026-06-15.

## R6 – Codes

- **Decision**: the mock keeps the highest number ever given; a new raw material gets the next
  one (S-018 first), and a deleted code is never given again.

## R7 – Screens and blocks

- **Decision**: lists with `DataTable` (client mode, `tableSearch` in the address): raw
  materials with filters `state` (default `active` applied by the page when the address has
  none) and `supplier`; ingredients with filter `verify`. Details with `PageSection` and `Table`.
  Create and edit with `FormPage` (raw material; ingredient name; one limit), actions with
  `Button` and `ConfirmDialog`, results with `toast`. Polish numbers with `useFormat`.
- **Gaps for ai-factory-core**: no date field in the form block (verification date is a text
  field "RRRR-MM-DD" validated by the schema) and no text field with suggestions (function and
  supplier are plain text). Both go to the notes folder as observations for core.

## R8 – Rights in the mock

- **Decision**: the handlers check the signed-in person's right (`rawMaterials.edit`,
  `ingredients.edit`, `*.view`) and answer 401 without a session and 403 without the right, as a
  real API would; validation errors answer 400 `{ field, message }`, rule refusals 409
  `{ message }` (used in formulas, name taken).
