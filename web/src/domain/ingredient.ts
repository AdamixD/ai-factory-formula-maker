import { z } from "zod";
import { ChangeSchema } from "./change";
import { type ProductType, ProductTypeSchema } from "./formula";

// The ingredient dictionary and its limits (FR-28, FR-29, BR-05, BR-21, BR-23;
// specs/011-raw-material-catalogue/data-model.md and research.md R2, R3).

export const LIMIT_KINDS = ["legal", "internal"] as const;
export const LimitKindSchema = z.enum(LIMIT_KINDS);
export type LimitKind = z.infer<typeof LimitKindSchema>;

/** At most 3 decimals: a share in % w/w (BR-03). */
const hasThreeDecimals = (value: number) => Math.abs(Math.round(value * 1000) - value * 1000) < 1e-6;

export const LimitValueSchema = z
  .number()
  .gt(0, "Limit musi być większy od 0")
  .lte(100, "Limit nie może przekraczać 100 %")
  .refine(hasThreeDecimals, "Najwyżej 3 miejsca po przecinku");

export const LimitFormSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("number"), value: LimitValueSchema }),
  z.object({ type: z.literal("text"), text: z.string().trim().min(1, "Wpisz treść warunku, np. wg IFRA").max(200, "Najwyżej 200 znaków") }),
  z.object({ type: z.literal("not-restricted") }),
]);
export type LimitForm = z.infer<typeof LimitFormSchema>;

export const LimitSchema = z.object({
  kind: LimitKindSchema,
  productType: ProductTypeSchema,
  form: LimitFormSchema,
  source: z.string().trim().min(1).max(200),
  /** The day regulatory last checked the limit; null when nobody has. */
  verifiedAt: z.iso.date().nullable(),
  changed: ChangeSchema,
});
export type Limit = z.infer<typeof LimitSchema>;

export const IngredientIdSchema = z.string().regex(/^[a-z0-9-]+$/);
export const InciSchema = z.string().trim().min(1, "Podaj nazwę INCI").max(120, "Najwyżej 120 znaków");

export const IngredientSchema = z
  .object({
    id: IngredientIdSchema,
    inci: InciSchema,
    limits: z.array(LimitSchema),
    changed: ChangeSchema,
  })
  .refine((i) => new Set(i.limits.map((l) => `${l.kind}/${l.productType}`)).size === i.limits.length, {
    message: "An ingredient has at most one limit per kind and product type (BR-21)",
  });
export type Ingredient = z.infer<typeof IngredientSchema>;

/** The limit that applies to a product type (BR-05), as the dictionary shows it. */
export const EffectiveLimitSchema = z.discriminatedUnion("state", [
  z.object({ state: z.literal("missing") }),
  z.object({ state: z.literal("not-restricted") }),
  /** The lowest number; `withCondition` when a text condition must be acknowledged as well (FR-29). */
  z.object({ state: z.literal("number"), value: z.number(), kind: LimitKindSchema, withCondition: z.boolean() }),
  z.object({ state: z.literal("text"), texts: z.array(z.object({ kind: LimitKindSchema, text: z.string() })).min(1) }),
]);
export type EffectiveLimit = z.infer<typeof EffectiveLimitSchema>;

export function effectiveLimit(limits: readonly Pick<Limit, "kind" | "productType" | "form">[], productType: ProductType): EffectiveLimit {
  const ofType = limits.filter((l) => l.productType === productType);
  if (ofType.length === 0) return { state: "missing" };
  const texts = ofType.flatMap((l) => (l.form.type === "text" ? [{ kind: l.kind, text: l.form.text }] : []));
  const numbers = ofType.flatMap((l) => (l.form.type === "number" ? [{ kind: l.kind, value: l.form.value }] : []));
  if (numbers.length > 0) {
    // the lowest number applies; on a tie the legal one is named (no deviation possible)
    const lowest = numbers.reduce((a, b) => (b.value < a.value || (b.value === a.value && b.kind === "legal") ? b : a));
    return { state: "number", value: lowest.value, kind: lowest.kind, withCondition: texts.length > 0 };
  }
  if (texts.length > 0) return { state: "text", texts: [...texts].sort((a, b) => LIMIT_KINDS.indexOf(a.kind) - LIMIT_KINDS.indexOf(b.kind)) };
  return { state: "not-restricted" };
}

