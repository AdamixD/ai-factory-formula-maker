import { describe, expect, it } from "vitest";
import type { Phase } from "./composition";
import type { AppliedLimit, CheckedIngredient, LimitForm } from "./ingredient";
import { checkLimits, complianceIssues, exceededByInci, severityOf } from "./limit-check";

// The limit check and the compliance flag (FR-10, FR-25, FR-29; BR-04…BR-08, BR-16;
// specs/017-limit-check data-model.md).

let id = 0;
const line = (inci: string, share: number | "q.s.", code = `S-${100 + id}`) => ({
  id: `l-${++id}`,
  rawMaterial: { code, tradeName: code, inci, function: "", active: true, price: 1, priceDate: "2026-09-02" },
  share: share === "q.s." ? null : share,
  qs: share === "q.s.",
});
const phase = (letter: "A" | "B" | "C", lines: ReturnType<typeof line>[]): Phase => ({ letter, description: "", lines });

const num = (value: number): LimitForm => ({ type: "number", value });
const both = (kind: "legal" | "internal", form: LimitForm) => [
  { kind, productType: "leave-on" as const, form },
  { kind, productType: "rinse-off" as const, form },
];
const ingredient = (inci: string, limits: CheckedIngredient["limits"]): CheckedIngredient => ({ id: inci.toLowerCase(), inci, limits });

const DICTIONARY: CheckedIngredient[] = [
  ingredient("Aqua", both("legal", { type: "not-restricted" })),
  ingredient("Glycerin", [{ kind: "internal", productType: "leave-on", form: num(15) }]),
  ingredient("Phenoxyethanol", [
    ...both("legal", num(1)),
    { kind: "internal", productType: "leave-on", form: num(0.8) },
    { kind: "internal", productType: "rinse-off", form: num(1) },
  ]),
  ingredient("Ethylhexylglycerin", []),
  ingredient("Parfum", both("legal", { type: "text", text: "wg IFRA" })),
  ingredient("Salicylic Acid", [...both("legal", num(2)), { kind: "internal", productType: "leave-on", form: { type: "text", text: "pH ≥ 3,5" } }]),
  ingredient("Xanthan Gum", both("internal", num(1.5))),
];

const check = (phases: Phase[], productType: "leave-on" | "rinse-off" = "leave-on") => checkLimits(phases, DICTIONARY, productType);
const row = (phases: Phase[], inci: string, productType: "leave-on" | "rinse-off" = "leave-on") => {
  const found = check(phases, productType).find((r) => r.inci === inci);
  if (!found) throw new Error(inci);
  return found;
};

