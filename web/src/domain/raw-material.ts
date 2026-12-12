import { z } from "zod";
import { RawMaterialCodeSchema, RawMaterialStatusSchema } from "./composition";
import { nonBlankText, PositiveSharePercentSchema } from "./decimal";
import { FormulaNumberSchema } from "./formula";
import { UserRefSchema } from "./user";

export { RawMaterialCodeSchema, type RawMaterialStatus, RawMaterialStatusSchema } from "./composition";

// The raw material catalogue (FR-30, FR-04, BR-14, BR-15, BR-22) in the shapes of
// contracts/openapi.yaml (RawMaterial, RawMaterialSummary, RawMaterialInput). It keeps no price
// (CR-002).

/** An ingredient of a raw material with its composition share, 100 % in the first release (BR-15). */
export const RawMaterialCompositionSchema = z.object({ ingredientId: z.uuid(), inciName: z.string(), compositionSharePct: PositiveSharePercentSchema });

/** A formula whose versions use a raw material, with those versions' names newest first ("v3 A", "v2"). */
export const RawMaterialUsageSchema = z.object({ formulaId: z.uuid(), formulaNum: FormulaNumberSchema, formulaName: z.string(), versionNames: z.array(z.string().min(1)).min(1) });
export type RawMaterialUsage = z.infer<typeof RawMaterialUsageSchema>;

export const RawMaterialSchema = z.object({
  id: z.uuid(),
  rawMaterialCode: RawMaterialCodeSchema,
  tradeName: z.string().min(1).max(120),
  functionDesc: z.string().min(1).max(80),
  supplierName: z.string().min(1).max(120),
  rawMaterialStatusCode: RawMaterialStatusSchema,
  composition: z.array(RawMaterialCompositionSchema).length(1),
  /** Who last changed it; the System user for the initial load (FR-03, NFR-02). */
  changedBy: UserRefSchema,
  lastChangeTs: z.iso.datetime({ offset: true }),
  usedIn: z.array(RawMaterialUsageSchema),
});
export type RawMaterial = z.infer<typeof RawMaterialSchema>;

export const RawMaterialSummarySchema = z.object({
  id: z.uuid(),
  rawMaterialCode: RawMaterialCodeSchema,
  tradeName: z.string(),
  inciName: z.string(),
  functionDesc: z.string(),
  supplierName: z.string(),
  rawMaterialStatusCode: RawMaterialStatusSchema,
  inUse: z.boolean(),
});
export const RawMaterialSummaryListSchema = z.array(RawMaterialSummarySchema);
export type RawMaterialSummary = z.infer<typeof RawMaterialSummarySchema>;

export function summaryOfRawMaterial(rawMaterial: Omit<RawMaterial, "usedIn">, inUse: boolean): RawMaterialSummary {
  return {
    id: rawMaterial.id,
    rawMaterialCode: rawMaterial.rawMaterialCode,
    tradeName: rawMaterial.tradeName,
    inciName: rawMaterial.composition[0]?.inciName ?? "",
    functionDesc: rawMaterial.functionDesc,
    supplierName: rawMaterial.supplierName,
    rawMaterialStatusCode: rawMaterial.rawMaterialStatusCode,
    inUse,
  };
}

/** A text of a raw material: not blank, stored without outer whitespace (FR-30; vector `raw-material-text`). */
const text = (missing: string, max: number) => nonBlankText("raw-material-text-blank", missing, max);

export const RawMaterialInputSchema = z.object({
  tradeName: text("Podaj nazwę handlową", 120),
  functionDesc: text("Podaj funkcję, np. humektant", 80),
  supplierName: text("Podaj dostawcę", 120),
  ingredientId: z.uuid({ error: "Wybierz składnik INCI" }),
});
export type RawMaterialInput = z.infer<typeof RawMaterialInputSchema>;

/** The next code after the highest one ever given; a deleted code is never given again. */
export function nextCode(highest: number): string {
  return `S-${String(highest + 1).padStart(3, "0")}`;
}

export const codeNumber = (code: string) => Number(code.slice(2));
