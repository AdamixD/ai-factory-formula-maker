import { z } from "zod";
import { FormulaNumberSchema } from "./formula";
import { AppliedLimitSchema, CheckedIngredientSchema } from "./ingredient";
import { RawMaterialCodeSchema } from "./raw-material";

// The composition of a formula version: phases A–E and their lines (FR-07, FR-08, FR-09; BR-01,
// BR-02, BR-03, BR-13, BR-24; specs/014-formula-editor/data-model.md). Shares are % w/w with at
// most 3 decimals; every sum is computed in integer thousandths of a percent (research.md R1).

export const PHASE_LETTERS = ["A", "B", "C", "D", "E"] as const;
export const PhaseLetterSchema = z.enum(PHASE_LETTERS);
export type PhaseLetter = z.infer<typeof PhaseLetterSchema>;

/** The descriptions of the phases of a new formula (SRC-02@v1 §3.1). */
export const NEW_PHASES: ReadonlyArray<{ letter: PhaseLetter; description: string }> = [
  { letter: "A", description: "wodna" },
  { letter: "B", description: "olejowa" },
  { letter: "C", description: "chłodzenia (cool-down)" },
];

/** 100 % in thousandths. */
export const HUNDRED = 100_000;
/** The tolerance of the total: ±0.01 % (BR-01). */
export const TOLERANCE = 10;

export const toThousandths = (share: number): number => Math.round(share * 1000);
export const fromThousandths = (value: number): number => value / 1000;

const hasThreeDecimals = (value: number) => Math.abs(Math.round(value * 1000) - value * 1000) < 1e-6;

/** A share in % w/w: greater than 0, at most 100, at most 3 decimals (BR-03). */
export const ShareSchema = z
  .number({ error: "Podaj udział, np. 2,5" })
  .gt(0, "Udział musi być większy od 0")
  .max(100, "Udział może wynosić najwyżej 100 %")
  .refine(hasThreeDecimals, "Najwyżej 3 miejsca po przecinku");

export const LineIdSchema = z.string().regex(/^l-\d+$/);

/** The raw material of a line as the catalogue describes it now. */
export const LineRawMaterialSchema = z.object({
  code: RawMaterialCodeSchema,
  tradeName: z.string(),
  inci: z.string(),
  function: z.string(),
  active: z.boolean(),
  /** The catalogue's price in PLN/kg and its date, as they are now (US-07, FR-18). */
  price: z.number(),
  priceDate: z.iso.date(),
});
export type LineRawMaterial = z.infer<typeof LineRawMaterialSchema>;

export const LineSchema = z
  .object({
    id: LineIdSchema,
    rawMaterial: LineRawMaterialSchema,
    /** Null exactly when the line is q.s. */
    share: ShareSchema.nullable(),
    qs: z.boolean(),
  })
  .refine((line) => (line.share === null) === line.qs, { message: "A q.s. line has no share; any other line has one" });
export type Line = z.infer<typeof LineSchema>;

export const PhaseDescriptionSchema = z.string().trim().max(60, "Najwyżej 60 znaków");

export const PhaseSchema = z
  .object({
    letter: PhaseLetterSchema,
    description: PhaseDescriptionSchema,
    lines: z.array(LineSchema),
  })
  .refine((phase) => new Set(phase.lines.map((l) => l.rawMaterial.code)).size === phase.lines.length, {
    message: "A raw material appears at most once in a phase (BR-24)",
  });
export type Phase = z.infer<typeof PhaseSchema>;

export const CompositionSchema = z
  .object({
    number: FormulaNumberSchema,
    version: z.number().int().min(1),
    phases: z.array(PhaseSchema).min(1).max(5),
    /** The ingredients of the lines with the dictionary's limits as they are now (US-04, FR-10). */
    ingredients: z.array(CheckedIngredientSchema),
    /** The limits applied at approval; null for a draft or a submitted version (BR-16). */
    appliedLimits: z.array(AppliedLimitSchema).nullable(),
  })
  .refine((c) => c.phases.every((p, i) => i === 0 || PHASE_LETTERS.indexOf(p.letter) > PHASE_LETTERS.indexOf(c.phases[i - 1]!.letter)), {
    message: "Phases are unique and ordered by letter (BR-13)",
  })
  .refine((c) => c.phases.flatMap((p) => p.lines).filter((l) => l.qs).length <= 1, { message: "At most one q.s. line (BR-02)" });
