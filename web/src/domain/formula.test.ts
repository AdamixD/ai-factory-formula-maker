import { describe, expect, it } from "vitest";
import { seedFormulas } from "@/mocks/data/formulas";
import { FormulaInputSchema, FormulaSchema, summaryOf, variantNote, versionKey, versionName, visibleVersions } from "./formula";

const formula = (number: string) => {
  const found = seedFormulas().find((f) => f.number === number);
  if (!found) throw new Error(number);
  return found;
};

describe("summaryOf (FR-05)", () => {
  it("shows the version in force and the variants in progress with their authors and last change (US-06)", () => {
    expect(summaryOf(formula("KN-07"), { withWork: true })).toEqual({
      number: "KN-07",
      name: "Krem nawilżający 50 ml",
      productType: "leave-on",
      current: { version: 2, approvedAt: "2026-07-10", notCompliant: false },
      inProgress: { version: 3, letter: null, count: 2, state: "submitted", states: ["submitted", "draft"] },
      author: "Kamil Duda, Tomasz Wróbel",
      changedAt: "2026-12-01",
      deviationPending: false,
    });
  });

  it("keeps the state of a variant with a pending deviation request among its work values (T-03, #27 R3-3)", () => {
    const kn07 = formula("KN-07");
    const pending = {
      inci: "Phenoxyethanol",
      total: 900,
      justification: "Konserwacja przy pH 6,0 wymaga 0,90 %.",
      requestedBy: kn07.versions.find((v) => v.letter === "A")!.author,
      requestedAt: "2026-12-15",
      decision: null,
      lapsed: false,
    };
    const withRequest = { ...kn07, versions: kn07.versions.map((v) => (v.letter === "A" && v.version === 3 ? { ...v, deviations: [pending] } : v)) };
    // v3 A is a draft with the request, v3 B is submitted: the formula matches "Szkic" as well.
    expect(summaryOf(withRequest, { withWork: true }).inProgress?.states).toEqual(["deviation", "submitted", "draft"]);
  });

  it("lists a submitted variant with a pending request under its state and the deviation (T-03, #27 R3-3)", () => {
    const zm04 = formula("ŻM-04");
    const open = zm04.versions.find((v) => v.state === "submitted")!;
    const pending = { inci: "Phenoxyethanol", total: 900, justification: "Wymaga 0,90 %.", requestedBy: open.author, requestedAt: "2026-12-15", decision: null, lapsed: false };
    const withRequest = { ...zm04, versions: zm04.versions.map((v) => (v === open ? { ...v, deviations: [pending] } : v)) };
    // its only open variant: "Przesłana" and "Odstępstwo do decyzji"
    expect(summaryOf(withRequest, { withWork: true }).inProgress).toMatchObject({ count: 1, state: "submitted", states: ["deviation", "submitted"] });
  });

  it("shows one variant with its letter and state", () => {
    expect(summaryOf(formula("ŻM-04"), { withWork: true }).inProgress).toEqual({ version: 2, letter: "A", count: 1, state: "submitted", states: ["submitted"] });
  });

  it("has no version in force for a formula with only a draft", () => {
    const summary = summaryOf(formula("TN-03"), { withWork: true });
    expect(summary.current).toBeNull();
    expect(summary.inProgress).toEqual({ version: 1, letter: "A", count: 1, state: "draft", states: ["draft"] });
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
    expect(visibleVersions(formula("KN-07"), { withWork: false }).map(versionKey)).toEqual(["2", "1"]);
    expect(visibleVersions(formula("KN-07"), { withWork: true }).map(versionKey)).toEqual(["3B", "3A", "2", "1"]);
  });
});

describe("FormulaSchema", () => {
  it("refuses open variants of two numbers (BR-10), a repeated key and an approved version without an approver", () => {
    const kn07 = formula("KN-07");
    const open = kn07.versions[0];
    if (!open) throw new Error("no version");
    expect(FormulaSchema.safeParse({ ...kn07, versions: [open, { ...open, version: 4 }] }).success).toBe(false);
    expect(FormulaSchema.safeParse({ ...kn07, versions: [open, { ...open }] }).success).toBe(false);
    expect(FormulaSchema.safeParse({ ...kn07, versions: [{ ...open, letter: null }] }).success).toBe(false);
    // Open variants take the number after the latest approved version (BR-10): v4 A next to v2 is refused.
    expect(FormulaSchema.safeParse({ ...kn07, versions: kn07.versions.map((v) => (v.state === "draft" || v.state === "submitted" ? { ...v, version: 4 } : v)) }).success).toBe(false);
    expect(FormulaSchema.safeParse(kn07).success).toBe(true);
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

describe("version keys and names (US-06, research R1, R3)", () => {
  it("keys a variant by number and letter and names it by its state", () => {
    const draft = { version: 3, letter: "B", state: "draft" as const };
    expect(versionKey(draft)).toBe("3B");
    expect(versionName(draft)).toBe("v3 B");
    expect(versionName({ ...draft, state: "not_selected" })).toBe("v3 B");
    expect(variantNote(draft)).toBeNull();
    expect(versionName({ ...draft, state: "approved" })).toBe("v3");
    expect(variantNote({ ...draft, state: "approved" })).toBe("wariant B");
    expect(variantNote({ ...draft, state: "superseded" })).toBe("wariant B");
  });

  it("keys and names a version approved before variants by its number alone", () => {
    const v2 = { version: 2, letter: null, state: "approved" as const };
    expect(versionKey(v2)).toBe("2");
    expect(versionName(v2)).toBe("v2");
    expect(variantNote(v2)).toBeNull();
  });

  it("hides the letters from marketing", () => {
    const kn07 = formula("KN-07");
    const approved = { ...kn07, versions: kn07.versions.map((v) => (v.version === 2 ? { ...v, letter: "B" } : v)) };
    expect(visibleVersions(approved, { withWork: false }).map((v) => v.letter)).toEqual([null, null]);
  });
});
