import { z } from "zod";
import { nonBlankText, PositiveSharePercentSchema, SharePercentSchema, thousandthsOf } from "./decimal";
import { type ProductType, ProductTypeSchema, PRODUCT_TYPES } from "./product-type";
import { UserRefSchema } from "./user";

// The ingredient dictionary and its limits (FR-28, FR-29, FR-39, BR-05, BR-21, BR-23) in the
// shapes of contracts/openapi.yaml (Ingredient, Limit, LimitForm, EffectiveLimit).

export const LIMIT_KINDS = ["legal", "internal"] as const;
export const LimitKindSchema = z.enum(LIMIT_KINDS);
export type LimitKind = z.infer<typeof LimitKindSchema>;

export const LIMIT_FORM_TYPES = ["number", "text", "not_restricted"] as const;
export const LimitFormTypeSchema = z.enum(LIMIT_FORM_TYPES);
export type LimitFormType = z.infer<typeof LimitFormTypeSchema>;

const blank = (text: string | null | undefined) => (text ?? "").trim() === "";

/**
 * A number, a text condition or not restricted (FR-28; vector `limit-form`): a number has a value and
 * no condition, a text condition a non-blank text and no value, a limit that is not restricted
 * neither. A refusal points to `maxSharePct` or `conditionDesc`.
 */
export const LimitFormSchema = z
  .object({
    limitFormCode: LimitFormTypeSchema,
    maxSharePct: PositiveSharePercentSchema.nullish(),
    conditionDesc: z.string().max(200, "Najwyżej 200 znaków").nullish(),
  })
  .superRefine((form, ctx) => {
    const refuse = (path: "maxSharePct" | "conditionDesc", code: string, message: string) => ctx.addIssue({ code: "custom", path: [path], message, params: { code } });
    const value = form.maxSharePct ?? null;
    const condition = form.conditionDesc ?? null;
    if (form.limitFormCode === "number" && value === null) refuse("maxSharePct", "limit-value-missing", "Podaj limit, np. 0,800");
    if (form.limitFormCode !== "number" && value !== null) refuse("maxSharePct", "limit-value-not-allowed", "Ten rodzaj limitu nie ma wartości");
    if (form.limitFormCode === "text" && blank(condition)) refuse("conditionDesc", "limit-condition-missing", "Wpisz treść warunku, np. wg IFRA");
    if (form.limitFormCode !== "text" && condition !== null) refuse("conditionDesc", "limit-condition-not-allowed", "Ten rodzaj limitu nie ma warunku");
  });
export type LimitForm = z.infer<typeof LimitFormSchema>;

/** A limit's source: not blank, stored without outer whitespace (vector `limit-source`). */
export const LimitSourceSchema = nonBlankText("limit-source-blank", "Podaj źródło limitu, np. CosIng – zał. V", 200);

/** A date as regulatory enters it: RRRR-MM-DD, a real day, never after `today` (vector `verification-date`). */
export function verificationDateSchema(today: string) {
  return z.iso
    .date("Podaj datę w formacie RRRR-MM-DD")
    .refine((value) => value <= today, { message: "Data weryfikacji nie może być z przyszłości", params: { code: "verification-date-in-future" } });
}

/** What regulatory saves for a limit (contract LimitInput). */
export function limitInputSchema(today: string) {
  return z.intersection(LimitFormSchema, z.object({ sourceDesc: LimitSourceSchema, verificationDate: verificationDateSchema(today) }));
}
export type LimitInput = z.infer<ReturnType<typeof limitInputSchema>>;

export const LimitSchema = z.object({
  limitKindCode: LimitKindSchema,
  productTypeCode: ProductTypeSchema,
  limitFormCode: LimitFormTypeSchema,
  maxSharePct: PositiveSharePercentSchema.nullable(),
  conditionDesc: z.string().max(200).nullable(),
  sourceDesc: z.string().min(1).max(200),
  /** The day regulatory last checked the limit; null when nobody has. */
  verificationDate: z.iso.date().nullable(),
  /** Who last changed it; the System user for the initial load (FR-03, NFR-02). */
  changedBy: UserRefSchema,
  lastChangeTs: z.iso.datetime({ offset: true }),
});
export type Limit = z.infer<typeof LimitSchema>;

