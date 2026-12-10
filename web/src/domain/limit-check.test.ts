import { describe, expect, it } from "vitest";
import type { AppliedLimit, Limit } from "./ingredient";
import { type CheckedIngredient, checkLimits, complianceIssues, exceededByInci, severityOf } from "./limit-check";
import type { ProductType } from "./product-type";

// The limit check and the compliance flag (FR-10, FR-29, FR-37; BR-04…BR-08, BR-16;
// specs/017-limit-check data-model.md). The API answers the check with the composition; the mock
// computes it here.

type Line = { inciName: string; lineSharePct: string | null; qsFlag: boolean };
const line = (inciName: string, share: string | "q.s."): Line => ({ inciName, lineSharePct: share === "q.s." ? null : share, qsFlag: share === "q.s." });

type Slot = CheckedIngredient["limits"][number];
const num = (maxSharePct: string): Pick<Limit, "limitFormCode" | "maxSharePct" | "conditionDesc"> => ({ limitFormCode: "number", maxSharePct, conditionDesc: null });
const text = (conditionDesc: string): Pick<Limit, "limitFormCode" | "maxSharePct" | "conditionDesc"> => ({ limitFormCode: "text", maxSharePct: null, conditionDesc });
const notRestricted = { limitFormCode: "not_restricted" as const, maxSharePct: null, conditionDesc: null };
const slot = (kind: Slot["limitKindCode"], type: ProductType, form: Pick<Limit, "limitFormCode" | "maxSharePct" | "conditionDesc">): Slot => ({ limitKindCode: kind, productTypeCode: type, ...form });
const both = (kind: Slot["limitKindCode"], form: Pick<Limit, "limitFormCode" | "maxSharePct" | "conditionDesc">) => [slot(kind, "leave_on", form), slot(kind, "rinse_off", form)];

let n = 0;
const ingredient = (inciName: string, limits: Slot[]): CheckedIngredient => ({ id: `00000007-0000-4000-8000-${String(++n).padStart(12, "0")}`, inciName, limits });

const DICTIONARY: CheckedIngredient[] = [
  ingredient("Aqua", both("legal", notRestricted)),
  ingredient("Glycerin", [slot("internal", "leave_on", num("15"))]),
  ingredient("Phenoxyethanol", [...both("legal", num("1")), slot("internal", "leave_on", num("0.8")), slot("internal", "rinse_off", num("1"))]),
  ingredient("Ethylhexylglycerin", []),
  ingredient("Parfum", both("legal", text("wg IFRA"))),
  ingredient("Salicylic Acid", [...both("legal", num("2")), slot("internal", "leave_on", text("pH ≥ 3,5"))]),
  ingredient("Xanthan Gum", both("internal", num("1.5"))),
];

const check = (lines: Line[], productType: ProductType = "leave_on") => checkLimits(lines, DICTIONARY, productType);
const row = (lines: Line[], inciName: string, productType: ProductType = "leave_on") => {
  const found = check(lines, productType).find((r) => r.inciName === inciName);
  if (!found) throw new Error(inciName);
  return found;
};

