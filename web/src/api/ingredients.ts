import { z } from "zod";
import type { ProductType } from "@/domain/formula";
import {
  type IngredientDetails,
  IngredientDetailsSchema,
  type IngredientInput,
  type IngredientSummary,
  IngredientSummaryListSchema,
  type LimitForm,
  type LimitInput,
  type LimitKind,
} from "@/domain/ingredient";
import { ApiError, request } from "./client";

// The ingredient dictionary and its limits (FR-28). Refusals of the API (400, 409) reach the
// caller as ApiError; `refusalOf` from ./client reads their field and message.

const path = (id: string) => `/api/ingredients/${encodeURIComponent(id)}`;
const ImpactSchema = z.array(z.object({ number: z.string(), version: z.number().int().min(1) }));

const limitPath = (id: string, kind: LimitKind, productType: ProductType) => `${path(id)}/limits/${kind}/${productType}`;

export async function listIngredients(): Promise<IngredientSummary[]> {
  return IngredientSummaryListSchema.parse(await request("/api/ingredients"));
}

/** One ingredient with its limits and raw materials; null when there is none. */
export async function getIngredient(id: string): Promise<IngredientDetails | null> {
  try {
    return IngredientDetailsSchema.parse(await request(path(id)));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function createIngredient(input: IngredientInput): Promise<IngredientDetails> {
  return IngredientDetailsSchema.parse(await request("/api/ingredients", { method: "POST", body: JSON.stringify(input) }));
}

export async function renameIngredient(id: string, input: IngredientInput): Promise<IngredientDetails> {
  return IngredientDetailsSchema.parse(await request(path(id), { method: "PUT", body: JSON.stringify(input) }));
}

export async function deleteIngredient(id: string): Promise<void> {
  await request(path(id), { method: "DELETE" });
}

export async function setLimit(id: string, kind: LimitKind, productType: ProductType, input: LimitInput): Promise<IngredientDetails> {
  return IngredientDetailsSchema.parse(await request(limitPath(id, kind, productType), { method: "PUT", body: JSON.stringify(input) }));
}

/** Makes the limit missing ("brak danych"). */
export async function removeLimit(id: string, kind: LimitKind, productType: ProductType): Promise<IngredientDetails> {
  return IngredientDetailsSchema.parse(await request(limitPath(id, kind, productType), { method: "DELETE" }));
}

/** Renews the verification date without changing the limit. */
export async function confirmLimit(id: string, kind: LimitKind, productType: ProductType): Promise<IngredientDetails> {
  return IngredientDetailsSchema.parse(await request(`${limitPath(id, kind, productType)}/confirm`, { method: "POST" }));
}

/** The approved formula versions a new limit would make not compliant, before it is saved (FR-25). */
export async function limitImpact(id: string, kind: LimitKind, productType: ProductType, form: LimitForm): Promise<Array<{ number: string; version: number }>> {
  const answer = await request(`${limitPath(id, kind, productType)}/impact`, { method: "POST", body: JSON.stringify({ form }) });
  return ImpactSchema.parse(answer);
}
