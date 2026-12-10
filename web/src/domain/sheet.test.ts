import { describe, expect, it } from "vitest";
import { PERSON_IDS } from "@/mocks/data/ids";
import { sampleComposition as composition, sampleFormula as formula, sampleVersion as version } from "@/test/samples";
import { batchOf } from "./batch";
import { gramsOf } from "./decimal";
import { mayHaveSheet, sheetOf, sheetVersion, supersededBy } from "./sheet";

// The formula sheet (FR-17, FR-38; BR-17, BR-20; specs/037-formula-sheet-marketing-view spec FR-001…FR-007).

describe("mayHaveSheet (BR-20)", () => {
  it("is true only for a version in force or superseded", () => {
    expect(mayHaveSheet(version("KN-07", "2"))).toBe(true);
    expect(mayHaveSheet(version("KN-07", "1"))).toBe(true);
    expect(mayHaveSheet(version("KN-07", "3A"))).toBe(false);
    expect(mayHaveSheet(version("KN-07", "3B"))).toBe(false);
    for (const versionStatusCode of ["not_selected", "discarded"] as const) expect(mayHaveSheet({ versionStatusCode })).toBe(false);
    expect(mayHaveSheet(undefined)).toBe(false);
  });
});

describe("sheetVersion (spec Edge Cases)", () => {
  it("takes the version in force without an id, otherwise the id's version", () => {
    const kn07 = formula("KN-07");
    expect(sheetVersion(kn07, "")?.versionSeqNum).toBe(2);
    expect(sheetVersion(kn07, version("KN-07", "1").id)?.versionSeqNum).toBe(1);
    expect(sheetVersion(kn07, version("KN-07", "3A").id)?.versionStatusCode).toBe("draft");
    expect(sheetVersion(kn07, "00000003-0000-4000-8000-999999999999")).toBeUndefined();
    expect(sheetVersion(formula("TN-03"), "")).toBeUndefined();
  });
});

describe("supersededBy (research R3)", () => {
  it("names the next approved version and its approval", () => {
    const kn07 = formula("KN-07");
    expect(supersededBy(kn07, version("KN-07", "1"))).toEqual({ versionSeqNum: 2, approvalTs: "2026-07-10T10:00:00Z" });
    expect(supersededBy(kn07, version("KN-07", "2"))).toBeNull();
  });
});

describe("sheetOf (spec FR-003, FR-004, FR-007)", () => {
  it("gives KN-07 v2 at 250 kg with the masses of the batch, water q.s. computed and the approval", () => {
    const v2 = composition("KN-07", "2");
    const sheet = sheetOf(formula("KN-07"), version("KN-07", "2"), v2, 2_500_000)!;
    const batch = batchOf(v2.phases, 2_500_000);
    expect(sheet).toMatchObject({ formulaNum: "KN-07", formulaName: "Krem nawilżający 50 ml", versionSeqNum: 2, productTypeCode: "leave_on", batchSizeGramQty: "250000", supersededBy: null });
    expect(sheet.phases.map((p) => p.phaseLetterCode)).toEqual(["a", "b", "c"]);
    expect(sheet.phases.flatMap((p) => p.lines.map((l) => l.massGramQty))).toEqual(batch.lines.map((l) => gramsOf(l.mass ?? 0)));
    expect(sheet.phases[0]!.lines[0]).toMatchObject({ rawMaterialCode: "S-001", inciNames: ["Aqua"], qsFlag: true, lineSharePct: "72.35" });
    expect(sheet).toMatchObject({ totalSharePct: "100", totalMassGramQty: gramsOf(batch.total) });
    expect(sheet.approvedBy).toEqual({ id: PERSON_IDS.anna, userName: "Anna Kowal" });
    expect(sheet.approvalTs).toBe("2026-07-10T10:00:00Z");
    expect(sheet.deviations).toEqual([]);
  });

  it("lists the accepted deviation of KR-15 v1", () => {
    const sheet = sheetOf(formula("KR-15"), version("KR-15", "1"), composition("KR-15", "1"), 50_000)!;
    expect(sheet.deviations).toEqual([
      { inciName: "Phenoxyethanol", ingredientTotalSharePct: "0.95", decidedBy: { id: PERSON_IDS.piotr, userName: "dr Piotr Nowicki" }, decisionTs: "2026-09-18T10:00:00Z" },
    ]);
  });

  it("marks a superseded version and gives nothing for a draft", () => {
    const kn07 = formula("KN-07");
    expect(sheetOf(kn07, version("KN-07", "1"), composition("KN-07", "1"), 50_000)?.supersededBy).toEqual({ versionSeqNum: 2, approvalTs: "2026-07-10T10:00:00Z" });
    expect(sheetOf(kn07, version("KN-07", "3A"), composition("KN-07", "3A"), 50_000)).toBeNull();
  });
});
