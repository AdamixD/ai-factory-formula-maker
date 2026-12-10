import { z } from "zod";
import { type Composition, CompositionSchema, type FormulaLineInput, type MoveDirection } from "@/domain/composition";
import { type Formula, type FormulaInput, FormulaSchema, type FormulaSummary, FormulaSummaryListSchema, type FormulaVersion, FormulaVersionSchema, type ProductType } from "@/domain/formula";
import { type FormulaSheet, FormulaSheetSchema } from "@/domain/sheet";
import { isNotFound, request } from "./client";

// Formulas, versions, compositions and their approval (contracts/openapi.yaml: tags formulas,
// compositions, approval, outputs). Every path names a record by its id.

const json = (method: string, body?: unknown): RequestInit => (body === undefined ? { method } : { method, body: JSON.stringify(body) });

/** The formulas the signed-in user may see (FR-05, FR-21; listFormulas). */
export async function listFormulas(): Promise<FormulaSummary[]> {
  return FormulaSummaryListSchema.parse(await request("/v1/formulas"));
}

/** One formula with the versions the signed-in user may see; null when there is none to see (getFormula). */
export async function getFormula(formulaId: string): Promise<Formula | null> {
  try {
    return FormulaSchema.parse(await request(`/v1/formulas/${encodeURIComponent(formulaId)}`));
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

/** Creates a formula with draft version 1 A and phases A, B and C (FR-06; createFormula). */
export async function createFormula(input: FormulaInput): Promise<Formula> {
  return FormulaSchema.parse(await request("/v1/formulas", json("POST", input)));
}

const versionPath = (formulaVersionId: string) => `/v1/formula-versions/${encodeURIComponent(formulaVersionId)}`;

/** Changes the product type of a draft (FR-27; updateFormulaVersion); answers the version. */
export async function changeProductType(formulaVersionId: string, productTypeCode: ProductType): Promise<FormulaVersion> {
  return FormulaVersionSchema.parse(await request(versionPath(formulaVersionId), json("PATCH", { productTypeCode })));
}

/** Starts a variant of the formula's next version copied from a version (FR-32; startVariant); answers the variant. */
export async function startVariant(formulaId: string, sourceFormulaVersionId: string): Promise<FormulaVersion> {
  return FormulaVersionSchema.parse(await request(`/v1/formulas/${encodeURIComponent(formulaId)}/variants`, json("POST", { sourceFormulaVersionId })));
}

// The composition of one version and its changes (FR-07, FR-08, FR-09): every change answers the
// whole composition with its total and limit check.

const composition = async (path: string, init?: RequestInit): Promise<Composition> => CompositionSchema.parse(await request(path, init));

export const getComposition = (formulaVersionId: string) => composition(`${versionPath(formulaVersionId)}/composition`);

export const addPhase = (formulaVersionId: string) => composition(`${versionPath(formulaVersionId)}/phases`, json("POST", { phaseDesc: "" }));

export const describePhase = (phaseId: string, phaseDesc: string) => composition(`/v1/phases/${encodeURIComponent(phaseId)}`, json("PATCH", { phaseDesc }));

export const removePhase = (phaseId: string) => composition(`/v1/phases/${encodeURIComponent(phaseId)}`, json("DELETE"));

export const addLine = (formulaVersionId: string, input: FormulaLineInput) => composition(`${versionPath(formulaVersionId)}/formula-lines`, json("POST", input));

const linePath = (formulaLineId: string) => `/v1/formula-lines/${encodeURIComponent(formulaLineId)}`;

export const changeLine = (formulaLineId: string, input: FormulaLineInput) => composition(linePath(formulaLineId), json("PUT", input));

export const removeLine = (formulaLineId: string) => composition(linePath(formulaLineId), json("DELETE"));

export const moveLine = (formulaLineId: string, direction: MoveDirection) => composition(`${linePath(formulaLineId)}/move`, json("POST", { direction }));

const InciListSchema = z.object({ formulaVersionId: z.uuid(), inciNames: z.array(z.string().min(1)) });

/** The INCI names of an approved version by total, without shares (FR-31, BR-19; getInciList). */
export async function getInciList(formulaVersionId: string): Promise<string[]> {
  return InciListSchema.parse(await request(`${versionPath(formulaVersionId)}/inci-list`)).inciNames;
}

/** The formula sheet of an approved version for a batch size in grams (FR-17, FR-38; getFormulaSheet). */
export async function getFormulaSheet(formulaVersionId: string, batchSizeGramQty: string): Promise<FormulaSheet> {
  const query = new URLSearchParams({ batchSizeGramQty });
  return FormulaSheetSchema.parse(await request(`${versionPath(formulaVersionId)}/formula-sheet?${query.toString()}`));
}

// The approval of a version (FR-12…FR-15): each step answers the version after it.

const step = async (path: string, body?: unknown): Promise<FormulaVersion> => FormulaVersionSchema.parse(await request(path, json("POST", body)));

export const submitVersion = (formulaVersionId: string) => step(`${versionPath(formulaVersionId)}/submit`);

export const withdrawVersion = (formulaVersionId: string) => step(`${versionPath(formulaVersionId)}/withdraw`);

export const approveVersion = (formulaVersionId: string, acknowledgedIngredientIds: readonly string[]) =>
  step(`${versionPath(formulaVersionId)}/approve`, { acknowledgedIngredientIds });

export const returnVersion = (formulaVersionId: string, commentDesc: string) => step(`${versionPath(formulaVersionId)}/return`, { commentDesc });

export const requestDeviation = (formulaVersionId: string, ingredientId: string, justificationDesc: string) =>
  step(`${versionPath(formulaVersionId)}/deviations`, { ingredientId, justificationDesc });

export const decideDeviation = (deviationId: string, accepted: boolean, decisionCommentDesc?: string) =>
  step(`/v1/deviations/${encodeURIComponent(deviationId)}/decision`, { accepted, decisionCommentDesc: decisionCommentDesc || null });

// Taking over, discarding and copying a draft (FR-22, FR-23, FR-35).

/** Takes over another author's draft variant (FR-23); answers the version. */
export const takeOverVersion = (formulaVersionId: string) => step(`${versionPath(formulaVersionId)}/take-over`);

/** Discards one's own draft variant (FR-35); answers the formula, discarded with it when the variant was its only version. */
export async function discardVersion(formulaVersionId: string): Promise<Formula> {
  return FormulaSchema.parse(await request(`${versionPath(formulaVersionId)}/discard`, json("POST")));
}

/** Copies a version into a new formula with draft v1 A (FR-22); answers the new formula. */
export async function copyVersion(formulaVersionId: string, input: FormulaInput): Promise<Formula> {
  return FormulaSchema.parse(await request(`${versionPath(formulaVersionId)}/copy`, json("POST", input)));
}
