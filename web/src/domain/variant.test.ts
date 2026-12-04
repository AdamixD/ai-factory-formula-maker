import { describe, expect, it } from "vitest";
import { seedFormulas } from "@/mocks/data/formulas";
import type { Formula, FormulaVersion } from "./formula";
import { closedByApproval, mayStartVariant, nextVariant, variantSources } from "./variant";

// Parallel variants (US-06; FR-32; BR-10, BR-25; specs/029-parallel-variants research R4, R5).

const formula = (number: string): Formula => {
  const found = seedFormulas().find((f) => f.number === number);
  if (!found) throw new Error(number);
  return found;
};

const keys = (versions: readonly Pick<FormulaVersion, "version" | "letter">[]) => versions.map((v) => `${v.version}${v.letter ?? ""}`);

describe("nextVariant", () => {
  it("gives the next letter of the open variants' number", () => {
    expect(nextVariant(formula("KN-07"))).toEqual({ version: 3, letter: "C" });
    expect(nextVariant(formula("TN-03"))).toEqual({ version: 1, letter: "B" });
  });

  it("starts the version after the one in force with A when nothing is open", () => {
    expect(nextVariant(formula("SR-11"))).toEqual({ version: 2, letter: "A" });
  });

  it("never reuses a letter, also of a variant not selected", () => {
    const kn07 = formula("KN-07");
    const closed = { ...kn07, versions: kn07.versions.map((v) => (v.letter === "B" ? { ...v, state: "not_selected" as const } : v)) };
    expect(nextVariant(closed)).toEqual({ version: 3, letter: "C" });
  });

  it("refuses a variant after Z", () => {
    const tn03 = formula("TN-03");
    const draft = tn03.versions[0]!;
    const full = { ...tn03, versions: [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"].map((letter) => ({ ...draft, letter })) };
    expect(nextVariant(full)).toEqual({ refusal: "letters" });
  });
});

describe("variantSources", () => {
  it("copies the version in force when there is one", () => {
    expect(keys(variantSources(formula("KN-07")))).toEqual(["2"]);
  });

  it("offers the open variants, changed last first, without a version in force", () => {
    const tn03 = formula("TN-03");
    const draft = tn03.versions[0]!;
    const two = { ...tn03, versions: [{ ...draft, letter: "B", changedAt: "2026-12-02" }, draft] };
    expect(keys(variantSources(two))).toEqual(["1B", "1A"]);
  });
});

describe("mayStartVariant", () => {
  it("lets technologists and senior technologists start a variant, nobody else", () => {
    expect(mayStartVariant({ role: "technologist" })).toBe(true);
    expect(mayStartVariant({ role: "senior-technologist" })).toBe(true);
    for (const role of ["head-of-rd", "regulatory", "marketing"] as const) expect(mayStartVariant({ role })).toBe(false);
    expect(mayStartVariant(null)).toBe(false);
  });
});

describe("closedByApproval (BR-25)", () => {
  it("closes the other open variants of the approved one's number", () => {
    const kn07 = formula("KN-07");
    expect(keys(closedByApproval(kn07, { version: 3, letter: "B" }))).toEqual(["3A"]);
    expect(keys(closedByApproval(formula("ŻM-04"), { version: 2, letter: "A" }))).toEqual([]);
  });
});