describe("checkLimits (FR-10, BR-04, BR-05)", () => {
  it("sums an ingredient over phases and raw materials", () => {
    expect(row([line("Glycerin", "3"), line("Glycerin", "2"), line("Glycerin", "0.5")], "Glycerin").ingredientTotalSharePct).toBe("5.5");
  });

  it("counts a q.s. water line with its computed share and with none on overflow", () => {
    expect(row([line("Aqua", "q.s."), line("Glycerin", "5")], "Aqua").ingredientTotalSharePct).toBe("95");
    expect(row([line("Aqua", "q.s."), line("Aqua", "2"), line("Glycerin", "99")], "Aqua").ingredientTotalSharePct).toBe("2");
  });

  it("is within at a total equal to the limit and exceeds the internal limit above it", () => {
    expect(row([line("Phenoxyethanol", "0.8")], "Phenoxyethanol").exceeded).toBeNull();
    expect(row([line("Phenoxyethanol", "0.9")], "Phenoxyethanol").exceeded).toEqual({ limitKindCode: "internal", maxSharePct: "0.8", excessSharePct: "0.1" });
  });

  it("names the legal limit when the total is above both (spec Clarifications 1a)", () => {
    expect(row([line("Phenoxyethanol", "1.2")], "Phenoxyethanol").exceeded).toEqual({ limitKindCode: "legal", maxSharePct: "1", excessSharePct: "0.2" });
  });

  it("applies the limits of the product type", () => {
    expect(row([line("Phenoxyethanol", "0.9")], "Phenoxyethanol", "rinse_off")).toMatchObject({
      exceeded: null,
      limit: { appliedLimitStateCode: "number", maxSharePct: "1", limitKindCode: "legal" },
    });
  });

  it("warns for a missing limit and a text condition, and still checks a number (FR-29, BR-08)", () => {
    const lines = [line("Ethylhexylglycerin", "0.1"), line("Parfum", "0.2"), line("Salicylic Acid", "2.5")];
    expect(row(lines, "Ethylhexylglycerin").limitWarningCode).toBe("missing");
    expect(row(lines, "Parfum")).toMatchObject({ limitWarningCode: "text", limit: { conditions: [{ limitKindCode: "legal", conditionDesc: "wg IFRA" }] } });
    expect(row(lines, "Salicylic Acid")).toMatchObject({ exceeded: { limitKindCode: "legal", excessSharePct: "0.5" }, limitWarningCode: "text" });
    // below the number: within, and still the warning (AC US1/7)
    expect(row([line("Salicylic Acid", "1.5")], "Salicylic Acid")).toMatchObject({
      exceeded: null,
      limit: { appliedLimitStateCode: "number", maxSharePct: "2", limitKindCode: "legal", conditions: [{ limitKindCode: "internal", conditionDesc: "pH ≥ 3,5" }] },
      limitWarningCode: "text",
    });
  });

  it("gives no warning when the limits are only not restricted", () => {
    expect(row([line("Aqua", "80")], "Aqua")).toMatchObject({ limitWarningCode: null, exceeded: null, limit: { appliedLimitStateCode: "not_restricted" } });
  });

  it("orders legal excess, internal excess, warnings, the rest, then by total", () => {
    const lines = [line("Aqua", "70"), line("Glycerin", "5"), line("Xanthan Gum", "1.8"), line("Parfum", "0.2"), line("Ethylhexylglycerin", "0.3"), line("Phenoxyethanol", "1.1")];
    expect(check(lines).map((r) => r.inciName)).toEqual(["Phenoxyethanol", "Xanthan Gum", "Ethylhexylglycerin", "Parfum", "Aqua", "Glycerin"]);
    expect(check(lines).map(severityOf)).toEqual([3, 2, 1, 1, 0, 0]);
  });

  it("marks the lines of the ingredients over a limit", () => {
    const marks = exceededByInci(check([line("Phenoxyethanol", "0.9"), line("Parfum", "0.2")]));
    expect([...marks]).toEqual([["phenoxyethanol", "internal"]]);
  });
});

describe("complianceIssues (FR-37, BR-16)", () => {
  const xanthan = (total: string) => check([line("Xanthan Gum", total)]);
  const xanthanId = DICTIONARY.find((i) => i.inciName === "Xanthan Gum")!.id;
  const applied = (limit: AppliedLimit["limit"]): AppliedLimit[] => [{ ingredientId: xanthanId, inciName: "Xanthan Gum", limit }];
  const number = (maxSharePct: string): AppliedLimit["limit"] => ({ appliedLimitStateCode: "number", maxSharePct, limitKindCode: "internal", conditions: [] });

  it("flags a total above a limit lowered since approval", () => {
    expect(complianceIssues(xanthan("1.8"), applied(number("2")))).toEqual([{ inciName: "Xanthan Gum", total: 1_800, applied: number("2"), current: { value: 1_500, kind: "internal" } }]);
  });

  it("does not flag an excess at the same limit (approved with a deviation)", () => {
    expect(complianceIssues(xanthan("1.8"), applied(number("1.5")))).toEqual([]);
  });

  it("flags an excess when the applied limit was not a number, or none was recorded", () => {
    expect(complianceIssues(xanthan("1.8"), applied({ appliedLimitStateCode: "missing" }))).toHaveLength(1);
    expect(complianceIssues(xanthan("1.8"), applied({ appliedLimitStateCode: "not_restricted" }))).toHaveLength(1);
    expect(complianceIssues(xanthan("1.8"), [])).toHaveLength(1);
  });

  it("does not flag a total within the current limit, nor a warning alone", () => {
    expect(complianceIssues(xanthan("1.5"), applied(number("2")))).toEqual([]);
    expect(complianceIssues(check([line("Parfum", "3")]), [])).toEqual([]);
  });
});