/** A slot of the dictionary: the limit of one kind for one product type. */
export const sameSlot = (a: Pick<Limit, "limitKindCode" | "productTypeCode">, b: Pick<Limit, "limitKindCode" | "productTypeCode">) =>
  a.limitKindCode === b.limitKindCode && a.productTypeCode === b.productTypeCode;

/** The form of a recorded limit (contract LimitForm). */
export const formOf = (limit: Pick<Limit, "limitFormCode" | "maxSharePct" | "conditionDesc">): LimitForm => ({
  limitFormCode: limit.limitFormCode,
  maxSharePct: limit.maxSharePct,
  conditionDesc: limit.conditionDesc,
});

export const EffectiveLimitConditionSchema = z.object({ limitKindCode: LimitKindSchema, conditionDesc: z.string().max(200) });
export type EffectiveLimitCondition = z.infer<typeof EffectiveLimitConditionSchema>;

/**
 * The limit that applies to a product type (BR-05): the lowest number with its kind, a text
 * condition, not restricted or missing; `conditions` are the text conditions to acknowledge as
 * well, legal first (FR-29).
 */
export const EffectiveLimitSchema = z.object({
  appliedLimitStateCode: z.enum(["missing", "not_restricted", "number", "text"]),
  maxSharePct: PositiveSharePercentSchema.nullish(),
  limitKindCode: LimitKindSchema.nullish(),
  conditions: z.array(EffectiveLimitConditionSchema).optional(),
});
export type EffectiveLimit = z.infer<typeof EffectiveLimitSchema>;

/** The lowest numeric limit of an effective limit in thousandths of %, with its kind; null for any other state. */
export function numericLimit(limit: EffectiveLimit): { value: number; kind: LimitKind } | null {
  if (limit.appliedLimitStateCode !== "number" || !limit.maxSharePct || !limit.limitKindCode) return null;
  return { value: thousandthsOf(limit.maxSharePct), kind: limit.limitKindCode };
}

type Slot = Pick<Limit, "limitKindCode" | "productTypeCode" | "limitFormCode" | "maxSharePct" | "conditionDesc">;

export function effectiveLimit(limits: readonly Slot[], productType: ProductType): EffectiveLimit {
  const ofType = limits.filter((l) => l.productTypeCode === productType);
  if (ofType.length === 0) return { appliedLimitStateCode: "missing", conditions: [] };
  const conditions = ofType
    .flatMap((l) => (l.limitFormCode === "text" && l.conditionDesc ? [{ limitKindCode: l.limitKindCode, conditionDesc: l.conditionDesc }] : []))
    .sort((a, b) => LIMIT_KINDS.indexOf(a.limitKindCode) - LIMIT_KINDS.indexOf(b.limitKindCode));
  const numbers = ofType.flatMap((l) => (l.limitFormCode === "number" && l.maxSharePct ? [{ kind: l.limitKindCode, value: l.maxSharePct }] : []));
  if (numbers.length > 0) {
    // the lowest number applies; on a tie the legal one is named (no deviation possible)
    const lowest = numbers.reduce((a, b) => {
      const [x, y] = [thousandthsOf(a.value), thousandthsOf(b.value)];
      return y < x || (y === x && b.kind === "legal") ? b : a;
    });
    return { appliedLimitStateCode: "number", maxSharePct: lowest.value, limitKindCode: lowest.kind, conditions };
  }
  if (conditions.length > 0) return { appliedLimitStateCode: "text", conditions };
  return { appliedLimitStateCode: "not_restricted", conditions: [] };
}

/** The oldest verification date of an ingredient's limits; null when one has none or there is none. */
export function oldestVerification(limits: readonly Pick<Limit, "verificationDate">[]): string | null {
  if (limits.length === 0 || limits.some((l) => l.verificationDate === null)) return null;
  return limits.map((l) => l.verificationDate as string).sort()[0] ?? null;
}

/** Waits for regulatory: a product type without a limit, or a limit nobody has verified. */
export function toVerify(limits: readonly (Slot & Pick<Limit, "verificationDate">)[]): boolean {
  return PRODUCT_TYPES.some((type) => effectiveLimit(limits, type).appliedLimitStateCode === "missing") || limits.some((l) => l.verificationDate === null);
}

