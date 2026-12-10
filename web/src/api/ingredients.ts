import { z } from "zod";
import type { ProductType } from "@/domain/formula";
import {
  type AffectedVersion,
  AffectedVersionSchema,
  type Ingredient,
  type IngredientInput,
  IngredientSchema,
  type IngredientSummary,
  IngredientSummaryListSchema,
  type LimitForm,
  type LimitInput,
  type LimitKind,
} from "@/domain/ingredient";
import { isNotFound, request } from "./client";

// The ingredient dictionary and its limits (FR-28, FR-29, FR-37; contracts/openapi.yaml tag
// ingredients). Refusals reach the caller as ApiError; `refusalOf` from ./client reads their codes.

const path = (id: string) => `/v1/ingredients/${encodeURIComponent(id)}`;
const limitPath = (id: string, kind: LimitKind, productType: ProductType) => `${path(id)}/limits/${kind}/${productType}`;
const json = (method: string, body?: unknown): RequestInit => (body === undefined ? { method } : { method, body: JSON.stringify(body) });
const ingredient = async (url: string, init?: RequestInit): Promise<Ingredient> => IngredientSchema.parse(await request(url, init));

export async function listIngredients(): Promise<IngredientSummary[]> {
  return IngredientSummaryListSchema.parse(await request("/v1/ingredients"));
}

/** One ingredient with its limits and raw materials; null when there is none. */
export async function getIngredient(id: string): Promise<Ingredient | null> {
  try {
    return await ingredient(path(id));
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export const createIngredient = (input: IngredientInput) => ingredient("/v1/ingredients", json("POST", input));

export const renameIngredient = (id: string, input: IngredientInput) => ingredient(path(id), json("PUT", input));

export async function deleteIngredient(id: string): Promise<void> {
  await request(path(id), json("DELETE"));
}

export const setLimit = (id: string, kind: LimitKind, productType: ProductType, input: LimitInput) => ingredient(limitPath(id, kind, productType), json("PUT", input));

/** Makes the limit missing ("brak danych"). */
export const removeLimit = (id: string, kind: LimitKind, productType: ProductType) => ingredient(limitPath(id, kind, productType), json("DELETE"));

/** Renews the verification date without changing the limit. */
export const confirmLimit = (id: string, kind: LimitKind, productType: ProductType) => ingredient(`${limitPath(id, kind, productType)}/verification`, json("POST"));

/** The versions in force a new limit would make not compliant, before it is saved (FR-37). */
export async function limitImpact(id: string, kind: LimitKind, productType: ProductType, form: LimitForm): Promise<AffectedVersion[]> {
  return z.array(AffectedVersionSchema).parse(await request(`${limitPath(id, kind, productType)}/impact`, json("POST", form)));
}
