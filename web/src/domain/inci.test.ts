import { describe, expect, it } from "vitest";
import { compositionOf } from "@/mocks/store";
import type { Phase } from "./composition";
import { inciListOf, inciTotals } from "./inci";

// The INCI list marketing sees (FR-31; BR-19; specs/037-formula-sheet-marketing-view spec FR-011).

const phasesOf = (number: string, version: string): Phase[] => {
  const composition = compositionOf(number, version);
  if (!composition) throw new Error(`${number} v${version}`);
  return composition.phases;
};

const line = (id: string, inci: string, share: number | null, qs = false) => ({
  id,
  rawMaterial: { code: `S-${id.slice(2).padStart(3, "0")}`, tradeName: inci, inci, function: "test", active: true },
  share,
  qs,
});

describe("inciListOf (spec FR-011)", () => {
  it("orders KN-07 v2 by total, water q.s. with its computed share, equal totals by name", () => {
    expect(inciListOf(phasesOf("KN-07", "2"))).toEqual([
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
    const phases: Phase[] = [
      { letter: "A", description: "", lines: [line("l-1", "Aqua", null, true), line("l-2", "Glycerin", 3), line("l-3", "Niacinamide", 5)] },
      { letter: "B", description: "", lines: [line("l-4", " glycerin ", 3)] },
    ];
    expect(inciListOf(phases)).toEqual(["Aqua", "Glycerin", "Niacinamide"]);
    expect(inciTotals(phases).get("glycerin")).toEqual({ inci: "Glycerin", total: 6000 });
    expect(inciTotals(phases).get("aqua")).toEqual({ inci: "Aqua", total: 89_000 });
  });
});
