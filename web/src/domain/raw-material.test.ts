import { describe, expect, it } from "vitest";
import { nextCode, RawMaterialInputSchema } from "./raw-material";

// What a senior technologist enters for a raw material (FR-02, BR-15).
describe("raw material input", () => {
  const ok = { tradeName: "D-Pantenol 75 L", function: "składnik aktywny", supplier: "BioActiva", price: 85, ingredientId: "panthenol" };

  it("accepts a raw material with a price of up to 2 decimals", () => {
    expect(RawMaterialInputSchema.safeParse({ ...ok, price: 7.8 }).success).toBe(true);
    expect(RawMaterialInputSchema.safeParse({ ...ok, price: 0.05 }).success).toBe(true);
  });

  it("refuses an empty name, a price of 0 or with 3 decimals, and no ingredient", () => {
    expect(RawMaterialInputSchema.safeParse({ ...ok, tradeName: "  " }).success).toBe(false);
    expect(RawMaterialInputSchema.safeParse({ ...ok, price: 0 }).success).toBe(false);
    expect(RawMaterialInputSchema.safeParse({ ...ok, price: 1.234 }).success).toBe(false);
    expect(RawMaterialInputSchema.safeParse({ ...ok, ingredientId: "" }).success).toBe(false);
  });
});

describe("codes", () => {
  it("continues after the highest code", () => {
    expect(nextCode(17)).toBe("S-018");
    expect(nextCode(999)).toBe("S-1000");
  });
});
