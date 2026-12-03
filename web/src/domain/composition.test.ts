import { describe, expect, it } from "vitest";
import {
  type Composition,
  CompositionSchema,
  inactiveRawMaterials,
  type Line,
  LineInputSchema,
  nextLetter,
  parseShare,
  ShareSchema,
  shareOf,
  toThousandths,
  totalOf,
} from "./composition";

let next = 0;
const line = (code: string, share: number | null, options: { qs?: boolean; inci?: string; active?: boolean } = {}): Line => ({
  id: `l-${++next}`,
  rawMaterial: { code, tradeName: code, inci: options.inci ?? code, function: "f", active: options.active ?? true, price: 1, priceDate: "2026-09-02" },
  share,
  qs: options.qs ?? false,
});
const of = (...shares: number[]) => ({ phases: [{ letter: "A" as const, description: "", lines: shares.map((s, i) => line(`S-${100 + i}`, s)) }] });

describe("totalOf (FR-09, BR-01)", () => {
  it("sums KN-07 v3 of the sheet to exactly 99.980 %", () => {
    const sheet = [72.23, 5, 4, 0.2, 0.3, 8, 3, 2.5, 3, 0.5, 0.9, 0.1, 0.2, 0.05];
    expect(totalOf(of(...sheet))).toEqual({ total: 99_980, qs: null, status: "missing", difference: 20 });
  });

  it.each([
    [[99.99], "within"],
    [[100.01], "within"],
    [[50, 50.008], "within"],
    [[99.991], "within"],
    [[99.989], "missing"],
    [[100.011], "excess"],
  ])("%j is %s", (shares, status) => {
    expect(totalOf(of(...(shares as number[]))).status).toBe(status);
  });

  it("has no lines: 0 % and 100 % missing", () => {
    expect(totalOf({ phases: [{ letter: "A", description: "", lines: [] }] })).toEqual({ total: 0, qs: null, status: "missing", difference: 100_000 });
  });

  it("computes the q.s. water share as 100 % minus the others", () => {
    const water = line("S-001", null, { qs: true, inci: "Aqua" });
    const composition = { phases: [{ letter: "A" as const, description: "", lines: [water, line("S-002", 27.75)] }] };
    const total = totalOf(composition);
    expect(total).toEqual({ total: 100_000, qs: { lineId: water.id, share: 72_250 }, status: "within", difference: 0 });
    expect(shareOf(water, total)).toBe(72.25);
  });

  it("gives the q.s. line 0 % when the others are exactly 100 %", () => {
    const water = line("S-001", null, { qs: true });
    expect(totalOf({ phases: [{ letter: "A", description: "", lines: [water, line("S-002", 100)] }] }).qs).toEqual({ lineId: water.id, share: 0 });
  });

  it("reports an overflow when the others exceed 100 % with a q.s. line", () => {
    const water = line("S-001", null, { qs: true });
    const total = totalOf({ phases: [{ letter: "A", description: "", lines: [water, line("S-002", 80), line("S-003", 20.5)] }] });
    expect(total).toEqual({ total: 100_500, qs: { lineId: water.id, share: null }, status: "overflow", difference: 500 });
    expect(shareOf(water, total)).toBeNull();
  });
});

describe("shares (BR-03)", () => {
  it("accepts > 0, ≤ 100, up to 3 decimals", () => {
    for (const ok of [0.001, 2.5, 72.23, 100]) expect(ShareSchema.safeParse(ok).success).toBe(true);
    for (const bad of [0, -1, 100.001, 1.2345]) expect(ShareSchema.safeParse(bad).success).toBe(false);
  });

  it("reads a comma or a dot", () => {
    expect(parseShare("0,5")).toBe(0.5);
    expect(parseShare(" 0.5 ")).toBe(0.5);
    expect(parseShare("")).toBeNull();
    expect(parseShare("abc")).toBeNaN();
    expect(parseShare("1,2,3")).toBeNaN();
  });

  it("rounds to thousandths without float noise", () => {
    expect(toThousandths(0.1) + toThousandths(0.2)).toBe(300);
  });

  it("needs a share unless the line is q.s.", () => {
    expect(LineInputSchema.safeParse({ phase: "A", rawMaterialCode: "S-001", share: null, qs: true }).success).toBe(true);
    expect(LineInputSchema.safeParse({ phase: "A", rawMaterialCode: "S-001", share: null, qs: false }).success).toBe(false);
    expect(LineInputSchema.safeParse({ phase: "A", rawMaterialCode: "S-001", share: 5, qs: true }).success).toBe(false);
  });
});

describe("phases (BR-13, BR-24)", () => {
  it("adds the first free letter", () => {
    expect(nextLetter([{ letter: "A" }, { letter: "B" }, { letter: "C" }])).toBe("D");
    expect(nextLetter([{ letter: "A" }, { letter: "C" }])).toBe("B");
    expect(nextLetter(["A", "B", "C", "D", "E"].map((letter) => ({ letter: letter as "A" })))).toBeNull();
  });

  const composition = (phases: Composition["phases"]) => ({ number: "KN-07", version: 3, phases, ingredients: [], appliedLimits: null });

  it("keeps phases unique and ordered, a raw material once per phase and one q.s. line", () => {
    expect(CompositionSchema.safeParse(composition([{ letter: "A", description: "", lines: [] }, { letter: "C", description: "", lines: [] }])).success).toBe(true);
    expect(CompositionSchema.safeParse(composition([{ letter: "C", description: "", lines: [] }, { letter: "A", description: "", lines: [] }])).success).toBe(false);
    expect(CompositionSchema.safeParse(composition([{ letter: "A", description: "", lines: [line("S-002", 1), line("S-002", 2)] }])).success).toBe(false);
    expect(
      CompositionSchema.safeParse(
        composition([
          { letter: "A", description: "", lines: [line("S-001", 5)] },
          { letter: "C", description: "", lines: [line("S-001", 1)] },
        ]),
      ).success,
    ).toBe(true);
    expect(
      CompositionSchema.safeParse(
        composition([
          { letter: "A", description: "", lines: [line("S-001", null, { qs: true })] },
          { letter: "C", description: "", lines: [line("S-001", null, { qs: true })] },
        ]),
      ).success,
    ).toBe(false);
  });

  it("lists each inactive raw material once", () => {
    const inactive = line("S-012", 0.1, { active: false });
    const again = { ...line("S-012", 0.2, { active: false }), id: "l-999" };
    expect(inactiveRawMaterials({ phases: [{ letter: "A", description: "", lines: [line("S-001", 1), inactive] }, { letter: "C", description: "", lines: [again] }] }).map((r) => r.code)).toEqual(["S-012"]);
  });
});
