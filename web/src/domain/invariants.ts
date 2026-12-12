import type { z } from "zod";
import { CommentSchema, DeviationDecisionInputSchema } from "./approval";
import { FormulaLineInputSchema, nextLetter, type PhaseLetter, qsLineRefusal, sumOf, twiceInPhase } from "./composition";
import { BATCH_SIZE_CODES, BatchSizeSchema, PositiveSharePercentSchema, SHARE_CODES, WHOLE_GRAM_BATCH_SIZE_CODES, WholeGramBatchSizeSchema } from "./decimal";
import { formulaNumberTaken } from "./draft";
import { FormulaNameSchema } from "./formula";
import { IngredientInputSchema, LimitFormSchema, LimitSourceSchema, verificationDateSchema } from "./ingredient";
import { RawMaterialInputSchema } from "./raw-material";

// The invariant registry (ai-factory-core FR-29, ADR-0016): each vector file of the product's
// tests/vectors/ by its invariant name, mapped to the check that runs its cases. The runner
// (src/domain/invariants.test.ts) fails on a vector file without an entry and on an entry
// without a file. An entry only wraps the domain export the app itself uses (a schema with
// zodCheck, or a function) and translates its outcome into an error code; the rule itself never
// lives here. The backend mirrors this registry in api/app/invariants.py.

export type CheckResult = { valid: true } | { valid: false; errorCode: string };
export type Check = (input: unknown) => CheckResult;

/** Error codes by Zod issue code (`too_small`, `too_big`, `invalid_format`, `invalid_type`, …). */
export type IssueCodes = Partial<Record<z.core.$ZodIssue["code"], string>>;

/**
 * Check an input with a domain schema. The first issue becomes the error code: a `refine` names
 * its own code with `params: { code }`, any other issue takes the code mapped from its Zod issue
 * code. An issue without a code throws, so a vector never passes by accident.
 */
export function zodCheck(schema: z.ZodType, codes: IssueCodes = {}): Check {
  return (input) => {
    const result = schema.safeParse(input);
    if (result.success) return { valid: true };
    const issue = result.error.issues[0];
    if (!issue) throw new Error("Zod reported a failure without an issue");
    const own: unknown = issue.code === "custom" ? issue.params?.code : undefined;
    const errorCode = typeof own === "string" ? own : codes[issue.code];
    if (!errorCode) {
      throw new Error(
        `No error code for the Zod issue "${issue.code}" at ${JSON.stringify(issue.path)} (${issue.message}): ` +
          "map it in the entry's codes or give the refine params.code",
      );
    }
    return { valid: false, errorCode };
  };
}

/** A check from a function that names the broken condition's code, or null when the input is valid. */
const refusalCheck =
  <T>(refusal: (input: T) => string | null): Check =>
  (input) => {
    const code = refusal(input as T);
    return code === null ? { valid: true } : { valid: false, errorCode: code };
  };

const TOTAL_CODES = { within: null, missing: "total-missing", excess: "total-excess", overflow: "total-overflow" } as const;

export const invariants: Record<string, Check> = {
  "approval-text": zodCheck(CommentSchema),
  "batch-size": zodCheck(BatchSizeSchema, BATCH_SIZE_CODES),
  "decision-comment": zodCheck(DeviationDecisionInputSchema),
  "export-batch-size": zodCheck(WholeGramBatchSizeSchema, WHOLE_GRAM_BATCH_SIZE_CODES),
  "formula-name": zodCheck(FormulaNameSchema),
  "formula-number-unique": refusalCheck((input: { formulaNum: string; formulas: Array<{ formulaNum: string }> }) =>
    formulaNumberTaken(input.formulaNum, input.formulas) ? "formula-number-taken" : null,
  ),
  "formula-total": refusalCheck((input: { lines: Array<{ lineSharePct: string | null; qsFlag: boolean }> }) => TOTAL_CODES[sumOf(input.lines).status]),
  "inci-name": zodCheck(IngredientInputSchema),
  "limit-form": zodCheck(LimitFormSchema),
  "limit-source": (input) => zodCheck(LimitSourceSchema)((input as { sourceDesc: unknown }).sourceDesc),
  "line-share": zodCheck(FormulaLineInputSchema),
  "phase-letters": refusalCheck((input: { phaseLetterCodes: PhaseLetter[] }) => (nextLetter(input.phaseLetterCodes) === null ? "phase-limit-reached" : null)),
  "qs-line": refusalCheck((input: { lines: Array<{ inciName: string; qsFlag: boolean }> }) => qsLineRefusal(input.lines)),
  "raw-material-once-per-phase": refusalCheck((input: { lines: Array<{ phaseLetterCode: PhaseLetter; rawMaterialId: string }> }) =>
    twiceInPhase(input.lines) ? "raw-material-twice-in-phase" : null,
  ),
  "raw-material-text": zodCheck(RawMaterialInputSchema.shape.tradeName),
  share: zodCheck(PositiveSharePercentSchema, SHARE_CODES),
  "verification-date": (input) => {
    const { verificationDate, today } = input as { verificationDate: string; today: string };
    return zodCheck(verificationDateSchema(today))(verificationDate);
  },
};
