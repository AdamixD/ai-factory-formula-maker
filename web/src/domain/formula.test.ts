import { describe, expect, it } from "vitest";
import { formulaId } from "@/mocks/data/ids";
import { sampleFormula as formula } from "@/test/samples";
import type { Deviation } from "./approval";
import { type FormulaVersion, FormulaInputSchema, FormulaSchema, summaryOf, variantNote, versionName, visibleVersions } from "./formula";

// Formulas and their versions (FR-05, FR-06, FR-27, FR-31, FR-32). That a name is not blank is the
// vector formula-name (src/domain/invariants.test.ts).

const keys = (versions: readonly Pick<FormulaVersion, "versionSeqNum" | "variantLetterCode">[]) => versions.map((v) => `${v.versionSeqNum}${v.variantLetterCode ?? ""}`);
const request = (requestedBy: FormulaVersion["author"]): Deviation => ({
  id: "00000008-0000-4000-8000-000000000099",
  ingredientId: "00000007-0000-4000-8000-000000000010",
  inciName: "Phenoxyethanol",
  deviationStatusCode: "requested",
  ingredientTotalSharePct: "0.9",
  justificationDesc: "Konserwacja przy pH 6,0 wymaga 0,90 %.",
  requestedBy,
  requestTs: "2026-12-15T09:00:00Z",
  decidedBy: null,
  decisionTs: null,
  decisionCommentDesc: null,
});

describe("summaryOf (FR-05)", () => {
  it("shows the version in force and the variants in progress with their authors and last change (US-06)", () => {
    expect(summaryOf(formula("KN-07"), { withWork: true })).toEqual({
      id: formulaId("KN-07"),
      formulaNum: "KN-07",
      formulaName: "Krem nawilżający 50 ml",
      productTypeCode: "leave_on",
      current: { versionSeqNum: 2, approvalTs: "2026-07-10T10:00:00Z", notCompliantFlag: false },
      inProgress: { versionSeqNum: 3, variantLetterCode: null, count: 2, versionStatusCode: "submitted", workStates: ["submitted", "draft"] },
      author: "Kamil Duda, Tomasz Wróbel",
      lastChangeTs: "2026-12-01T10:00:00Z",
      deviationPending: false,
    });
  });

  it("keeps the state of a variant with a pending deviation request among its work values (T-03, #27 R3-3)", () => {
    const kn07 = formula("KN-07");
    const withRequest = {
      ...kn07,
      versions: kn07.versions.map((v) => (v.variantLetterCode === "A" && v.versionSeqNum === 3 ? { ...v, deviations: [request(v.author)] } : v)),
    };
    // v3 A is a draft with the request, v3 B is submitted: the formula matches "Szkic" as well.
    expect(summaryOf(withRequest, { withWork: true }).inProgress?.workStates).toEqual(["deviation", "submitted", "draft"]);
  });

  it("lists a submitted variant with a pending request under its state and the deviation (T-03, #27 R3-3)", () => {
    const zm04 = formula("ŻM-04");
    const withRequest = { ...zm04, versions: zm04.versions.map((v) => (v.versionStatusCode === "submitted" ? { ...v, deviations: [request(v.author)] } : v)) };
    // its only open variant: "Przesłana" and "Odstępstwo do decyzji"
    expect(summaryOf(withRequest, { withWork: true }).inProgress).toMatchObject({ count: 1, versionStatusCode: "submitted", workStates: ["deviation", "submitted"] });
  });

  it("shows one variant with its letter and state", () => {
    expect(summaryOf(formula("ŻM-04"), { withWork: true }).inProgress).toEqual({
      versionSeqNum: 2,
      variantLetterCode: "A",
      count: 1,
      versionStatusCode: "submitted",
      workStates: ["submitted"],
    });
  });

  it("has no version in force for a formula with only a draft", () => {
    const summary = summaryOf(formula("TN-03"), { withWork: true });
    expect(summary.current).toBeNull();
    expect(summary.inProgress).toEqual({ versionSeqNum: 1, variantLetterCode: "A", count: 1, versionStatusCode: "draft", workStates: ["draft"] });
  });

  it("takes the approval and the author of the version in force without work in progress", () => {
    const summary = summaryOf(formula("BL-05"), { withWork: true });
    expect(summary).toMatchObject({ inProgress: null, author: "Kamil Duda", lastChangeTs: "2026-05-20T10:00:00Z" });
    expect(summary.current?.notCompliantFlag).toBe(false); // the mock computes the flag on read (US-04)
  });

  it("shows the product type of the version in force, otherwise of the open version (FR-27)", () => {
    const kn07 = formula("KN-07");
    const changed = { ...kn07, versions: kn07.versions.map((v) => (v.versionStatusCode === "draft" ? { ...v, productTypeCode: "rinse_off" as const } : v)) };
    expect(summaryOf(changed, { withWork: true }).productTypeCode).toBe("leave_on");
    const tn03 = formula("TN-03");
    const draftOnly = { ...tn03, versions: tn03.versions.map((v) => ({ ...v, productTypeCode: "rinse_off" as const })) };
    expect(summaryOf(draftOnly, { withWork: true }).productTypeCode).toBe("rinse_off");
  });

  it("leaves out the work in progress and the author for a marketing viewer (FR-31, BR-19)", () => {
    expect(summaryOf(formula("ŻM-04"), { withWork: false })).toMatchObject({
      current: { versionSeqNum: 1, approvalTs: "2026-02-11T10:00:00Z" },
      inProgress: null,
      author: null,
      lastChangeTs: "2026-02-11T10:00:00Z",
    });
  });
});

