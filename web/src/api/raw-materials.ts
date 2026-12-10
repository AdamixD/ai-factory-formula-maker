import { type RawMaterial, type RawMaterialInput, RawMaterialSchema, type RawMaterialStatus, type RawMaterialSummary, RawMaterialSummaryListSchema } from "@/domain/raw-material";
import { isNotFound, request } from "./client";

// The raw material catalogue (FR-03, FR-04, FR-30; contracts/openapi.yaml tag raw-materials).
// Refusals reach the caller as ApiError; `refusalOf` from ./client reads their codes.

const path = (id: string) => `/v1/raw-materials/${encodeURIComponent(id)}`;
const json = (method: string, body?: unknown): RequestInit => (body === undefined ? { method } : { method, body: JSON.stringify(body) });
const rawMaterial = async (url: string, init?: RequestInit): Promise<RawMaterial> => RawMaterialSchema.parse(await request(url, init));

export async function listRawMaterials(): Promise<RawMaterialSummary[]> {
  return RawMaterialSummaryListSchema.parse(await request("/v1/raw-materials"));
}

/** One raw material with the formulas that use it; null when there is none. */
export async function getRawMaterial(id: string): Promise<RawMaterial | null> {
  try {
    return await rawMaterial(path(id));
  } catch (error) {
    if (isNotFound(error)) return null;
    throw error;
  }
}

export const createRawMaterial = (input: RawMaterialInput) => rawMaterial("/v1/raw-materials", json("POST", input));

export const updateRawMaterial = (id: string, input: RawMaterialInput) => rawMaterial(path(id), json("PUT", input));

export const setRawMaterialStatus = (id: string, rawMaterialStatusCode: RawMaterialStatus) => rawMaterial(`${path(id)}/status`, json("PUT", { rawMaterialStatusCode }));

export async function deleteRawMaterial(id: string): Promise<void> {
  await request(path(id), json("DELETE"));
}
