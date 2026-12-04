import { z } from "zod";
import { ChangeSchema } from "./change";
import { IngredientIdSchema } from "./ingredient";

// The raw material catalogue (FR-30, FR-04, BR-14, BR-15, BR-22;
// specs/011-raw-material-catalogue/data-model.md › Raw material). It keeps no price (CR-002,
// specs/024-remove-prices).

/** S-001, S-002 …: assigned by the system and never given again. */
export const RawMaterialCodeSchema = z.string().regex(/^S-\d{3,}$/);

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
  active: z.boolean(),
  inUse: z.boolean(),
});
export const RawMaterialSummaryListSchema = z.array(RawMaterialSummarySchema);
export type RawMaterialSummary = z.infer<typeof RawMaterialSummarySchema>;

/** A formula whose versions use a raw material (R1). */
/** `versions`: the names of the versions with the raw material, such as "v3 A", "v2" (specs/029-parallel-variants research R9). */
export const UsageSchema = z.object({ number: z.string(), name: z.string(), versions: z.array(z.string().min(1)).min(1) });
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
    active: rawMaterial.active,
    inUse,
  };
}

export const RawMaterialInputSchema = z.object({
  tradeName: z.string().trim().min(1, "Podaj nazwę handlową").max(120, "Najwyżej 120 znaków"),
  function: z.string().trim().min(1, "Podaj funkcję, np. humektant").max(80, "Najwyżej 80 znaków"),
  supplier: z.string().trim().min(1, "Podaj dostawcę").max(120, "Najwyżej 120 znaków"),
  ingredientId: IngredientIdSchema,
});
export type RawMaterialInput = z.infer<typeof RawMaterialInputSchema>;

/** The next code after the highest one ever given (research.md R6). */
export function nextCode(highest: number): string {
  return `S-${String(highest + 1).padStart(3, "0")}`;
}

export const codeNumber = (code: string) => Number(code.slice(2));
