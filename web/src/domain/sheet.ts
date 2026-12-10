import { z } from "zod";
import { batchOf } from "./batch";
import { type Composition, PhaseLetterSchema, RawMaterialCodeSchema } from "./composition";
import { BatchSizeSchema, GramQuantitySchema, gramsOf, SharePercentSchema } from "./decimal";
import { findShownVersion, type Formula, FormulaNumberSchema, type FormulaVersion, mayHaveSheet } from "./formula";
import { ProductTypeSchema } from "./product-type";
import { UserRefSchema } from "./user";

export { mayHaveSheet } from "./formula";

// The formula sheet of an approved version for a batch size (FR-17, FR-38; BR-17, BR-20) in the
// shape of contracts/openapi.yaml (FormulaSheet, SheetLine): the data formula-maker hands
// report-service. The prototype previews it.

const Timestamp = z.iso.datetime({ offset: true });

export const SheetLineSchema = z.object({
  rawMaterialCode: RawMaterialCodeSchema,
  tradeName: z.string(),
  /** The INCI names of the raw material's composition, shown in one cell. */
  inciNames: z.array(z.string()).min(1),
  /** A q.s. line with its computed share. */
  lineSharePct: SharePercentSchema,
  qsFlag: z.boolean(),
  /** Rounded to 0.1 g up to 10 kg and to 1 g above (BR-17). */
  massGramQty: GramQuantitySchema,
});
export type SheetLine = z.infer<typeof SheetLineSchema>;

export const FormulaSheetSchema = z.object({
  formulaNum: FormulaNumberSchema,
  formulaName: z.string(),
  /** The version, never a letter. */
  versionSeqNum: z.number().int().min(1),
  productTypeCode: ProductTypeSchema,
  batchSizeGramQty: BatchSizeSchema,
  /** The version that replaced a superseded one and when; null for the version in force. */
  supersededBy: z.object({ versionSeqNum: z.number().int().min(1), approvalTs: Timestamp }).nullable(),
  phases: z.array(z.object({ phaseLetterCode: PhaseLetterSchema, phaseDesc: z.string(), lines: z.array(SheetLineSchema) })),
  totalSharePct: SharePercentSchema,
  totalMassGramQty: GramQuantitySchema,
  /** The accepted deviations from an internal limit. */
  deviations: z.array(z.object({ inciName: z.string(), ingredientTotalSharePct: SharePercentSchema, decidedBy: UserRefSchema, decisionTs: Timestamp })),
  approvedBy: UserRefSchema,
  approvalTs: Timestamp,
});
export type FormulaSheet = z.infer<typeof FormulaSheetSchema>;

/** The version a sheet's address names by its id; no id is the version in force. Undefined when none is found. */
export function sheetVersion(formula: Pick<Formula, "versions">, id: string): FormulaVersion | undefined {
  if (!id) return formula.versions.find((v) => v.versionStatusCode === "approved");
  return findShownVersion(formula, id);
}

/** The approved version that replaced a superseded one, and when; null for any other version. */
export function supersededBy(formula: Pick<Formula, "versions">, version: FormulaVersion): FormulaSheet["supersededBy"] {
  if (version.versionStatusCode !== "superseded") return null;
  const next = formula.versions
    .filter((v) => mayHaveSheet(v) && v.approvalTs !== null && v.versionSeqNum > version.versionSeqNum)
    .sort((a, b) => a.versionSeqNum - b.versionSeqNum)[0];
  return next?.approvalTs ? { versionSeqNum: next.versionSeqNum, approvalTs: next.approvalTs } : null;
}

/**
 * The sheet of an approved version of a formula for a batch size in decigrams (BR-20); null for any
 * other version. A raw material's INCI names are those of its composition.
 */
export function sheetOf(formula: Formula, version: FormulaVersion, composition: Pick<Composition, "phases" | "total">, size: number): FormulaSheet | null {
  if (!mayHaveSheet(version) || !version.approvedBy || !version.approvalTs) return null;
  const batch = batchOf(composition.phases, size);
  const massOf = (id: string) => batch.lines.find((l) => l.lineId === id)?.mass ?? 0;
  return {
    formulaNum: formula.formulaNum,
    formulaName: formula.formulaName,
    versionSeqNum: version.versionSeqNum,
    productTypeCode: version.productTypeCode,
    batchSizeGramQty: gramsOf(size),
    supersededBy: supersededBy(formula, version),
    phases: composition.phases.map((phase) => ({
      phaseLetterCode: phase.phaseLetterCode,
      phaseDesc: phase.phaseDesc,
      lines: phase.lines.map((line) => ({
        rawMaterialCode: line.rawMaterial.rawMaterialCode,
        tradeName: line.rawMaterial.tradeName,
        inciNames: [line.rawMaterial.inciName],
        lineSharePct: line.lineSharePct ?? "0",
        qsFlag: line.qsFlag,
        massGramQty: gramsOf(massOf(line.id)),
      })),
    })),
    totalSharePct: composition.total.totalSharePct,
    totalMassGramQty: gramsOf(batch.total),
    deviations: version.deviations.flatMap((d) =>
      d.deviationStatusCode === "accepted" && d.decidedBy && d.decisionTs
        ? [{ inciName: d.inciName, ingredientTotalSharePct: d.ingredientTotalSharePct, decidedBy: d.decidedBy, decisionTs: d.decisionTs }]
        : [],
    ),
    approvedBy: version.approvedBy,
    approvalTs: version.approvalTs,
  };
}
