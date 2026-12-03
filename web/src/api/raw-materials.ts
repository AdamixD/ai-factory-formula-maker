import {
  type RawMaterialDetails,
  RawMaterialDetailsSchema,
  type RawMaterialInput,
  type RawMaterialSummary,
  RawMaterialSummaryListSchema,
} from "@/domain/raw-material";
import { ApiError, request } from "./client";

// The raw material catalogue (FR-02, FR-04). Refusals of the API (400, 409) reach the caller as
// ApiError; `refusalOf` from ./client reads their field and message.

const path = (code: string) => `/api/raw-materials/${encodeURIComponent(code)}`;

export async function listRawMaterials(): Promise<RawMaterialSummary[]> {
  return RawMaterialSummaryListSchema.parse(await request("/api/raw-materials"));
}

/** One raw material with the formulas that use it; null when there is none. */
export async function getRawMaterial(code: string): Promise<RawMaterialDetails | null> {
  try {
    return RawMaterialDetailsSchema.parse(await request(path(code)));
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

export async function createRawMaterial(input: RawMaterialInput): Promise<RawMaterialDetails> {
  return RawMaterialDetailsSchema.parse(await request("/api/raw-materials", { method: "POST", body: JSON.stringify(input) }));
}

export async function updateRawMaterial(code: string, input: RawMaterialInput): Promise<RawMaterialDetails> {
  return RawMaterialDetailsSchema.parse(await request(path(code), { method: "PUT", body: JSON.stringify(input) }));
}

export async function setRawMaterialActive(code: string, active: boolean): Promise<RawMaterialDetails> {
  return RawMaterialDetailsSchema.parse(await request(`${path(code)}/active`, { method: "PUT", body: JSON.stringify({ active }) }));
}

export async function deleteRawMaterial(code: string): Promise<void> {
  await request(path(code), { method: "DELETE" });
}
