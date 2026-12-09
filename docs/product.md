# formula-maker (Kreator receptur)

A formula maker for Lumena Cosmetics' R&D department: technologists compose, version and approve
cosmetic formulas in % w/w, check them against sums and concentration limits, and hand the
laboratory a formula sheet for a batch.

## Problem
R&D technologists keep formulas in Excel workbooks, one file per product, copied at every change.
The workbooks check neither the total of 100 % nor the concentration limits. Version numbers
depend on the author's discipline. In 2026 three formulas reached a pilot batch with a total other
than 100 %, and one with a preservative over its limit (SRC-01@v2 §1).

## Users
| User | Goal | Their words |
|---|---|---|
| Technologist | composes formulas, their phases and variants; scales batches | "technolog" (SRC-01@v1) |
| Senior technologist | reviews and approves a variant before the pilot batch; keeps raw materials | "senior technolog", "recenzent" (SRC-01@v1) |
| Head of R&D | decides on deviations from internal limits; may also review | "Kierownik R&D" (SRC-02@v1) |
| Regulatory | keeps the ingredients and their limits; reads full compositions, exports formula sheets | "dział regulacyjny" (SRC-01@v1) |
| Marketing viewer | reads the INCI list of approved versions | "viewer", "marketing" (SRC-01@v1) |

## North Star and input metrics
- North Star: the time from an empty formula to its formula sheet; target at most 2 h, today about
  2 days (SRC-01@v2 §2).
- Inputs: versions approved without a total or limit error (target 100 %); formulas kept in
  formula-maker instead of Excel; variants approved without a return for correction.

## Goals
From SRC-01@v2 §2 (G-1 to G-3) and the product owner's answers of 2026-12-09 (G-4).

- G-1 A technologist goes from an empty formula to its formula sheet in at most 2 hours.
- G-2 Zero formula versions approved with a total error or with a concentration limit exceeded.
- G-3 One source of truth for formulas, their variants and their history, instead of Excel files.
- G-4 Compliance with the legal concentration limits is confirmed at every approval (BR-06).

## Scope
- Raw material catalogue and ingredient dictionary with legal and internal limits per product
  type. The limits are a dictionary kept by hand by regulatory in the first release (product
  grilling 2026-12-03; the CosIng import waits as E6).
- Formulas in phases, with the live total, q.s. water and the limit check.
- Parallel variants, their comparison, and approval with deviations and warning acknowledgements.
- Batch scaling, the formula sheet produced by report-service, and the marketing INCI list. A
  marketing viewer sees approved versions only, as INCI names without shares (BR-19, FR-31).

## Non-goals
- Batch and raw material costs: the ERP computes them, and formula-maker keeps no prices
  (SRC-01@v2 §4.6, CR-002).
- Integration with the ERP and the warehouse, stability and challenge tests, supplier management
  (SRC-01@v2 §5).
- The fragrance allergen declaration, until regulatory supplies the IFRA data (E5).
- User and role administration: people and their roles come from the company user directory (ADR-0002).

## Constraints
- Repository visibility: public (pilot, fictitious data only; core ADR-0046).
- Data: formula compositions are confidential (shares, ingredient totals, suppliers). The names of
  the people who acted are kept as personal data (`docs/data-model.md`).
- Platform: web client (`web/`, prototype v1 on mocks); company sign-in with application roles (ADR-0002); formula sheets
  through the shared report service; a backend against contract 0.x from E4.

## Links
- Requirements: `docs/requirements/requirements.md` (an FR may cite its goal G-n in its Source);
  roadmap: `docs/roadmap.md`; glossary: `docs/GLOSSARY.md`.

## Sources
- SRC-01@v2 – Brief produktu: Kreator receptur; SRC-02@v1 – Procedura tworzenia receptur; product
  grilling 2026-12-03; product owner's answers 2026-12-09 (North Star, G-1 to G-4, scope).
