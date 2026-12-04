import { z } from "zod";
import { type Composition, CompositionSchema, type LineInput, type MoveDirection, type PhaseLetter } from "@/domain/composition";
import { type Formula, type FormulaInput, FormulaSchema, type FormulaSummary, FormulaSummaryListSchema, type ProductType, type VersionState } from "@/domain/formula";
import { ApiError, request } from "./client";

/** The formulas the signed-in person may see (FR-05, FR-21). */
export async function listFormulas(): Promise<FormulaSummary[]> {
  return FormulaSummaryListSchema.parse(await request("/api/formulas"));
}

/** One formula with the versions the signed-in person may see; null when there is none to see. */
export async function getFormula(number: string): Promise<Formula | null> {
  try {
    return FormulaSchema.parse(await request(`/api/formulas/${encodeURIComponent(number)}`));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

/** Creates a formula with draft version 1 and phases A, B and C (FR-06). */
export async function createFormula(input: FormulaInput): Promise<Formula> {
  return FormulaSchema.parse(await request("/api/formulas", { method: "POST", body: JSON.stringify(input) }));
}

/** Changes the product type of a draft version (FR-27); answers the formula. */
export async function changeProductType(number: string, version: string, productType: ProductType): Promise<Formula> {
  const path = `/api/formulas/${encodeURIComponent(number)}/versions/${version}`;
  return FormulaSchema.parse(await request(path, { method: "PATCH", body: JSON.stringify({ productType }) }));
}

/**
 * Starts a variant of the formula's next version copied from the version with the key `from`
 * (FR-32; specs/029-parallel-variants research R4); answers the formula.
 */
export async function startVariant(number: string, from: string): Promise<Formula> {
  return FormulaSchema.parse(await request(`/api/formulas/${encodeURIComponent(number)}/variants`, { method: "POST", body: JSON.stringify({ from }) }));
}

// Every path names a version by its key, such as "3A" (specs/029-parallel-variants research R1).
// The composition of one version and its changes (FR-07, FR-08, FR-09; specs/014-formula-editor
// research.md R3): every change answers the whole composition.

const compositionPath = (number: string, version: string) => `/api/formulas/${encodeURIComponent(number)}/versions/${version}/composition`;

async function change(number: string, version: string, path: string, method: string, body?: unknown): Promise<Composition> {
  const init: RequestInit = body === undefined ? { method } : { method, body: JSON.stringify(body) };
  return CompositionSchema.parse(await request(`${compositionPath(number, version)}${path}`, init));
}

export async function getComposition(number: string, version: string): Promise<Composition> {
  return CompositionSchema.parse(await request(compositionPath(number, version)));
}

const InciListSchema = z.object({ inci: z.array(z.string().min(1)) });

/** The INCI names of an approved version by total share, without shares (FR-31, BR-19; US-08 research R4). */
export async function getInciList(number: string, version: string): Promise<string[]> {
  return InciListSchema.parse(await request(`/api/formulas/${encodeURIComponent(number)}/versions/${version}/inci`)).inci;
}

export const addPhase = (number: string, version: string) => change(number, version, "/phases", "POST");

export const describePhase = (number: string, version: string, letter: PhaseLetter, description: string) =>
  change(number, version, `/phases/${letter}`, "PATCH", { description });

export const removePhase = (number: string, version: string, letter: PhaseLetter) => change(number, version, `/phases/${letter}`, "DELETE");

export const addLine = (number: string, version: string, input: LineInput) => change(number, version, "/lines", "POST", input);

export const changeLine = (number: string, version: string, id: string, input: LineInput) => change(number, version, `/lines/${id}`, "PUT", input);

export const removeLine = (number: string, version: string, id: string) => change(number, version, `/lines/${id}`, "DELETE");

export const moveLine = (number: string, version: string, id: string, direction: MoveDirection) =>
  change(number, version, `/lines/${id}/move`, "POST", { direction });

// The approval of a version (US-05; FR-12…FR-15; specs/020-version-approval research.md R6): each
// action sends the state the page showed and answers the formula.

const versionPath = (number: string, version: string) => `/api/formulas/${encodeURIComponent(number)}/versions/${version}`;

async function act(number: string, version: string, path: string, body: Record<string, unknown>): Promise<Formula> {
  return FormulaSchema.parse(await request(`${versionPath(number, version)}${path}`, { method: "POST", body: JSON.stringify(body) }));
}

export const submitVersion = (number: string, version: string, state: VersionState) => act(number, version, "/submit", { state });

export const withdrawVersion = (number: string, version: string, state: VersionState) => act(number, version, "/withdraw", { state });

export const approveVersion = (number: string, version: string, state: VersionState, acknowledged: readonly string[]) =>
  act(number, version, "/approve", { state, acknowledged });

export const returnVersion = (number: string, version: string, state: VersionState, comment: string) => act(number, version, "/return", { state, comment });

export const requestDeviation = (number: string, version: string, state: VersionState, inci: string, justification: string) =>
  act(number, version, "/deviations", { state, inci, justification });

export const decideDeviation = (number: string, version: string, state: VersionState, inci: string, accept: boolean, comment?: string) =>
  act(number, version, `/deviations/${encodeURIComponent(inci)}/decision`, { state, accept, ...(comment ? { comment } : {}) });

// Taking over, discarding and copying a draft (US-09; FR-22, FR-23, FR-35;
// specs/034-copy-take-over-discard research R5).

/** Takes over a draft variant whose author the page showed (FR-23); answers the formula. */
export const takeOverVersion = (number: string, version: string, state: VersionState, author: string) => act(number, version, "/take-over", { state, author });

const DiscardAnswerSchema = z.object({ formula: FormulaSchema.nullable() });

/** Discards one's own draft variant whose author the page showed (FR-35, CR-004); answers the formula, or null when the formula was discarded with it. */
export async function discardVersion(number: string, version: string, state: VersionState, author: string): Promise<Formula | null> {
  const answer = DiscardAnswerSchema.parse(await request(`${versionPath(number, version)}/discard`, { method: "POST", body: JSON.stringify({ state, author }) }));
  return answer.formula;
}

/** Copies a version into a new formula with draft v1 A (FR-22); answers the new formula. */
export async function copyVersion(number: string, version: string, input: Pick<FormulaInput, "number" | "name">): Promise<Formula> {
  return FormulaSchema.parse(await request(`${versionPath(number, version)}/copy`, { method: "POST", body: JSON.stringify(input) }));
}
