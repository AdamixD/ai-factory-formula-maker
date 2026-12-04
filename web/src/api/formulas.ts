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
export async function changeProductType(number: string, version: number, productType: ProductType): Promise<Formula> {
  const path = `/api/formulas/${encodeURIComponent(number)}/versions/${version}`;
  return FormulaSchema.parse(await request(path, { method: "PATCH", body: JSON.stringify({ productType }) }));
}

// The composition of one version and its changes (FR-07, FR-08, FR-09; specs/014-formula-editor
// research.md R3): every change answers the whole composition.

const compositionPath = (number: string, version: number) => `/api/formulas/${encodeURIComponent(number)}/versions/${version}/composition`;

async function change(number: string, version: number, path: string, method: string, body?: unknown): Promise<Composition> {
  const init: RequestInit = body === undefined ? { method } : { method, body: JSON.stringify(body) };
  return CompositionSchema.parse(await request(`${compositionPath(number, version)}${path}`, init));
}

export async function getComposition(number: string, version: number): Promise<Composition> {
  return CompositionSchema.parse(await request(compositionPath(number, version)));
}

export const addPhase = (number: string, version: number) => change(number, version, "/phases", "POST");

export const describePhase = (number: string, version: number, letter: PhaseLetter, description: string) =>
  change(number, version, `/phases/${letter}`, "PATCH", { description });

export const removePhase = (number: string, version: number, letter: PhaseLetter) => change(number, version, `/phases/${letter}`, "DELETE");

export const addLine = (number: string, version: number, input: LineInput) => change(number, version, "/lines", "POST", input);

export const changeLine = (number: string, version: number, id: string, input: LineInput) => change(number, version, `/lines/${id}`, "PUT", input);

export const removeLine = (number: string, version: number, id: string) => change(number, version, `/lines/${id}`, "DELETE");

export const moveLine = (number: string, version: number, id: string, direction: MoveDirection) =>
  change(number, version, `/lines/${id}/move`, "POST", { direction });

// The approval of a version (US-05; FR-12…FR-15; specs/020-version-approval research.md R6): each
// action sends the state the page showed and answers the formula.

const versionPath = (number: string, version: number) => `/api/formulas/${encodeURIComponent(number)}/versions/${version}`;

async function act(number: string, version: number, path: string, body: Record<string, unknown>): Promise<Formula> {
  return FormulaSchema.parse(await request(`${versionPath(number, version)}${path}`, { method: "POST", body: JSON.stringify(body) }));
}

export const submitVersion = (number: string, version: number, state: VersionState) => act(number, version, "/submit", { state });

export const withdrawVersion = (number: string, version: number, state: VersionState) => act(number, version, "/withdraw", { state });

export const approveVersion = (number: string, version: number, state: VersionState, acknowledged: readonly string[]) =>
  act(number, version, "/approve", { state, acknowledged });

export const returnVersion = (number: string, version: number, state: VersionState, comment: string) => act(number, version, "/return", { state, comment });

export const requestDeviation = (number: string, version: number, state: VersionState, inci: string, justification: string) =>
  act(number, version, "/deviations", { state, inci, justification });

export const decideDeviation = (number: string, version: number, state: VersionState, inci: string, accept: boolean, comment?: string) =>
  act(number, version, `/deviations/${encodeURIComponent(inci)}/decision`, { state, accept, ...(comment ? { comment } : {}) });