/** The oldest verification date of an ingredient's limits; null when one has none or there is none. */
export function oldestVerification(limits: readonly Limit[]): string | null {
  if (limits.length === 0 || limits.some((l) => l.verifiedAt === null)) return null;
  return limits.map((l) => l.verifiedAt as string).sort()[0] ?? null;
}

/** Waits for regulatory: a product type without a limit, or a limit nobody has verified. */
export function toVerify(limits: readonly Limit[]): boolean {
  return ProductTypeSchema.options.some((type) => effectiveLimit(limits, type).state === "missing") || limits.some((l) => l.verifiedAt === null);
}

/** An ingredient of a composition with the dictionary's limits of both product types (specs/017-limit-check research R2). */
export const CheckedIngredientSchema = z.object({
  id: z.string(),
  inci: z.string(),
  limits: z.array(z.object({ kind: LimitKindSchema, productType: ProductTypeSchema, form: LimitFormSchema })),
});
export type CheckedIngredient = z.infer<typeof CheckedIngredientSchema>;

/** The effective limit of an ingredient recorded with a version at its approval (BR-16). */
export const AppliedLimitSchema = z.object({ inci: z.string(), limit: EffectiveLimitSchema });
export type AppliedLimit = z.infer<typeof AppliedLimitSchema>;

export const IngredientSummarySchema = z.object({
  id: IngredientIdSchema,
  inci: z.string(),
  leaveOn: EffectiveLimitSchema,
  rinseOff: EffectiveLimitSchema,
  verifiedAt: z.iso.date().nullable(),
  toVerify: z.boolean(),
  rawMaterialCount: z.number().int().min(0),
});
export const IngredientSummaryListSchema = z.array(IngredientSummarySchema);
export type IngredientSummary = z.infer<typeof IngredientSummarySchema>;

export function summaryOfIngredient(ingredient: Ingredient, rawMaterialCount: number): IngredientSummary {
  return {
    id: ingredient.id,
    inci: ingredient.inci,
    leaveOn: effectiveLimit(ingredient.limits, "leave-on"),
    rinseOff: effectiveLimit(ingredient.limits, "rinse-off"),
    verifiedAt: oldestVerification(ingredient.limits),
    toVerify: toVerify(ingredient.limits),
    rawMaterialCount,
  };
}

export const IngredientDetailsSchema = z.intersection(
  IngredientSchema,
  z.object({ rawMaterials: z.array(z.object({ code: z.string(), tradeName: z.string(), active: z.boolean() })) }),
);
export type IngredientDetails = z.infer<typeof IngredientDetailsSchema>;

export const IngredientInputSchema = z.object({ inci: InciSchema });
export type IngredientInput = z.infer<typeof IngredientInputSchema>;

/** A date as regulatory enters it: RRRR-MM-DD, a real day, never in the future. */
export function verificationDateSchema(today: string) {
  return z.iso
    .date("Podaj datę w formacie RRRR-MM-DD")
    .refine((value) => value <= today, "Data weryfikacji nie może być z przyszłości");
}

export const LimitSourceSchema = z.string().trim().min(1, "Podaj źródło limitu, np. CosIng – zał. V").max(200, "Najwyżej 200 znaków");

export function limitInputSchema(today: string) {
  return z.object({ form: LimitFormSchema, source: LimitSourceSchema, verifiedAt: verificationDateSchema(today) });
}
export type LimitInput = z.infer<ReturnType<typeof limitInputSchema>>;

/** The id of a new ingredient: its INCI name in lowercase letters, digits and hyphens. */
export function ingredientIdOf(inci: string): string {
  return inci
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/ł/g, "l")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

/** Two INCI names are the same ignoring case and surrounding spaces (FR-28, spec FR-011). */
export const sameInci = (a: string, b: string) => a.trim().toLowerCase() === b.trim().toLowerCase();