export type Composition = z.infer<typeof CompositionSchema>;

/** What a line form sends: the share is required unless the line is q.s. (data-model.md › Line input). */
export const LineInputSchema = z
  .object({
    phase: PhaseLetterSchema,
    rawMaterialCode: RawMaterialCodeSchema,
    share: ShareSchema.nullable(),
    qs: z.boolean(),
  })
  .superRefine((input, ctx) => {
    if (input.qs && input.share !== null) ctx.addIssue({ code: "custom", path: ["share"], message: "Linia q.s. nie ma wpisanego udziału" });
    if (!input.qs && input.share === null) ctx.addIssue({ code: "custom", path: ["share"], message: "Podaj udział, np. 2,5" });
  });
export type LineInput = z.infer<typeof LineInputSchema>;

export const PhaseInputSchema = z.object({ description: PhaseDescriptionSchema });
export type PhaseInput = z.infer<typeof PhaseInputSchema>;

export const MoveInputSchema = z.object({ direction: z.enum(["up", "down"]) });
export type MoveDirection = z.infer<typeof MoveInputSchema>["direction"];

/** "2,5" or "2.5" as a number; NaN when it is not a number (the schema then refuses it). */
export function parseShare(text: string): number | null {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") return null;
  return /^\d+(\.\d+)?$/.test(trimmed) ? Number(trimmed) : Number.NaN;
}

/** Water is the raw material whose ingredient is Aqua (BR-02, BR-15; research.md R5). */
export const isWater = (rawMaterial: { inci: string }): boolean => rawMaterial.inci.trim().toLowerCase() === "aqua";

export type TotalStatus = "within" | "missing" | "excess" | "overflow";

export interface Total {
  /** Thousandths of %; with `overflow`, the sum of the lines other than q.s. */
  total: number;
  /** The q.s. line and its computed share in thousandths (null when the others exceed 100 %). */
  qs: { lineId: string; share: number | null } | null;
  status: TotalStatus;
  /** |total − 100 %| in thousandths (the excess of the others with `overflow`). */
  difference: number;
}

/** The total of a composition and the share of its q.s. line (FR-09, BR-01, BR-02; research.md R2). */
export function totalOf(composition: Pick<Composition, "phases">): Total {
  const lines = composition.phases.flatMap((phase) => phase.lines);
  const qsLine = lines.find((line) => line.qs);
  const others = lines.reduce((sum, line) => (line.qs || line.share === null ? sum : sum + toThousandths(line.share)), 0);
  if (qsLine) {
    if (others > HUNDRED) return { total: others, qs: { lineId: qsLine.id, share: null }, status: "overflow", difference: others - HUNDRED };
    return { total: HUNDRED, qs: { lineId: qsLine.id, share: HUNDRED - others }, status: "within", difference: 0 };
  }
  const difference = Math.abs(others - HUNDRED);
  const status: TotalStatus = difference <= TOLERANCE ? "within" : others < HUNDRED ? "missing" : "excess";
  return { total: others, qs: null, status, difference };
}

/** The share a line shows: its own, or the computed one when it is q.s. (null on overflow). */
export function shareOf(line: Line, total: Total): number | null {
  if (!line.qs) return line.share;
  return total.qs?.share == null ? null : fromThousandths(total.qs.share);
}

/** The first letter A–E not used yet, or null when all five are there. */
export function nextLetter(phases: ReadonlyArray<{ letter: PhaseLetter }>): PhaseLetter | null {
  const used = new Set(phases.map((p) => p.letter));
  return PHASE_LETTERS.find((letter) => !used.has(letter)) ?? null;
}

/** The inactive raw materials of a composition, each once, in the order they appear (FR-04). */
export function inactiveRawMaterials(composition: Pick<Composition, "phases">): LineRawMaterial[] {
  const seen = new Map<string, LineRawMaterial>();
  for (const line of composition.phases.flatMap((p) => p.lines)) {
    if (!line.rawMaterial.active && !seen.has(line.rawMaterial.code)) seen.set(line.rawMaterial.code, line.rawMaterial);
  }
  return [...seen.values()];
}
