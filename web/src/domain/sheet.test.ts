import { describe, expect, it } from "vitest";
import { compositionOf } from "@/mocks/store";
import { seedFormulas } from "@/mocks/data/formulas";
import { batchOf } from "./batch";
import { findVersion, type Formula } from "./formula";
import { mayHaveSheet, sheetOf, sheetVersion, supersededBy } from "./sheet";

// The formula sheet (FR-19; BR-17, BR-20; specs/037-formula-sheet-marketing-view spec FR-001…FR-007).

const formula = (number: string): Formula => {
  const found = seedFormulas().find((f) => f.number === number);
  if (!found) throw new Error(number);
  return found;
};
const composition = (number: string, key: string) => {
  const found = compositionOf(number, key);
  if (!found) throw new Error(`${number} ${key}`);
  return found;
};

describe("mayHaveSheet (BR-20)", () => {
  it("is true only for a version in force or superseded", () => {
    const kn07 = formula("KN-07");
    expect(mayHaveSheet(findVersion(kn07, "2"))).toBe(true);
    expect(mayHaveSheet(findVersion(kn07, "1"))).toBe(true);
    expect(mayHaveSheet(findVersion(kn07, "3A"))).toBe(false);
    expect(mayHaveSheet(findVersion(kn07, "3B"))).toBe(false);
    for (const state of ["not_selected", "discarded"] as const) expect(mayHaveSheet({ state })).toBe(false);
    expect(mayHaveSheet(undefined)).toBe(false);
  });
});

describe("sheetVersion (spec Edge Cases)", () => {
  it("takes the version in force without a key, the key's version, or the approved version of the key's number", () => {
    const kn07 = formula("KN-07");
    expect(sheetVersion(kn07, "")?.version).toBe(2);
    expect(sheetVersion(kn07, "1")?.version).toBe(1);
    expect(sheetVersion(kn07, "2B")?.version).toBe(2);
    expect(sheetVersion(kn07, "3A")?.state).toBe("draft");
    expect(sheetVersion(kn07, "9")).toBeUndefined();
    expect(sheetVersion(formula("TN-03"), "")).toBeUndefined();
  });
});

describe("supersededBy (research R3)", () => {
  it("names the next approved version and its approval date", () => {
    const kn07 = formula("KN-07");
    expect(supersededBy(kn07, findVersion(kn07, "1")!)).toEqual({ version: 2, approvedAt: "2026-07-10" });
    expect(supersededBy(kn07, findVersion(kn07, "2")!)).toBeNull();
  });
});

describe("sheetOf (spec FR-003, FR-004, FR-007)", () => {
  it("gives KN-07 v2 at 250 kg with the masses of the batch, water q.s. computed and the approval", () => {
    const kn07 = formula("KN-07");
    const phases = composition("KN-07", "2").phases;
    const sheet = sheetOf(kn07, findVersion(kn07, "2")!, { phases }, 2_500_000)!;
    const batch = batchOf(phases, 2_500_000);
    expect(sheet).toMatchObject({ number: "KN-07", name: "Krem nawilżający 50 ml", version: 2, productType: "leave-on", batch: { size: 2_500_000, unit: "kg" }, supersededBy: null });
    expect(sheet.phases.map((p) => p.letter)).toEqual(["A", "B", "C"]);
    expect(sheet.phases.flatMap((p) => p.lines.map((l) => l.mass))).toEqual(batch.lines.map((l) => l.mass));
    expect(sheet.phases[0]!.lines[0]).toMatchObject({ inci: "Aqua", qs: true, share: 72_350 });
    expect(sheet.total).toEqual({ share: 100_000, mass: batch.total });
    expect(sheet.approval).toEqual({ by: { id: "u-anna-kowal", name: "Anna Kowal" }, at: "2026-07-10" });
    expect(sheet.deviations).toEqual([]);
  });

  it("lists the accepted deviation of KR-15 v1", () => {
    const kr15 = formula("KR-15");
    const sheet = sheetOf(kr15, findVersion(kr15, "1")!, composition("KR-15", "1"), 50_000)!;
    expect(sheet.deviations).toEqual([{ inci: "Phenoxyethanol", total: 950, by: { id: "u-piotr-nowicki", name: "dr Piotr Nowicki" }, at: "2026-09-18" }]);
  });

  it("marks a superseded version and gives nothing for a draft", () => {
    const kn07 = formula("KN-07");
    expect(sheetOf(kn07, findVersion(kn07, "1")!, composition("KN-07", "1"), 50_000)?.supersededBy).toEqual({ version: 2, approvedAt: "2026-07-10" });
    expect(sheetOf(kn07, findVersion(kn07, "3A")!, composition("KN-07", "3A"), 50_000)).toBeNull();
  });
});
