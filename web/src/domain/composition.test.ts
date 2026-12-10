import { describe, expect, it } from "vitest";
import { sampleId } from "@/mocks/data/ids";
import { type FormulaLine, inactiveRawMaterials, type Phase, shareOf, sumOf, totalOf } from "./composition";
import { decimalText, percentOf, thousandthsOf } from "./decimal";

// The total of a composition and the q.s. share (FR-09, BR-01, BR-02). The cases of the rules
// themselves (a share, the total's tolerance, a line's share, the phase letters, the q.s. line, a
// raw material once per phase) live in tests/vectors/ (src/domain/invariants.test.ts).

let next = 0;
const line = (code: string, share: string | null, options: { qs?: boolean; inci?: string; active?: boolean } = {}): FormulaLine => ({
  id: sampleId("line", ++next),
  rawMaterial: {
    id: sampleId("rawMaterial", Number(code.slice(2))),
    rawMaterialCode: code,
    tradeName: code,
    inciName: options.inci ?? code,
    functionDesc: "f",
    rawMaterialStatusCode: options.active === false ? "inactive" : "active",
  },
  lineSharePct: share,
  qsFlag: options.qs ?? false,
});
const phase = (lines: FormulaLine[], letter: Phase["phaseLetterCode"] = "a"): Phase => ({ id: sampleId("phase", ++next), phaseLetterCode: letter, phaseDesc: "", lines });
const of = (...shares: string[]) => ({ phases: [phase(shares.map((s, i) => line(`S-${100 + i}`, s)))] });

describe("decimals (BR-03, BR-17)", () => {
  it("reads and writes shares as strings without floats", () => {
    expect(thousandthsOf("0.1") + thousandthsOf("0.2")).toBe(300);
    expect(percentOf(72_230)).toBe("72.23");
    expect(percentOf(100_000)).toBe("100");
    expect(percentOf(0)).toBe("0");
    expect(thousandthsOf("2,5")).toBeNaN();
    expect(decimalText(" 2,5 ")).toBe("2.5");
  });
});

describe("totalOf (FR-09, BR-01)", () => {
  it("sums KN-07 v3 of the sheet to exactly 99.980 %", () => {
    const sheet = ["72.23", "5", "4", "0.2", "0.3", "8", "3", "2.5", "3", "0.5", "0.9", "0.1", "0.2", "0.05"];
    expect(totalOf(of(...sheet))).toEqual({ totalSharePct: "99.98", status: "missing", differenceSharePct: "0.02", qsSharePct: null });
  });

  it("has no lines: 0 % and 100 % missing", () => {
    expect(totalOf({ phases: [phase([])] })).toEqual({ totalSharePct: "0", status: "missing", differenceSharePct: "100", qsSharePct: null });
  });

  it("computes the q.s. water share as 100 % minus the others", () => {
    const water = line("S-001", null, { qs: true, inci: "Aqua" });
    expect(totalOf({ phases: [phase([water, line("S-002", "27.75")])] })).toEqual({ totalSharePct: "100", status: "within", differenceSharePct: "0", qsSharePct: "72.25" });
  });

  it("gives the q.s. line 0 % when the others are exactly 100 %", () => {
    expect(sumOf([line("S-001", null, { qs: true }), line("S-002", "100")]).qs).toBe(0);
  });

  it("reports an overflow when the others exceed 100 % with a q.s. line, whose share is then unknown", () => {
    const lines = [line("S-001", null, { qs: true }), line("S-002", "80"), line("S-003", "20.5")];
    expect(totalOf({ phases: [phase(lines)] })).toEqual({ totalSharePct: "100.5", status: "overflow", differenceSharePct: "0.5", qsSharePct: null });
  });

  it("reads a line's share as the API answers it, the q.s. line's computed one included", () => {
    expect(shareOf(line("S-001", "72.25", { qs: true }))).toBe(72_250);
    expect(shareOf(line("S-001", null, { qs: true }))).toBeNull();
  });
});

describe("inactiveRawMaterials (FR-04)", () => {
  it("lists each inactive raw material once", () => {
    const inactive = line("S-012", "0.1", { active: false });
    const again = { ...line("S-012", "0.2", { active: false }), id: sampleId("line", 999) };
    expect(inactiveRawMaterials({ phases: [phase([line("S-001", "1"), inactive]), phase([again], "c")] }).map((r) => r.rawMaterialCode)).toEqual(["S-012"]);
  });
});
