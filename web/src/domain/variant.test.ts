import { describe, expect, it } from "vitest";
import { sampleFormula as formula, sampleVersion } from "@/test/samples";
import type { FormulaVersion } from "./formula";
import { ROLES_OF_GROUP } from "./user";
import { closedByApproval, mayStartVariant, nextVariant, variantSources } from "./variant";

// Parallel variants (US-06; FR-32; BR-10, BR-25; specs/029-parallel-variants research R4, R5).

const keys = (versions: readonly Pick<FormulaVersion, "versionSeqNum" | "variantLetterCode">[]) => versions.map((v) => `${v.versionSeqNum}${v.variantLetterCode ?? ""}`);
const variant = (draft: FormulaVersion, n: number, letter: string): FormulaVersion => ({ ...draft, id: `00000003-0000-4000-8000-9${String(n).padStart(11, "0")}`, variantLetterCode: letter });

describe("nextVariant", () => {
  it("gives the next letter of the open variants' number", () => {
    expect(nextVariant(formula("KN-07"))).toEqual({ versionSeqNum: 3, variantLetterCode: "C" });
    expect(nextVariant(formula("TN-03"))).toEqual({ versionSeqNum: 1, variantLetterCode: "B" });
  });

  it("starts the version after the one in force with A when nothing is open", () => {
    expect(nextVariant(formula("SR-11"))).toEqual({ versionSeqNum: 2, variantLetterCode: "A" });
  });

  it("never reuses a letter, also of a variant not selected", () => {
    const kn07 = formula("KN-07");
    const closed = { ...kn07, versions: kn07.versions.map((v) => (v.variantLetterCode === "B" ? { ...v, versionStatusCode: "not_selected" as const } : v)) };
    expect(nextVariant(closed)).toEqual({ versionSeqNum: 3, variantLetterCode: "C" });
  });

  it("refuses a variant after Z", () => {
    const tn03 = formula("TN-03");
    const draft = tn03.versions[0]!;
    const full = { ...tn03, versions: [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((letter, n) => variant(draft, n, letter)) };
    expect(nextVariant(full)).toEqual({ refusal: "variant-letters-used" });
  });
});

describe("variantSources", () => {
  it("copies the version in force when there is one", () => {
    expect(keys(variantSources(formula("KN-07")))).toEqual(["2"]);
  });

  it("offers the open variants, changed last first, without a version in force", () => {
    const tn03 = formula("TN-03");
    const draft = tn03.versions[0]!;
    const two = { ...tn03, versions: [{ ...variant(draft, 1, "B"), lastChangeTs: "2026-12-02T10:00:00Z" }, draft] };
    expect(keys(variantSources(two))).toEqual(["1B", "1A"]);
  });
});

describe("mayStartVariant", () => {
  it("lets authors (technologists and senior technologists) start a variant, nobody else", () => {
    expect(mayStartVariant({ roles: [...ROLES_OF_GROUP.technologist] })).toBe(true);
    expect(mayStartVariant({ roles: [...ROLES_OF_GROUP.senior_technologist] })).toBe(true);
    for (const group of ["head_of_rd", "regulatory", "marketing_viewer"] as const) expect(mayStartVariant({ roles: [...ROLES_OF_GROUP[group]] })).toBe(false);
    expect(mayStartVariant(null)).toBe(false);
  });
});

describe("closedByApproval (BR-25)", () => {
  it("closes the other open variants of the approved one's number", () => {
    expect(keys(closedByApproval(formula("KN-07"), sampleVersion("KN-07", "3B")))).toEqual(["3A"]);
    expect(keys(closedByApproval(formula("ŻM-04"), sampleVersion("ŻM-04", "2A")))).toEqual([]);
  });
});
