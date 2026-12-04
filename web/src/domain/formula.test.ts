import { describe, expect, it } from "vitest";
import { seedFormulas } from "@/mocks/data/formulas";
import { FormulaInputSchema, FormulaSchema, summaryOf, visibleVersions } from "./formula";

const formula = (number: string) => {
  const found = seedFormulas().find((f) => f.number === number);
  if (!found) throw new Error(number);
  return found;
};

describe("summaryOf (FR-05)", () => {
  it("shows the version in force and the version in progress with its author and last change", () => {
    expect(summaryOf(formula("KN-07"), { withWork: true })).toEqual({
      number: "KN-07",
      name: "Krem nawilżający 50 ml",
      productType: "leave-on",
      current: { version: 2, approvedAt: "2026-07-10", notCompliant: false },
      inProgress: { version: 3, state: "draft" },
      author: "Tomasz Wróbel",
      changedAt: "2026-10-14",
      deviationPending: false,
    });
  });

  it("has no version in force for a formula with only a draft", () => {
    const summary = summaryOf(formula("TN-03"), { withWork: true });
    expect(summary.current).toBeNull();
    expect(summary.inProgress).toEqual({ version: 1, state: "draft" });
  });

  it("takes the approval date and the author of the version in force without work in progress", () => {
    const summary = summaryOf(formula("BL-05"), { withWork: true });
    expect(summary).toMatchObject({ inProgress: null, author: "Kamil Duda", changedAt: "2026-05-20" });
    expect(summary.current?.notCompliant).toBe(false); // the mock computes the flag on read (US-04)
  });

  it("shows the product type of the version in force, otherwise of the open version (FR-27)", () => {
    const kn07 = formula("KN-07");
    const changed = { ...kn07, versions: kn07.versions.map((v) => (v.state === "draft" ? { ...v, productType: "rinse-off" as const } : v)) };
    expect(summaryOf(changed, { withWork: true }).productType).toBe("leave-on");
    const tn03 = formula("TN-03");
    const draftOnly = { ...tn03, versions: tn03.versions.map((v) => ({ ...v, productType: "rinse-off" as const })) };
    expect(summaryOf(draftOnly, { withWork: true }).productType).toBe("rinse-off");
  });

  it("leaves out the work in progress and the author for marketing (FR-21)", () => {
    expect(summaryOf(formula("ŻM-04"), { withWork: false })).toMatchObject({
      current: { version: 1, approvedAt: "2026-02-11" },
      inProgress: null,
      author: null,
      changedAt: "2026-02-11",
    });
  });
});

describe("visibleVersions", () => {
  it("shows marketing the version in force and the superseded ones only", () => {
    expect(visibleVersions(formula("KN-07"), { withWork: false }).map((v) => v.version)).toEqual([2, 1]);
    expect(visibleVersions(formula("KN-07"), { withWork: true }).map((v) => v.version)).toEqual([3, 2, 1]);
  });
});

describe("FormulaSchema", () => {
  it("refuses two open versions (BR-10) and an approved version without an approver", () => {
    const kn07 = formula("KN-07");
    const open = kn07.versions[0];
    if (!open) throw new Error("no version");
    expect(FormulaSchema.safeParse({ ...kn07, versions: [open, { ...open, version: 4 }] }).success).toBe(false);
    expect(FormulaSchema.safeParse({ ...kn07, versions: [{ ...open, state: "approved" }] }).success).toBe(false);
  });
});

describe("FormulaInputSchema (FR-06, BR-12)", () => {
  it("stores the number in capitals without surrounding spaces", () => {
    expect(FormulaInputSchema.parse({ number: " kr-16 ", name: " Krem pod oczy ", productType: "leave-on" })).toEqual({
      number: "KR-16",
      name: "Krem pod oczy",
      productType: "leave-on",
    });
    expect(FormulaInputSchema.parse({ number: "żm-05", name: "Żel", productType: "rinse-off" }).number).toBe("ŻM-05");
  });

  it("refuses a number out of format, an empty name and a missing product type", () => {
    for (const number of ["KN07", "KN-", "-07", "", "KNXYZ-1"]) {
      expect(FormulaInputSchema.safeParse({ number, name: "X", productType: "leave-on" }).success).toBe(false);
    }
    expect(FormulaInputSchema.safeParse({ number: "KR-16", name: " ", productType: "leave-on" }).success).toBe(false);
    expect(FormulaInputSchema.safeParse({ number: "KR-16", name: "X" }).success).toBe(false);
  });
});