describe("checkLimits (FR-10, BR-04, BR-05)", () => {
  it("sums an ingredient over phases and raw materials", () => {
    const phases = [phase("A", [line("Glycerin", 3, "S-002"), line("Glycerin", 2, "S-003")]), phase("C", [line("Glycerin", 0.5, "S-002")])];
    expect(row(phases, "Glycerin").total).toBe(5_500);
  });

  it("counts a q.s. water line with its computed share and with none on overflow", () => {
    expect(row([phase("A", [line("Aqua", "q.s."), line("Glycerin", 5)])], "Aqua").total).toBe(95_000);
    expect(row([phase("A", [line("Aqua", "q.s."), line("Aqua", 2, "S-200"), line("Glycerin", 99)])], "Aqua").total).toBe(2_000);
  });

  it("is within at a total equal to the limit and exceeds the internal limit above it", () => {
    expect(row([phase("C", [line("Phenoxyethanol", 0.8)])], "Phenoxyethanol").exceeded).toBeNull();
    expect(row([phase("C", [line("Phenoxyethanol", 0.9)])], "Phenoxyethanol").exceeded).toEqual({ kind: "internal", value: 800, excess: 100 });
  });

  it("names the legal limit when the total is above both (spec Clarifications 1a)", () => {
    expect(row([phase("C", [line("Phenoxyethanol", 1.2)])], "Phenoxyethanol").exceeded).toEqual({ kind: "legal", value: 1_000, excess: 200 });
  });

  it("applies the limits of the product type", () => {
    const phases = [phase("C", [line("Phenoxyethanol", 0.9)])];
    expect(row(phases, "Phenoxyethanol", "rinse-off")).toMatchObject({ exceeded: null, limit: { state: "number", value: 1, kind: "legal" } });
  });

  it("warns for a missing limit and a text condition, and still checks a number (FR-29, BR-08)", () => {
    const phases = [phase("C", [line("Ethylhexylglycerin", 0.1), line("Parfum", 0.2), line("Salicylic Acid", 2.5)])];
    expect(row(phases, "Ethylhexylglycerin").warning).toEqual({ kind: "missing" });
    expect(row(phases, "Parfum").warning).toEqual({ kind: "text", texts: [{ kind: "legal", text: "wg IFRA" }] });
    expect(row(phases, "Salicylic Acid")).toMatchObject({ exceeded: { kind: "legal", excess: 500 }, warning: { kind: "text" } });
    // below the number: within, and still the warning (AC US1/7)
    expect(row([phase("A", [line("Salicylic Acid", 1.5)])], "Salicylic Acid")).toMatchObject({
      exceeded: null,
      limit: { state: "number", value: 2, kind: "legal", withCondition: true },
      warning: { kind: "text", texts: [{ kind: "internal", text: "pH ≥ 3,5" }] },
    });
  });

  it("gives no warning when the limits are only not restricted", () => {
    expect(row([phase("A", [line("Aqua", 80)])], "Aqua")).toMatchObject({ warning: null, exceeded: null, limit: { state: "not-restricted" } });
  });

  it("orders legal excess, internal excess, warnings, the rest, then by total", () => {
    const phases = [
      phase("A", [line("Aqua", 70), line("Glycerin", 5), line("Xanthan Gum", 1.8)]),
      phase("C", [line("Parfum", 0.2), line("Ethylhexylglycerin", 0.3), line("Phenoxyethanol", 1.1)]),
    ];
    expect(check(phases).map((r) => r.inci)).toEqual(["Phenoxyethanol", "Xanthan Gum", "Ethylhexylglycerin", "Parfum", "Aqua", "Glycerin"]);
    expect(check(phases).map(severityOf)).toEqual([3, 2, 1, 1, 0, 0]);
  });

  it("marks the lines of the ingredients over a limit", () => {
    const marks = exceededByInci(check([phase("C", [line("Phenoxyethanol", 0.9), line("Parfum", 0.2)])]));
    expect([...marks]).toEqual([["phenoxyethanol", "internal"]]);
  });
});

describe("complianceIssues (FR-25, BR-16)", () => {
  const xanthan = (total: number) => check([phase("A", [line("Xanthan Gum", total)])]);
  const applied = (limit: AppliedLimit["limit"]): AppliedLimit[] => [{ inci: "Xanthan Gum", limit }];

  it("flags a total above a limit lowered since approval", () => {
    expect(complianceIssues(xanthan(1.8), applied({ state: "number", value: 2, kind: "internal", withCondition: false }))).toEqual([
      { inci: "Xanthan Gum", total: 1_800, applied: { state: "number", value: 2, kind: "internal", withCondition: false }, current: { value: 1_500, kind: "internal" } },
    ]);
  });

  it("does not flag an excess at the same limit (approved with a deviation)", () => {
    expect(complianceIssues(xanthan(1.8), applied({ state: "number", value: 1.5, kind: "internal", withCondition: false }))).toEqual([]);
  });

  it("flags an excess when the applied limit was not a number, or none was recorded", () => {
    expect(complianceIssues(xanthan(1.8), applied({ state: "missing" }))).toHaveLength(1);
    expect(complianceIssues(xanthan(1.8), applied({ state: "not-restricted" }))).toHaveLength(1);
    expect(complianceIssues(xanthan(1.8), [])).toHaveLength(1);
  });

  it("does not flag a total within the current limit, nor a warning alone", () => {
    expect(complianceIssues(xanthan(1.5), applied({ state: "number", value: 2, kind: "internal", withCondition: false }))).toEqual([]);
    expect(complianceIssues(check([phase("C", [line("Parfum", 3)])]), [])).toEqual([]);
  });
});
