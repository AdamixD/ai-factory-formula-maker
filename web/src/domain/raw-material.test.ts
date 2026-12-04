import { describe, expect, it } from "vitest";
import { nextCode, RawMaterialInputSchema } from "./raw-material";

// What a senior technologist enters for a raw material (FR-30, BR-15): no price (CR-002).
describe("raw material input", () => {
  const ok = { tradeName: "D-Pantenol 75 L", function: "składnik aktywny", supplier: "BioActiva", ingredientId: "panthenol" };

  it("accepts a raw material without a price and keeps none sent with it", () => {
    const parsed = RawMaterialInputSchema.safeParse({ ...ok, price: 7.8 });
    expect(parsed.success).toBe(true);
    expect(parsed.data).toEqual(ok);
  });

  it("refuses an empty name and no ingredient", () => {
    expect(RawMaterialInputSchema.safeParse({ ...ok, tradeName: "  " }).success).toBe(false);
    expect(RawMaterialInputSchema.safeParse({ ...ok, ingredientId: "" }).success).toBe(false);
  });
});

describe("codes", () => {
  it("continues after the highest code", () => {
    expect(nextCode(17)).toBe("S-018");
    expect(nextCode(999)).toBe("S-1000");
  });
});
