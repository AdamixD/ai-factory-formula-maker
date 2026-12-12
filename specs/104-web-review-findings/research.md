# Research: The prototype's deferred review findings before P5

## R1 – The repeated wait for the notices (#104 R4-1)

- **Decision**: replace the inline `expect(page.locator('[data-slot="toast"]')).toHaveCount(0, { timeout: 15_000 })` in the test "TN-03 without phase B" with `closeToasts(page)`, the file's helper with the same expectation.
- **Rationale**: one definition of the wait; the helper's timeout and locator are the same, so the test's timing and capture do not change.
- **Alternatives considered**: none.

## R2 – The order of requirement lists (#104 R4-2)

- **Decision**: sort the IDs of each list in the five comments ascending by number (FR-27 before FR-31), keeping ranges ("FR-05…FR-10") where they stand.
- **Rationale**: the finding; lists read in the order of the register.

## R3 – Where `decimalOfShare` lives (#104 R4-3)

- **Decision**: move `decimalOfShare` and `decimalOfThousandths` to `lib/limit-terms.ts` (which imports `thousandthsOf` from `@/domain/decimal`); `approval-terms.ts` imports `decimalOfThousandths` from it for `percentOfThousandths` and exports neither helper.
- **Rationale**: the ingredient limit form is a dictionary screen, whose words live in `limit-terms.ts`; the approval words module should not serve it. Moving the formatting with it keeps one definition and no dependency from the limit words on the approval words; `decimalOfThousandths` is then exported because two modules use it (speckit-analyze I1).
- **Alternatives considered**: moving `decimalOfShare` alone – it would repeat the formatting or import it from `approval-terms.ts`; a shared `lib/decimal-terms.ts` – a new module for two lines, where the finding names `limit-terms.ts`.