/** The limit an ingredient total exceeds and by how much (FR-10; contract ExceededLimit). */
export const ExceededLimitSchema = z.object({ limitKindCode: LimitKindSchema, maxSharePct: PositiveSharePercentSchema, excessSharePct: SharePercentSchema });
export type ExceededLimit = z.infer<typeof ExceededLimitSchema>;

/**
 * The limit check of one ingredient of a version (FR-10, FR-29; contract IngredientCheck): its total
 * over every line, a q.s. line with its computed share; the limit that applies for the product type
 * (BR-05); the limit exceeded, the legal one when the total is above it; and a missing limit or a
 * text condition the approver must acknowledge (BR-08).
 */
export const IngredientCheckSchema = z.object({
  ingredientId: z.uuid(),
  inciName: z.string(),
  ingredientTotalSharePct: SharePercentSchema,
  limit: EffectiveLimitSchema,
  exceeded: ExceededLimitSchema.nullable(),
  limitWarningCode: z.enum(["missing", "text"]).nullable(),
});
export type IngredientCheck = z.infer<typeof IngredientCheckSchema>;

/** An effective limit recorded with a version at its approval (BR-16; contract AppliedLimit). */
export const AppliedLimitSchema = z.object({ ingredientId: z.uuid(), inciName: z.string(), limit: EffectiveLimitSchema });
export type AppliedLimit = z.infer<typeof AppliedLimitSchema>;

/** An ingredient's INCI name: not blank, stored without outer whitespace (FR-28; vector `inci-name`). */
export const InciNameSchema = nonBlankText("inci-name-blank", "Podaj nazwę INCI", 120);

export const IngredientInputSchema = z.object({ inciName: InciNameSchema });
export type IngredientInput = z.infer<typeof IngredientInputSchema>;

/** A raw material that consists of an ingredient (contract IngredientRawMaterial). */
export const IngredientRawMaterialSchema = z.object({
  id: z.uuid(),
  rawMaterialCode: z.string().regex(/^S-\d{3,}$/),
  tradeName: z.string(),
  rawMaterialStatusCode: z.enum(["active", "inactive"]),
});

export const IngredientSchema = z
  .object({
    id: z.uuid(),
    inciName: z.string().min(1).max(120),
    limits: z.array(LimitSchema),
    changedBy: UserRefSchema,
    lastChangeTs: z.iso.datetime({ offset: true }),
    rawMaterials: z.array(IngredientRawMaterialSchema),
  })
  .refine((i) => i.limits.every((l, n) => i.limits.findIndex((other) => sameSlot(other, l)) === n), {
    message: "An ingredient has at most one limit per kind and product type (BR-21)",
  });
export type Ingredient = z.infer<typeof IngredientSchema>;

export const IngredientSummarySchema = z.object({
  id: z.uuid(),
  inciName: z.string(),
  leaveOn: EffectiveLimitSchema,
  rinseOff: EffectiveLimitSchema,
  verificationDate: z.iso.date().nullable(),
  toVerify: z.boolean(),
  rawMaterialCount: z.number().int().min(0),
});
export const IngredientSummaryListSchema = z.array(IngredientSummarySchema);
export type IngredientSummary = z.infer<typeof IngredientSummarySchema>;

export function summaryOfIngredient(ingredient: Pick<Ingredient, "id" | "inciName" | "limits">, rawMaterialCount: number): IngredientSummary {
  return {
    id: ingredient.id,
    inciName: ingredient.inciName,
    leaveOn: effectiveLimit(ingredient.limits, "leave_on"),
    rinseOff: effectiveLimit(ingredient.limits, "rinse_off"),
    verificationDate: oldestVerification(ingredient.limits),
    toVerify: toVerify(ingredient.limits),
    rawMaterialCount,
  };
}

/** A version in force that a limit change would flag (contract AffectedVersion). */
export const AffectedVersionSchema = z.object({ formulaId: z.uuid(), formulaNum: z.string(), versionSeqNum: z.number().int().min(1) });
export type AffectedVersion = z.infer<typeof AffectedVersionSchema>;

/** Two INCI names are the same ignoring case and surrounding spaces (FR-28). */
export const sameInci = (a: string, b: string) => inciKey(a) === inciKey(b);

/** The key of an INCI name: one ingredient however its name is cased or spaced (FR-28). */
export const inciKey = (inci: string) => inci.trim().toLowerCase();
