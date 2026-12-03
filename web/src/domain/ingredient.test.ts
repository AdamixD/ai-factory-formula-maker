import { describe, expect, it } from "vitest";
import { effectiveLimit, IngredientSchema, ingredientIdOf, type Limit, limitInputSchema, oldestVerification, toVerify } from "./ingredient";

// The effective limit and "to verify" (FR-28, FR-29, BR-05, BR-21; research.md R2).

const changed = { by: null, at: "2026-12-03T08:00:00Z" };
const limit = (partial: Partial<Limit> & Pick<Limit, "kind" | "form">): Limit => ({
  productType: "leave-on",
  source: "test",
  verifiedAt: "2026-09-02",
  changed,
  ...partial,
});

describe("effectiveLimit", () => {
  it("is missing without a limit for the product type", () => {
    expect(effectiveLimit([], "leave-on")).toEqual({ state: "missing" });
    expect(effectiveLimit([limit({ kind: "legal", form: { type: "number", value: 1 }, productType: "rinse-off" })], "leave-on")).toEqual({ state: "missing" });
  });

  it("takes the lower number and names its kind (Phenoxyethanol leave-on 0.8 internal)", () => {
    const limits = [limit({ kind: "legal", form: { type: "number", value: 1 } }), limit({ kind: "internal", form: { type: "number", value: 0.8 } })];
    expect(effectiveLimit(limits, "leave-on")).toEqual({ state: "number", value: 0.8, kind: "internal", withCondition: false });
  });

  it("names the legal limit when both numbers are equal", () => {
    const limits = [limit({ kind: "internal", form: { type: "number", value: 1 } }), limit({ kind: "legal", form: { type: "number", value: 1 } })];
    expect(effectiveLimit(limits, "leave-on")).toMatchObject({ value: 1, kind: "legal" });
  });

  it("keeps the number and marks a text condition that must be acknowledged as well", () => {
    const limits = [limit({ kind: "legal", form: { type: "number", value: 1 } }), limit({ kind: "internal", form: { type: "text", text: "q.s. do pH 5,0–5,5" } })];
    expect(effectiveLimit(limits, "leave-on")).toEqual({ state: "number", value: 1, kind: "legal", withCondition: true });
  });

  it("shows text conditions when there is no number, legal first", () => {
    const limits = [limit({ kind: "internal", form: { type: "text", text: "b" } }), limit({ kind: "legal", form: { type: "text", text: "wg IFRA" } })];
    expect(effectiveLimit(limits, "leave-on")).toEqual({ state: "text", texts: [{ kind: "legal", text: "wg IFRA" }, { kind: "internal", text: "b" }] });
  });

  it("is not restricted when the only limits are not restricted", () => {
    expect(effectiveLimit([limit({ kind: "legal", form: { type: "not-restricted" } })], "leave-on")).toEqual({ state: "not-restricted" });
  });

  it("ignores a not-restricted limit next to a number", () => {
    const limits = [limit({ kind: "legal", form: { type: "not-restricted" } }), limit({ kind: "internal", form: { type: "number", value: 2 } })];
    expect(effectiveLimit(limits, "leave-on")).toMatchObject({ state: "number", value: 2, kind: "internal" });
  });
});

describe("verification", () => {
  const both = (form: Limit["form"], verifiedAt: string | null) => [
    limit({ kind: "internal", form, verifiedAt }),
    limit({ kind: "internal", form, verifiedAt, productType: "rinse-off" }),
  ];

  it("is the oldest date, or none when a limit has none", () => {
    expect(oldestVerification([limit({ kind: "legal", form: { type: "number", value: 1 }, verifiedAt: "2026-09-02" }), limit({ kind: "internal", form: { type: "number", value: 1 }, verifiedAt: "2026-06-15" })])).toBe("2026-06-15");
    expect(oldestVerification(both({ type: "not-restricted" }, null))).toBeNull();
    expect(oldestVerification([])).toBeNull();
  });

  it("waits for regulatory when a product type is missing or a limit has no date", () => {
    expect(toVerify([])).toBe(true);
    expect(toVerify([limit({ kind: "internal", form: { type: "number", value: 1 } })])).toBe(true);
    expect(toVerify(both({ type: "not-restricted" }, null))).toBe(true);
    expect(toVerify(both({ type: "number", value: 1 }, "2026-09-02"))).toBe(false);
  });
});

describe("schemas", () => {
  it("allows one limit per kind and product type (BR-21)", () => {
    const twice = [limit({ kind: "legal", form: { type: "number", value: 1 } }), limit({ kind: "legal", form: { type: "number", value: 2 } })];
    expect(IngredientSchema.safeParse({ id: "x", inci: "X", limits: twice, changed }).success).toBe(false);
  });

  it("checks a limit as regulatory enters it", () => {
    const schema = limitInputSchema("2026-12-03");
    const ok = { form: { type: "number", value: 0.3 }, source: "CosIng", verifiedAt: "2026-12-03" };
    expect(schema.safeParse(ok).success).toBe(true);
    expect(schema.safeParse({ ...ok, form: { type: "number", value: 0.0005 } }).success).toBe(false);
    expect(schema.safeParse({ ...ok, form: { type: "number", value: 101 } }).success).toBe(false);
    expect(schema.safeParse({ ...ok, form: { type: "number", value: 0 } }).success).toBe(false);
    expect(schema.safeParse({ ...ok, verifiedAt: "2026-12-04" }).success).toBe(false);
    expect(schema.safeParse({ ...ok, source: " " }).success).toBe(false);
    expect(schema.safeParse({ ...ok, form: { type: "text", text: "" } }).success).toBe(false);
  });

  it("makes an id from an INCI name", () => {
    expect(ingredientIdOf("Caprylic/Capric Triglyceride")).toBe("caprylic-capric-triglyceride");
    expect(ingredientIdOf(" Żółć ")).toBe("zolc");
  });
});
