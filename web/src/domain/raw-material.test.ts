import { describe, expect, it } from "vitest";
import { nextCode, RawMaterialInputSchema, RawMaterialSchema } from "./raw-material";
import { SYSTEM_USER_NAME } from "./user";

// What a senior technologist enters for a raw material (FR-30, BR-15): no price (CR-002). That a
// text is not blank is the vector raw-material-text (src/domain/invariants.test.ts).
describe("raw material input", () => {
  const ok = { tradeName: "D-Pantenol 75 L", functionDesc: "składnik aktywny", supplierName: "BioActiva", ingredientId: "00000007-0000-4000-8000-000000000016" };

  it("accepts a raw material without a price and keeps none sent with it", () => {
    const parsed = RawMaterialInputSchema.safeParse({ ...ok, price: 7.8 });
    expect(parsed.success).toBe(true);
    expect(parsed.data).toEqual(ok);
  });

  it("refuses no ingredient", () => {
    expect(RawMaterialInputSchema.safeParse({ ...ok, ingredientId: "" }).success).toBe(false);
  });
});

describe("codes", () => {
  it("continues after the highest code", () => {
    expect(nextCode(17)).toBe("S-018");
    expect(nextCode(999)).toBe("S-1000");
  });
});

describe("raw material", () => {
  it("refuses a raw material without its signer (NFR-02, contract 0.6.0)", () => {
    const rawMaterial = {
      id: "00000003-0000-4000-8000-000000000001",
      rawMaterialCode: "S-001",
      tradeName: "Woda demineralizowana",
      functionDesc: "rozpuszczalnik",
      supplierName: "produkcja własna",
      rawMaterialStatusCode: "active",
      composition: [{ ingredientId: "00000007-0000-4000-8000-000000000001", inciName: "Aqua", compositionSharePct: "100" }],
      changedBy: { id: "00000001-0000-4000-8000-000000000000", userName: SYSTEM_USER_NAME },
      lastChangeTs: "2026-12-03T08:00:00Z",
      usedIn: [],
    };
    expect(RawMaterialSchema.safeParse(rawMaterial).success).toBe(true);
    expect(RawMaterialSchema.safeParse({ ...rawMaterial, changedBy: null }).success).toBe(false);
  });
});
