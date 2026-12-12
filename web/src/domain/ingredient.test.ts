import { describe, expect, it } from "vitest";
import { effectiveLimit, IngredientSchema, type Limit, LimitSchema, oldestVerification, toVerify } from "./ingredient";
import { SYSTEM_USER_NAME } from "./user";

// The effective limit and "to verify" (FR-28, FR-29, BR-05, BR-21; research.md R2). The rules of
// what regulatory enters (the limit's form, its source, the verification date, the INCI name) are
// vectors (src/domain/invariants.test.ts).

type Form = Pick<Limit, "limitFormCode" | "maxSharePct" | "conditionDesc">;
const num = (maxSharePct: string): Form => ({ limitFormCode: "number", maxSharePct, conditionDesc: null });
const text = (conditionDesc: string): Form => ({ limitFormCode: "text", maxSharePct: null, conditionDesc });
const notRestricted: Form = { limitFormCode: "not_restricted", maxSharePct: null, conditionDesc: null };
const system = { id: "00000001-0000-4000-8000-000000000000", userName: SYSTEM_USER_NAME };

const limit = (kind: Limit["limitKindCode"], form: Form, partial: Partial<Limit> = {}): Limit => ({
  limitKindCode: kind,
  productTypeCode: "leave_on",
  ...form,
  sourceDesc: "test",
  verificationDate: "2026-09-02",
  changedBy: system,
  lastChangeTs: "2026-12-03T08:00:00Z",
  ...partial,
});

describe("effectiveLimit", () => {
  it("is missing without a limit for the product type", () => {
    expect(effectiveLimit([], "leave_on")).toEqual({ appliedLimitStateCode: "missing", conditions: [] });
    expect(effectiveLimit([limit("legal", num("1"), { productTypeCode: "rinse_off" })], "leave_on")).toEqual({ appliedLimitStateCode: "missing", conditions: [] });
  });

  it("takes the lower number and names its kind (Phenoxyethanol leave-on 0.8 internal)", () => {
    expect(effectiveLimit([limit("legal", num("1")), limit("internal", num("0.8"))], "leave_on")).toEqual({
      appliedLimitStateCode: "number",
      maxSharePct: "0.8",
      limitKindCode: "internal",
      conditions: [],
    });
  });

  it("names the legal limit when both numbers are equal", () => {
    expect(effectiveLimit([limit("internal", num("1")), limit("legal", num("1"))], "leave_on")).toMatchObject({ maxSharePct: "1", limitKindCode: "legal" });
  });

  it("keeps the number and lists a text condition that must be acknowledged as well", () => {
    expect(effectiveLimit([limit("legal", num("1")), limit("internal", text("q.s. do pH 5,0–5,5"))], "leave_on")).toEqual({
      appliedLimitStateCode: "number",
      maxSharePct: "1",
      limitKindCode: "legal",
      conditions: [{ limitKindCode: "internal", conditionDesc: "q.s. do pH 5,0–5,5" }],
    });
  });

  it("shows text conditions when there is no number, legal first", () => {
    expect(effectiveLimit([limit("internal", text("b")), limit("legal", text("wg IFRA"))], "leave_on")).toEqual({
      appliedLimitStateCode: "text",
      conditions: [
        { limitKindCode: "legal", conditionDesc: "wg IFRA" },
        { limitKindCode: "internal", conditionDesc: "b" },
      ],
    });
  });

  it("is not restricted when the only limits are not restricted", () => {
    expect(effectiveLimit([limit("legal", notRestricted)], "leave_on")).toEqual({ appliedLimitStateCode: "not_restricted", conditions: [] });
  });

  it("ignores a not-restricted limit next to a number", () => {
    expect(effectiveLimit([limit("legal", notRestricted), limit("internal", num("2"))], "leave_on")).toMatchObject({
      appliedLimitStateCode: "number",
      maxSharePct: "2",
      limitKindCode: "internal",
    });
  });
});

describe("verification", () => {
  const both = (form: Form, verificationDate: string | null) => [
    limit("internal", form, { verificationDate }),
    limit("internal", form, { verificationDate, productTypeCode: "rinse_off" }),
  ];

  it("is the oldest date, or none when a limit has none", () => {
    expect(oldestVerification([limit("legal", num("1"), { verificationDate: "2026-09-02" }), limit("internal", num("1"), { verificationDate: "2026-06-15" })])).toBe("2026-06-15");
    expect(oldestVerification(both(notRestricted, null))).toBeNull();
    expect(oldestVerification([])).toBeNull();
  });

  it("waits for regulatory when a product type is missing or a limit has no date", () => {
    expect(toVerify([])).toBe(true);
    expect(toVerify([limit("internal", num("1"))])).toBe(true);
    expect(toVerify(both(notRestricted, null))).toBe(true);
    expect(toVerify(both(num("1"), "2026-09-02"))).toBe(false);
  });
});

describe("IngredientSchema", () => {
  it("allows one limit per kind and product type (BR-21)", () => {
    const twice = [limit("legal", num("1")), limit("legal", num("2"))];
    const ingredient = { id: "00000007-0000-4000-8000-000000000001", inciName: "X", limits: twice, changedBy: system, lastChangeTs: "2026-12-03T08:00:00Z", rawMaterials: [] };
    expect(IngredientSchema.safeParse(ingredient).success).toBe(false);
    expect(IngredientSchema.safeParse({ ...ingredient, limits: twice.slice(0, 1) }).success).toBe(true);
  });

  it("refuses an ingredient or a limit without its signer (NFR-02, contract 0.6.0)", () => {
    const ingredient = { id: "00000007-0000-4000-8000-000000000001", inciName: "X", limits: [], changedBy: system, lastChangeTs: "2026-12-03T08:00:00Z", rawMaterials: [] };
    expect(IngredientSchema.safeParse(ingredient).success).toBe(true);
    expect(IngredientSchema.safeParse({ ...ingredient, changedBy: null }).success).toBe(false);
    expect(LimitSchema.safeParse(limit("legal", num("1"))).success).toBe(true);
    expect(LimitSchema.safeParse({ ...limit("legal", num("1")), changedBy: null }).success).toBe(false);
  });
});
