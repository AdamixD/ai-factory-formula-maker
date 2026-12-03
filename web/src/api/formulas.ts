import { type Formula, FormulaSchema, type FormulaSummary, FormulaSummaryListSchema } from "@/domain/formula";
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
