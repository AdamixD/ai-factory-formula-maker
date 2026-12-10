import { describe, expect, it } from "vitest";
import { nextCode, RawMaterialInputSchema } from "./raw-material";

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
