import { describe, expect, it } from "vitest";
import { compositionOf } from "@/mocks/store";
import { batchOf, batchOfParam, batchParam, parseBatchSize } from "./batch";
import type { Phase } from "./composition";

// Batch scaling and cost (FR-17, FR-18; BR-17; specs/018-batch-scaling data-model.md). The sample
// KN-07 v3 is SRC-06@v1 (total 99,980 %) with the catalogue's prices.

const phasesOf = (number: string, version: number): Phase[] => {
  const composition = compositionOf(number, version);
  if (!composition) throw new Error(`${number} v${version}`);
  return composition.phases;
};
const lineOf = (phases: Phase[], code: string) => phases.flatMap((p) => p.lines).find((l) => l.rawMaterial.code === code)?.id;

describe("parseBatchSize (spec FR-002)", () => {
  it("reads kg and g with a comma or a dot, in decigrams", () => {
    expect(parseBatchSize("5", "kg")).toEqual({ ok: true, size: 50_000 });
    expect(parseBatchSize("1,5", "kg")).toEqual({ ok: true, size: 15_000 });
    expect(parseBatchSize("1.5", "kg")).toEqual({ ok: true, size: 15_000 });
    expect(parseBatchSize("10,001", "kg")).toEqual({ ok: true, size: 100_010 });
    expect(parseBatchSize("1500", "g")).toEqual({ ok: true, size: 15_000 });
    expect(parseBatchSize("2,5", "g")).toEqual({ ok: true, size: 25 });
  });

  it("refuses an empty, invalid, too precise, too small or too large size", () => {
    for (const [text, unit] of [["", "kg"], ["abc", "kg"], ["-1", "kg"], ["1,0005", "kg"], ["2,55", "g"], ["0", "kg"], ["0,5", "g"], ["1000,001", "kg"]] as const) {
      expect(parseBatchSize(text, unit).ok, `${text} ${unit}`).toBe(false);
    }
    expect(parseBatchSize("1", "g")).toEqual({ ok: true, size: 10 });
    expect(parseBatchSize("1000", "kg")).toEqual({ ok: true, size: 10_000_000 });
  });

  it("writes and reads the address form", () => {
    expect(batchParam("2,5", "kg")).toBe("2.5kg");
    expect(batchOfParam("2.5kg")).toEqual({ text: "2,5", unit: "kg", size: 25_000 });
    expect(batchOfParam("1500g")).toEqual({ text: "1500", unit: "g", size: 15_000 });
    expect(batchOfParam("0kg")).toBeNull();
    expect(batchOfParam("5 kg")).toBeNull();
  });
});

describe("batchOf (FR-17, BR-17)", () => {
  const kn07 = phasesOf("KN-07", 3);

  it("scales KN-07 v3 to 5 kg in grams with 0,1 g", () => {
    const batch = batchOf(kn07, 50_000);
    const mass = (code: string) => batch.lines.find((l) => l.lineId === lineOf(kn07, code))?.mass;
    expect(batch.unit).toBe("g");
    expect(mass("S-001")).toBe(36_115); // 3 611,5 g
    expect(mass("S-002")).toBe(2_500);
    expect(mass("S-016")).toBe(25);
    expect(batch.total).toBe(49_990); // 4 999,0 g
    expect(batch.difference).toBe(-10);
    expect(batch.complete).toBe(true);
  });

  it("scales KN-07 v3 to 250 kg in kilograms with 1 g", () => {
    const batch = batchOf(kn07, 2_500_000);
    expect(batch.unit).toBe("kg");
    expect(batch.lines.find((l) => l.lineId === lineOf(kn07, "S-001"))?.mass).toBe(1_805_750); // 180,575 kg
    expect(batch.lines.every((l) => (l.mass ?? 0) % 10 === 0)).toBe(true);
  });

  it("switches at 10 kg and rounds half up", () => {
    expect(batchOf(kn07, 100_000).unit).toBe("g");
    expect(batchOf(kn07, 100_010).unit).toBe("kg");
    const mass = (code: string, size: number) => batchOf(kn07, size).lines.find((l) => l.lineId === lineOf(kn07, code))?.mass;
    // an exact half goes up: S-001 72,23 % of 1 500 g = 1 083,45 g → 1 083,5 g
    expect(mass("S-001", 15_000)).toBe(10_835);
    // below a half goes down: S-016 0,05 % of 10,001 kg = 5,0005 g → 5 g at 1 g precision
    expect(mass("S-016", 100_010)).toBe(50);
    // above a half goes up: S-016 0,05 % of 101 g = 0,0505 g → 0,1 g
    expect(mass("S-016", 1_010)).toBe(1);
  });

  it("gives a q.s. water line its computed share, and none on overflow", () => {
    const v2 = phasesOf("KN-07", 2);
    const batch = batchOf(v2, 50_000);
    expect(batch.lines.find((l) => l.lineId === lineOf(v2, "S-001"))?.mass).toBe(36_175); // 72,350 %
    expect(batch.total).toBe(50_000);
    const overflow: Phase[] = v2.map((p) => (p.letter === "B" ? { ...p, lines: p.lines.map((l) => (l.rawMaterial.code === "S-006" ? { ...l, share: 90 } : l)) } : p));
    const over = batchOf(overflow, 50_000);
    expect(over.lines.find((l) => l.lineId === lineOf(v2, "S-001"))).toMatchObject({ mass: null, cost: null });
    expect(over.complete).toBe(false);
  });
});

describe("batchOf costs (FR-18)", () => {
  const kn07 = phasesOf("KN-07", 3);
  const batch = batchOf(kn07, 50_000);
  const cost = (code: string) => batch.lines.find((l) => l.lineId === lineOf(kn07, code))?.cost;

  it("costs each line from its rounded mass, half up to 0,01 zł", () => {
    expect(cost("S-005")).toBe(2_150); // 10,0 g × 2 150,00 zł/kg = 21,50 zł
    expect(cost("S-008")).toBe(263); // 125,0 g × 21,00 zł/kg = 2,625 zł → 2,63 zł
    expect(cost("S-001")).toBe(18); // 3 611,5 g × 0,05 zł/kg = 0,180575 zł
  });

  it("sums the batch cost, the cost of 1 kg and the oldest price date", () => {
    expect(batch.cost).toBe(7_639); // 76,39 zł
    expect(batch.costPerKg).toBe(1_528); // 15,278 → 15,28 zł/kg
    expect(batch.oldestPriceDate).toBe("2026-09-02");
  });
});
