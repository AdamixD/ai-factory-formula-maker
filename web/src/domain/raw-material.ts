import { z } from "zod";
import { ChangeSchema } from "./change";
import { IngredientIdSchema } from "./ingredient";

// The raw material catalogue (FR-02, FR-04, BR-14, BR-15, BR-22;
// specs/011-raw-material-catalogue/data-model.md › Raw material).

/** S-001, S-002 …: assigned by the system and never given again. */
export const RawMaterialCodeSchema = z.string().regex(/^S-\d{3,}$/);

const hasTwoDecimals = (value: number) => Math.abs(Math.round(value * 100) - value * 100) < 1e-6;

export const PriceSchema = z.number().gt(0, "Cena musi być większa od 0").refine(hasTwoDecimals, "Najwyżej 2 miejsca po przecinku");

export const CompositionItemSchema = z.object({
  ingredientId: IngredientIdSchema,
  inci: z.string(),
  /** % of the raw material; 100 in the first release (BR-15). */
  share: z.literal(100),
});

export const RawMaterialSchema = z.object({
  code: RawMaterialCodeSchema,
  tradeName: z.string().trim().min(1).max(120),
  function: z.string().trim().min(1).max(80),
  supplier: z.string().trim().min(1).max(120),
  /** PLN/kg. */
  price: PriceSchema,
  priceDate: z.iso.date(),
  active: z.boolean(),
  composition: z.array(CompositionItemSchema).length(1),
  changed: ChangeSchema,
});
export type RawMaterial = z.infer<typeof RawMaterialSchema>;

export const RawMaterialSummarySchema = z.object({
  code: RawMaterialCodeSchema,
  tradeName: z.string(),
  inci: z.string(),
  function: z.string(),
  supplier: z.string(),
  price: z.number(),
  priceDate: z.iso.date(),
  active: z.boolean(),
  inUse: z.boolean(),
});
export const RawMaterialSummaryListSchema = z.array(RawMaterialSummarySchema);
export type RawMaterialSummary = z.infer<typeof RawMaterialSummarySchema>;

/** A formula whose versions use a raw material (R1). */
export const UsageSchema = z.object({ number: z.string(), name: z.string(), versions: z.array(z.number().int().min(1)).min(1) });
export type Usage = z.infer<typeof UsageSchema>;

export const RawMaterialDetailsSchema = RawMaterialSchema.extend({ usedIn: z.array(UsageSchema) });
export type RawMaterialDetails = z.infer<typeof RawMaterialDetailsSchema>;

export function summaryOfRawMaterial(rawMaterial: RawMaterial, inUse: boolean): RawMaterialSummary {
  return {
    code: rawMaterial.code,
    tradeName: rawMaterial.tradeName,
    inci: rawMaterial.composition[0]?.inci ?? "",
    function: rawMaterial.function,
    supplier: rawMaterial.supplier,
    price: rawMaterial.price,
    priceDate: rawMaterial.priceDate,
    active: rawMaterial.active,
    inUse,
  };
}

export const RawMaterialInputSchema = z.object({
  tradeName: z.string().trim().min(1, "Podaj nazwę handlową").max(120, "Najwyżej 120 znaków"),
  function: z.string().trim().min(1, "Podaj funkcję, np. humektant").max(80, "Najwyżej 80 znaków"),
  supplier: z.string().trim().min(1, "Podaj dostawcę").max(120, "Najwyżej 120 znaków"),
  price: PriceSchema,
  ingredientId: IngredientIdSchema,
});
export type RawMaterialInput = z.infer<typeof RawMaterialInputSchema>;

/** The next code after the highest one ever given (research.md R6). */
export function nextCode(highest: number): string {
  return `S-${String(highest + 1).padStart(3, "0")}`;
}

export const codeNumber = (code: string) => Number(code.slice(2));
