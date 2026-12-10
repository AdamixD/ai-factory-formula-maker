import { z } from "zod";
import { HUNDRED, PositiveSharePercentSchema, percentOf, SharePercentSchema, ShareSumSchema, thousandthsOf } from "./decimal";
import { AppliedLimitSchema, IngredientCheckSchema, inciKey } from "./ingredient";

// The composition of a formula version: phases A–E and their lines, with the live total and the
// limit check (FR-07…FR-10; BR-01, BR-02, BR-03, BR-13, BR-24) in the shapes of
// contracts/openapi.yaml (Composition, Phase, FormulaLine, Total, FormulaLineInput). Shares are
// decimal strings; every sum is an integer of thousandths of a percent (./decimal.ts).

/** The phase letters as the API writes them; the screens show them as A–E (BR-13). */
export const PHASE_LETTERS = ["a", "b", "c", "d", "e"] as const;
export const PhaseLetterSchema = z.enum(PHASE_LETTERS);
export type PhaseLetter = z.infer<typeof PhaseLetterSchema>;

/** "a" → "A": a phase letter as the screens show it. */
export const phaseLabel = (letter: PhaseLetter): string => letter.toUpperCase();

/** The descriptions of the phases of a new formula (SRC-02@v1 §3.1). */
export const NEW_PHASES: ReadonlyArray<{ phaseLetterCode: PhaseLetter; phaseDesc: string }> = [
  { phaseLetterCode: "a", phaseDesc: "wodna" },
  { phaseLetterCode: "b", phaseDesc: "olejowa" },
  { phaseLetterCode: "c", phaseDesc: "chłodzenia (cool-down)" },
];

/** The tolerance of the total: ±0.01 % (BR-01). */
export const TOLERANCE = 10;

export const RawMaterialCodeSchema = z.string().regex(/^S-\d{3,}$/);
export const RawMaterialStatusSchema = z.enum(["active", "inactive"]);
export type RawMaterialStatus = z.infer<typeof RawMaterialStatusSchema>;

/** The raw material of a line as the catalogue describes it now (contract LineRawMaterial). */
export const LineRawMaterialSchema = z.object({
  id: z.uuid(),
  rawMaterialCode: RawMaterialCodeSchema,
  tradeName: z.string(),
  inciName: z.string(),
  functionDesc: z.string(),
  rawMaterialStatusCode: RawMaterialStatusSchema,
});
export type LineRawMaterial = z.infer<typeof LineRawMaterialSchema>;

/** A formula line; the q.s. line answers its computed share, null when the other lines exceed 100 %. */
export const FormulaLineSchema = z.object({
  id: z.uuid(),
  rawMaterial: LineRawMaterialSchema,
  lineSharePct: SharePercentSchema.nullable(),
  qsFlag: z.boolean(),
});
export type FormulaLine = z.infer<typeof FormulaLineSchema>;

export const PhaseDescSchema = z.string().trim().max(60, "Najwyżej 60 znaków");

export const PhaseSchema = z.object({
  id: z.uuid(),
  phaseLetterCode: PhaseLetterSchema,
  phaseDesc: z.string().max(60),
  lines: z.array(FormulaLineSchema),
});
export type Phase = z.infer<typeof PhaseSchema>;

export const TOTAL_STATES = ["within", "missing", "excess", "overflow"] as const;
export type TotalStatus = (typeof TOTAL_STATES)[number];

/** The total of a version's lines (contract Total). */
export const TotalSchema = z.object({
  /** With `overflow`, the sum of the lines other than q.s. */
  totalSharePct: ShareSumSchema,
  status: z.enum(TOTAL_STATES),
  /** The distance from 100 % (the excess of the others with `overflow`). */
  differenceSharePct: ShareSumSchema,
  /** The computed share of the q.s. line; null without one or on overflow. */
  qsSharePct: SharePercentSchema.nullable(),
});
export type Total = z.infer<typeof TotalSchema>;

export const CompositionSchema = z.object({
  formulaVersionId: z.uuid(),
  phases: z.array(PhaseSchema).min(1).max(5),
  total: TotalSchema,
  /** The limit check of each ingredient for the version's product type (FR-10). */
  checks: z.array(IngredientCheckSchema),
  /** The limits applied at approval; null for a version never approved (BR-16). */
  appliedLimits: z.array(AppliedLimitSchema).nullable(),
});
export type Composition = z.infer<typeof CompositionSchema>;

/**
 * A line form: the share is required unless the line is q.s., which has none (BR-02; vector
 * `line-share`). A refusal points to `lineSharePct`.
 */
