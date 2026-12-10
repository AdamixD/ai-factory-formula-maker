import { describe, expect, it } from "vitest";
import { sampleComposition } from "@/test/samples";
import { inciListOf, inciTotals } from "./inci";

// The INCI list a marketing viewer sees (FR-31; BR-19; specs/037-formula-sheet-marketing-view spec FR-011).

const linesOf = (key: string) => sampleComposition("KN-07", key).phases.flatMap((p) => p.lines.map((l) => ({ inciName: l.rawMaterial.inciName, lineSharePct: l.lineSharePct, qsFlag: l.qsFlag })));
const line = (inciName: string, lineSharePct: string | null, qsFlag = false) => ({ inciName, lineSharePct, qsFlag });

describe("inciListOf (spec FR-011)", () => {
  it("orders KN-07 v2 by total, water q.s. with its computed share, equal totals by name", () => {
    expect(inciListOf(linesOf("2"))).toEqual([
      "Aqua",
      "Caprylic/Capric Triglyceride",
      "Glycerin",
      "Niacinamide",
      "Butyrospermum Parkii Butter",
      "Cetearyl Alcohol",
      "Glyceryl Stearate",
      "Phenoxyethanol",
      "Tocopherol",
      "Xanthan Gum",
      "Parfum",
      "Sodium Hyaluronate",
      "Ethylhexylglycerin",
      "Citric Acid",
    ]);
  });

  it("counts the same INCI from two raw materials once, with the sum of its shares", () => {
    const lines = [line("Aqua", null, true), line("Glycerin", "3"), line("Niacinamide", "5"), line(" glycerin ", "3")];
    expect(inciListOf(lines)).toEqual(["Aqua", "Glycerin", "Niacinamide"]);
    expect(inciTotals(lines).get("glycerin")).toEqual({ inciName: "Glycerin", total: 6000 });
    expect(inciTotals(lines).get("aqua")).toEqual({ inciName: "Aqua", total: 89_000 });
  });
});