describe("visibleVersions", () => {
  it("shows a marketing viewer the version in force and the superseded ones only", () => {
    expect(keys(visibleVersions(formula("KN-07"), { withWork: false }))).toEqual(["2", "1"]);
    expect(keys(visibleVersions(formula("KN-07"), { withWork: true }))).toEqual(["3B", "3A", "2", "1"]);
  });

  it("hides the letters from a marketing viewer", () => {
    const kn07 = formula("KN-07");
    const approved = { ...kn07, versions: kn07.versions.map((v) => (v.versionSeqNum === 2 ? { ...v, variantLetterCode: "B" } : v)) };
    expect(visibleVersions(approved, { withWork: false }).map((v) => v.variantLetterCode)).toEqual([null, null]);
  });
});

describe("FormulaSchema", () => {
  it("refuses open variants of two numbers (BR-10), a repeated number and letter and an approved version without an approver", () => {
    const kn07 = formula("KN-07");
    const open = kn07.versions[0]!;
    expect(FormulaSchema.safeParse({ ...kn07, versions: [open, { ...open, versionSeqNum: 4 }] }).success).toBe(false);
    expect(FormulaSchema.safeParse({ ...kn07, versions: [open, { ...open }] }).success).toBe(false);
    expect(FormulaSchema.safeParse(kn07).success).toBe(true);
    expect(FormulaSchema.safeParse({ ...kn07, versions: [{ ...open, versionStatusCode: "approved" }] }).success).toBe(false);
  });
});

describe("FormulaInputSchema (FR-06, BR-12)", () => {
  it("stores the number in capitals and the name without surrounding spaces", () => {
    expect(FormulaInputSchema.parse({ formulaNum: " kr-16 ", formulaName: " Krem pod oczy ", productTypeCode: "leave_on" })).toEqual({
      formulaNum: "KR-16",
      formulaName: "Krem pod oczy",
      productTypeCode: "leave_on",
    });
    expect(FormulaInputSchema.parse({ formulaNum: "żm-05", formulaName: "Żel", productTypeCode: "rinse_off" }).formulaNum).toBe("ŻM-05");
  });

  it("refuses a number out of format and a missing product type", () => {
    for (const formulaNum of ["KN07", "KN-", "-07", "", "KNXYZ-1"]) {
      expect(FormulaInputSchema.safeParse({ formulaNum, formulaName: "X", productTypeCode: "leave_on" }).success).toBe(false);
    }
    expect(FormulaInputSchema.safeParse({ formulaNum: "KR-16", formulaName: "X" }).success).toBe(false);
  });
});

describe("version names (US-06, research R3)", () => {
  it("names a variant by its state", () => {
    const draft = { versionSeqNum: 3, variantLetterCode: "B", versionStatusCode: "draft" as const };
    expect(versionName(draft)).toBe("v3 B");
    expect(versionName({ ...draft, versionStatusCode: "not_selected" })).toBe("v3 B");
    expect(variantNote(draft)).toBeNull();
    expect(versionName({ ...draft, versionStatusCode: "approved" })).toBe("v3");
    expect(variantNote({ ...draft, versionStatusCode: "approved" })).toBe("wariant B");
    expect(variantNote({ ...draft, versionStatusCode: "superseded" })).toBe("wariant B");
  });

  it("names a version approved before variants by its number alone", () => {
    const v2 = { versionSeqNum: 2, variantLetterCode: null, versionStatusCode: "approved" as const };
    expect(versionName(v2)).toBe("v2");
    expect(variantNote(v2)).toBeNull();
  });
});