export const FormulaLineInputSchema = z
  .object({
    phaseLetterCode: PhaseLetterSchema,
    rawMaterialId: z.uuid({ error: "Wybierz surowiec z listy" }),
    lineSharePct: PositiveSharePercentSchema.nullable(),
    qsFlag: z.boolean(),
  })
  .superRefine((input, ctx) => {
    if (input.qsFlag && input.lineSharePct !== null) {
      ctx.addIssue({ code: "custom", path: ["lineSharePct"], message: "Linia q.s. nie ma wpisanego udziału", params: { code: "qs-line-share-given" } });
    }
    if (!input.qsFlag && input.lineSharePct === null) {
      ctx.addIssue({ code: "custom", path: ["lineSharePct"], message: "Podaj udział, np. 2,5", params: { code: "line-share-missing" } });
    }
  });
export type FormulaLineInput = z.infer<typeof FormulaLineInputSchema>;

export const PhaseInputSchema = z.object({ phaseDesc: PhaseDescSchema });
export type PhaseInput = z.infer<typeof PhaseInputSchema>;

export const MoveInputSchema = z.object({ direction: z.enum(["up", "down"]) });
export type MoveDirection = z.infer<typeof MoveInputSchema>["direction"];

/** Water is the raw material whose ingredient is Aqua (BR-02, BR-15). */
export const isWater = (rawMaterial: { inciName: string }): boolean => inciKey(rawMaterial.inciName) === "aqua";

type Shared = { lineSharePct: string | null; qsFlag: boolean };

/** The total of lines in thousandths: the lines other than q.s., the q.s. share (null on overflow) and the status (FR-09, BR-01, BR-02). */
export function sumOf(lines: readonly Shared[]): { total: number; qs: number | null; status: TotalStatus; difference: number; hasQs: boolean } {
  const hasQs = lines.some((line) => line.qsFlag);
  const others = lines.reduce((sum, line) => (line.qsFlag || line.lineSharePct === null ? sum : sum + thousandthsOf(line.lineSharePct)), 0);
  if (hasQs) {
    if (others > HUNDRED) return { total: others, qs: null, status: "overflow", difference: others - HUNDRED, hasQs };
    return { total: HUNDRED, qs: HUNDRED - others, status: "within", difference: 0, hasQs };
  }
  const difference = Math.abs(others - HUNDRED);
  const status: TotalStatus = difference <= TOLERANCE ? "within" : others < HUNDRED ? "missing" : "excess";
  return { total: others, qs: null, status, difference, hasQs };
}

/** The total of a composition's lines as the API answers it (contract Total). */
export function totalOf(composition: { phases: ReadonlyArray<{ lines: readonly Shared[] }> }): Total {
  const sum = sumOf(composition.phases.flatMap((phase) => phase.lines));
  return {
    totalSharePct: percentOf(sum.total),
    status: sum.status,
    differenceSharePct: percentOf(sum.difference),
    qsSharePct: sum.qs === null ? null : percentOf(sum.qs),
  };
}

/** A line's share in thousandths: its own, or the computed one when it is q.s.; null when it has none. */
export const shareOf = (line: Pick<FormulaLine, "lineSharePct">): number | null => (line.lineSharePct === null ? null : thousandthsOf(line.lineSharePct));

/** The first letter a–e not used yet, or null when all five are there (BR-13; vector `phase-letters`). */
export function nextLetter(letters: readonly PhaseLetter[]): PhaseLetter | null {
  return PHASE_LETTERS.find((letter) => !letters.includes(letter)) ?? null;
}

/** Why the q.s. lines of a version are refused (BR-02; vector `qs-line`): one that is not water, or a second one. */
export function qsLineRefusal(lines: ReadonlyArray<{ inciName: string; qsFlag: boolean }>): "qs-line-second" | "qs-line-not-water" | null {
  const qs = lines.filter((line) => line.qsFlag);
  if (qs.some((line) => !isWater(line))) return "qs-line-not-water";
  return qs.length > 1 ? "qs-line-second" : null;
}

/** Whether a raw material appears twice in one phase (BR-24; vector `raw-material-once-per-phase`). */
export function twiceInPhase(lines: ReadonlyArray<{ phaseLetterCode: PhaseLetter; rawMaterialId: string }>): boolean {
  return new Set(lines.map((line) => `${line.phaseLetterCode}/${line.rawMaterialId}`)).size < lines.length;
}

/** The inactive raw materials of a composition, each once, in the order they appear (FR-04). */
export function inactiveRawMaterials(composition: Pick<Composition, "phases">): LineRawMaterial[] {
  const seen = new Map<string, LineRawMaterial>();
  for (const line of composition.phases.flatMap((p) => p.lines)) {
    if (line.rawMaterial.rawMaterialStatusCode === "inactive" && !seen.has(line.rawMaterial.id)) seen.set(line.rawMaterial.id, line.rawMaterial);
  }
  return [...seen.values()];
}
