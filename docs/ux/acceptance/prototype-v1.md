# Prototype v1 – acceptance

- Date: 2026-12-05
- Commit shown: 92c03b33fb1beda70dc7f6da6d06d3ed0ec04610 (develop), tag `prototype-v1`
- Product owner: Marta Zielińska (Product Owner, R&D), through the PO-proxy session
- Shown by: agent (developer session): the screenshots of the end-to-end tests and the quickstart
  of each spec, then a live walkthrough on the dev server of the flows the product owner chose:
  (i) KN-07 variants v3 A and v3 B, their totals, comparison and the refused submission of v3 A;
  (ii) water q.s., a deviation request, submission, approval refused by the internal limit, the
  deviation accepted and the approval; (iii) the formula sheet at 250 kg and the marketing INCI
  list; (iv) a new formula whose only draft is discarded and whose number is then refused

## Sources
| Source | Title | Used by |
|---|---|---|
| SRC-01@v2 | Brief produktu: Kreator receptur | FR-05, FR-06, FR-09, FR-10, FR-13, FR-14, FR-17, FR-19, FR-20, FR-30, FR-31, FR-32, FR-33 |
| SRC-02@v1 | Procedura tworzenia receptur | FR-03, FR-06, FR-07, FR-08, FR-09, FR-10, FR-12, FR-13, FR-14, FR-15, FR-17, FR-19, FR-25, FR-27, FR-28, FR-32 |
| SRC-03@v1 | Surowce i limity | FR-03, FR-28, FR-29, FR-30 |
| SRC-04@v1 | Notatki ze spotkania R&D – 2026-11-24 | FR-07, FR-08, FR-13, FR-15, FR-17, FR-22, FR-30 |
| SRC-06@v1 | KN-07 Krem nawilżający 50 ml – wersja 3 (TW, 14.10) | FR-09 |

## Stories
| ID | Story | FR | Outcome | Notes |
|---|---|---|---|---|
| US-01 | Walking skeleton: layout, navigation, role switch and formula list on mocks | FR-05, FR-20 | accepted | – |
| US-02 | Raw material catalogue and ingredient dictionary with limits | FR-03, FR-04, FR-28 | accepted | – |
| US-03 | Create a formula and edit its phases and lines with the live total and water q.s. | FR-06, FR-07, FR-08, FR-09 | accepted | fix before P3 (T-03): the line dialog's content runs past the dialog card with the q.s. error (#15 R7-1) |
| US-04 | Live limit check per ingredient with warnings, product type changes and the compliance flag | FR-10, FR-25, FR-27, FR-29 | accepted | – |
| US-05 | Submit, withdraw, approve or return a version, with limit blocks and deviations | FR-12, FR-13, FR-14, FR-15 | accepted | fix before P3 (T-03): a version with a pending deviation request is missing from the list filter "W toku" (#27 R3-3) |
| US-06 | Parallel variants of a formula and the side-by-side comparison of two variants | FR-32, FR-33 | accepted | accepted after the walkthrough (i): KN-07 v3 A totals 99,980 % as in SRC-06 (water typed, not q.s.) and cannot be submitted (FR-12); the comparison shows both totals without a marker, so a different-total marker is a change request (CR-005) |
| US-07 | Batch scaling | FR-17 | accepted | – |
| US-08 | Formula sheet preview and marketing view | FR-19, FR-31 | accepted | – |
| US-09 | Copy a formula, take over and discard a draft | FR-22, FR-23, FR-35 | accepted | – |
| T-01 | Remove the batch cost and the raw material prices from the prototype and its sample data | FR-30 | accepted | – |

## Decisions
- Prototype v1 is accepted as the evidence for the P3 data model and contract (product owner).
- Before P3, one task T-03 (#46): the unstable e2e capture #43, the line dialog overflow #15 R7-1,
  the pending-deviation filter #27 R3-3 and the different-total marker of CR-005 (product owner).
- Folded into P3: #7, #25, #32 R3-2, #35 R3-1 and #39 R3-5, the last as a wording change request
  of FR-25 (product owner).
- Later, until the screen concerned next changes and at the latest before P5: the other deferred
  review findings (T-04) and the unit test warning #41 (T-05); none is dropped (product owner).
  #27 R3-7 (the e2e time before the sample history) was already done in US-06 (PR #33).
- #21 R2-1 and R2-4 no longer apply after T-01 (product owner).
- #30: beside "Suma mas" and "Różnica" an incomplete batch reads "niepełna – brak udziału wody
  q.s." (product owner; built with T-04).
- #9 R4-1 and R4-4 need the UI catalogue: requested from ai-factory-core (product owner).
- Quickstarts out of date (product owner asked for a fix; specs are immutable, constitution II,
  so they are listed here instead): `specs/006-walking-skeleton/quickstart.md` step 2 ("Surowce"
  now opens the raw material catalogue of US-02, not "Ekran w przygotowaniu");
  `specs/011-raw-material-catalogue/quickstart.md` step 3 (a new raw material has no price or
  price date since T-01); `specs/018-batch-scaling/quickstart.md` step 2 (no batch cost since
  T-01, CR-002).

## Changes requested
- CR-005: the comparison of two versions or variants marks a different total, "inna suma +0,020"
  (right minus left) (FR-33 → FR-36).
