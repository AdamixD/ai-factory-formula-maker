import { describe, expect, it } from "vitest";
import { ApiError } from "@/api/client";
import {
  addLine,
  addPhase,
  changeLine,
  changeProductType,
  createFormula,
  describePhase,
  getComposition,
  getFormula,
  getFormulaSheet,
  getInciList,
  listFormulas,
  moveLine,
  removeLine,
  removePhase,
} from "@/api/formulas";
import { limitImpact, setLimit } from "@/api/ingredients";
import { getRawMaterial, setRawMaterialStatus } from "@/api/raw-materials";
import type { Composition, FormulaLineInput, PhaseLetter } from "@/domain/composition";
import { formulaId, ingredientId, PERSON_IDS, rawMaterialId, versionId } from "@/mocks/data/ids";
import { refusal, signInAs } from "@/test/api";

// The formula mock answers as contracts/openapi.yaml has it and filters by the caller's roles
// (FR-05, FR-21, BR-19).

const KN07 = formulaId("KN-07");
const V3A = versionId("KN-07", "3A");

describe("formulas mock", () => {
  it("refuses the list without a session", async () => {
    await expect(listFormulas()).rejects.toBeInstanceOf(ApiError);
  });

  it("lists all eight formulas with the work in progress for a technologist", async () => {
    await signInAs("tomasz");
    const rows = await listFormulas();
    expect(rows.map((row) => row.formulaNum).sort()).toEqual(["BL-05", "KN-07", "KR-15", "ML-09", "SR-11", "SZ-02", "TN-03", "ŻM-04"]);
    expect(rows.find((row) => row.formulaNum === "ŻM-04")?.inProgress).toEqual({
      versionSeqNum: 2,
      variantLetterCode: "A",
      count: 1,
      versionStatusCode: "submitted",
      workStates: ["submitted"],
    });
  });

  it("lists only formulas with an approved version, without work or authors, for a marketing viewer", async () => {
    await signInAs("julia");
    const rows = await listFormulas();
    expect(rows).toHaveLength(7);
    expect(rows.some((row) => row.formulaNum === "TN-03")).toBe(false);
    expect(rows.every((row) => row.inProgress === null && row.author === null)).toBe(true);
  });

  it("gives a marketing viewer only the approved versions of a formula, without letters, and hides a draft-only formula", async () => {
    await signInAs("julia");
    expect((await getFormula(KN07))?.versions.map((v) => [v.versionStatusCode, v.variantLetterCode])).toEqual([
      ["approved", null],
      ["superseded", null],
    ]);
    expect(await getFormula(formulaId("TN-03"))).toBeNull();
  });

  it("finds a formula by its id, and none for an unknown id", async () => {
    await signInAs("ewa");
    expect((await getFormula(formulaId("ŻM-04")))?.formulaName).toBe("Żel myjący do twarzy");
    expect(await getFormula("00000002-0000-4000-8000-999999999999")).toBeNull();
  });
});

const linesOf = (composition: Composition, letter: PhaseLetter) => composition.phases.find((p) => p.phaseLetterCode === letter)?.lines ?? [];
const codesOf = (composition: Composition, letter: PhaseLetter) => linesOf(composition, letter).map((l) => l.rawMaterial.rawMaterialCode);
const phaseOf = (composition: Composition, letter: PhaseLetter) => composition.phases.find((p) => p.phaseLetterCode === letter)!;
const input = (phaseLetterCode: PhaseLetter, code: string, lineSharePct: string | null, qsFlag = false): FormulaLineInput => ({
  phaseLetterCode,
  rawMaterialId: rawMaterialId(code),
  lineSharePct,
  qsFlag,
});
const sameDay = (ts: string | undefined) => ts?.slice(0, 10) === new Date().toISOString().slice(0, 10);

// Creating a formula and changing a composition (FR-06–FR-09; specs/014-formula-editor data-model.md › Rules).
describe("formula creation mock", () => {
  it("creates draft v1 A by the creator with empty phases A, B and C", async () => {
    await signInAs("kamil");
    const formula = await createFormula({ formulaNum: "KR-16", formulaName: "Krem pod oczy", productTypeCode: "leave_on" });
    expect(formula.versions).toEqual([
      expect.objectContaining({ versionSeqNum: 1, variantLetterCode: "A", versionStatusCode: "draft", author: { id: PERSON_IDS.kamil, userName: "Kamil Duda" } }),
    ]);
    const composition = await getComposition(formula.versions[0]!.id);
    expect(composition.phases.map((p) => [p.phaseLetterCode, p.phaseDesc, p.lines.length])).toEqual([
      ["a", "wodna", 0],
      ["b", "olejowa", 0],
      ["c", "chłodzenia (cool-down)", 0],
    ]);
    expect((await listFormulas()).find((row) => row.formulaNum === "KR-16")?.inProgress).toMatchObject({ versionSeqNum: 1, variantLetterCode: "A", count: 1 });
  });

  it("refuses a number that exists, in any case, with the vector's code, and creation without Formula.Author", async () => {
    await signInAs("anna");
    expect(await refusal(createFormula({ formulaNum: " kn-07 ", formulaName: "X", productTypeCode: "leave_on" }))).toMatchObject({ status: 409, code: "formula-number-taken" });
    expect(await refusal(createFormula({ formulaNum: "KR-16", formulaName: " ", productTypeCode: "leave_on" }))).toMatchObject({ status: 422, fields: { "/formulaName": "formula-name-blank" } });
    await signInAs("piotr");
    expect((await refusal(createFormula({ formulaNum: "KR-16", formulaName: "X", productTypeCode: "leave_on" }))).status).toBe(403);
  });
});

describe("composition mock", () => {
  it("answers KN-07 v3 as the sheet and v2 with water q.s. and Phenoxyethanol 0.800, with their totals", async () => {
    await signInAs("ewa");
    const v3 = await getComposition(V3A);
    expect(v3.phases.map((p) => p.lines.length)).toEqual([5, 5, 4]);
    expect(v3.total).toEqual({ totalSharePct: "99.98", status: "missing", differenceSharePct: "0.02", qsSharePct: null });
    const v2 = await getComposition(versionId("KN-07", "2"));
    expect(linesOf(v2, "a")[0]).toMatchObject({ qsFlag: true, lineSharePct: "72.35" });
    expect(linesOf(v2, "c")[0]).toMatchObject({ rawMaterial: { rawMaterialCode: "S-011" }, lineSharePct: "0.8" });
    expect(v2.total.qsSharePct).toBe("72.35");
  });

  it("totals every approved and submitted sample version within the tolerance", async () => {
    await signInAs("ewa");
    for (const row of await listFormulas()) {
      const formula = await getFormula(row.id);
      for (const version of formula?.versions.filter((v) => v.versionStatusCode !== "draft") ?? []) {
        expect((await getComposition(version.id)).total.status, `${row.formulaNum} v${version.versionSeqNum}`).toBe("within");
      }
    }
  });

  it("refuses the composition to a marketing viewer", async () => {
    await signInAs("julia");
    expect((await refusal(getComposition(versionId("KN-07", "2")))).status).toBe(403);
  });

  it("lets only the author change a draft, and nobody a version that is not a draft", async () => {
    await signInAs("anna");
    expect((await refusal(addPhase(V3A))).status).toBe(403);
    await signInAs("tomasz");
    expect(await refusal(addPhase(versionId("KN-07", "2")))).toMatchObject({ status: 409, code: "version-not-draft" });
    await signInAs("kamil");
    expect(await refusal(addPhase(versionId("ŻM-04", "2A")))).toMatchObject({ status: 409, code: "version-not-draft" });
  });

  it("adds, changes, moves and removes lines, keeping the order and setting the last change", async () => {
    await signInAs("tomasz");
    let c = await addLine(V3A, input("c", "S-017", "0.5"));
    expect(codesOf(c, "c")).toEqual(["S-011", "S-012", "S-014", "S-016", "S-017"]);
    const added = linesOf(c, "c")[4]!;
    c = await moveLine(added.id, "up");
    expect(codesOf(c, "c")).toEqual(["S-011", "S-012", "S-014", "S-017", "S-016"]);
    // moving the first line up changes nothing (contract moveFormulaLine)
    expect(codesOf(await moveLine(linesOf(c, "c")[0]!.id, "up"), "c")).toEqual(codesOf(c, "c"));
    c = await changeLine(added.id, input("a", "S-017", "0.75"));
    expect(codesOf(c, "a").at(-1)).toBe("S-017");
    expect(linesOf(c, "a").at(-1)?.lineSharePct).toBe("0.75");
    c = await removeLine(added.id);
    expect(c.phases.flatMap((p) => p.lines).some((l) => l.rawMaterial.rawMaterialCode === "S-017")).toBe(false);
    expect(sameDay((await getFormula(KN07))?.versions.find((v) => v.id === V3A)?.lastChangeTs)).toBe(true);
  });

  it("refuses a raw material twice in one phase and accepts it in another (BR-24)", async () => {
    await signInAs("tomasz");
    expect(await refusal(addLine(V3A, input("a", "S-002", "1")))).toMatchObject({ status: 409, code: "raw-material-twice-in-phase" });
    const c = await addLine(V3A, input("c", "S-001", "1"));
    expect(codesOf(c, "c")).toContain("S-001");
    const moved = linesOf(c, "b")[0]!;
    expect(await refusal(changeLine(moved.id, input("c", "S-001", "1")))).toMatchObject({ code: "raw-material-twice-in-phase" });
  });

  it("allows q.s. only for one water line (BR-02), and a share only without q.s.", async () => {
    await signInAs("tomasz");
    const water = linesOf(await getComposition(V3A), "a")[0]!;
    let c = await changeLine(water.id, input("a", "S-001", null, true));
    expect(c.total).toMatchObject({ status: "within", qsSharePct: "72.25" });
    expect(await refusal(addLine(V3A, input("c", "S-001", null, true)))).toMatchObject({ status: 409, code: "qs-line-second" });
    expect(await refusal(addLine(V3A, input("c", "S-017", null, true)))).toMatchObject({ status: 409, code: "qs-line-not-water" });
    expect(await refusal(addLine(V3A, input("c", "S-017", null)))).toMatchObject({ status: 422, fields: { "/lineSharePct": "line-share-missing" } });
    c = await changeLine(water.id, input("a", "S-001", "72.25"));
    expect(c.total.status).toBe("within");
  });

  it("refuses an inactive raw material for a new line but keeps and changes its existing lines (FR-04)", async () => {
    await signInAs("anna");
    await setRawMaterialStatus(rawMaterialId("S-012"), "inactive");
    await signInAs("tomasz");
    const line = linesOf(await getComposition(V3A), "c").find((l) => l.rawMaterial.rawMaterialCode === "S-012")!;
    expect(line.rawMaterial.rawMaterialStatusCode).toBe("inactive");
    expect(await refusal(addLine(V3A, input("a", "S-012", "0.1")))).toMatchObject({ code: "raw-material-inactive" });
    const changed = await changeLine(line.id, input("c", "S-012", "0.2"));
    expect(linesOf(changed, "c").find((l) => l.id === line.id)?.lineSharePct).toBe("0.2");
  });

  it("adds the first free phase up to E and removes only an empty phase that is not the last (BR-13)", async () => {
    await signInAs("kamil");
    const tn03 = versionId("TN-03", "1A");
    let c = await getComposition(tn03);
    expect(await refusal(removePhase(phaseOf(c, "a").id))).toMatchObject({ status: 409, code: "phase-not-empty" });
    c = await removePhase(phaseOf(c, "b").id);
    expect(c.phases.map((p) => p.phaseLetterCode)).toEqual(["a", "c"]);
    c = await addPhase(tn03);
    expect(c.phases.map((p) => [p.phaseLetterCode, p.phaseDesc])).toEqual([
      ["a", "wodna"],
      ["b", ""],
      ["c", "chłodzenia (cool-down)"],
    ]);
    await describePhase(phaseOf(c, "b").id, "olejowa");
    await addPhase(tn03);
    c = await addPhase(tn03);
    expect(c.phases.map((p) => p.phaseLetterCode)).toEqual(["a", "b", "c", "d", "e"]);
    expect(await refusal(addPhase(tn03))).toMatchObject({ status: 409, code: "phase-limit-reached" });
  });

  it("moves a line down, and the last one down not at all", async () => {
    await signInAs("tomasz");
    const [first, second] = linesOf(await getComposition(V3A), "b");
    const c = await moveLine(first!.id, "down");
    expect(codesOf(c, "b").slice(0, 2)).toEqual([second!.rawMaterial.rawMaterialCode, first!.rawMaterial.rawMaterialCode]);
    expect(codesOf(await moveLine(linesOf(c, "b").at(-1)!.id, "down"), "b")).toEqual(codesOf(c, "b"));
  });

  it("refuses to remove the only phase", async () => {
    await signInAs("kamil");
    const formula = await createFormula({ formulaNum: "TS-1", formulaName: "Test", productTypeCode: "leave_on" });
    const id = formula.versions[0]!.id;
    let c = await getComposition(id);
    await removePhase(phaseOf(c, "b").id);
    c = await removePhase(phaseOf(c, "c").id);
    expect(await refusal(removePhase(phaseOf(c, "a").id))).toMatchObject({ status: 409, code: "phase-last" });
  });

  it("derives where a raw material is used from the lines", async () => {
    await signInAs("tomasz");
    const c = await getComposition(V3A);
    await removeLine(linesOf(c, "c").find((l) => l.rawMaterial.rawMaterialCode === "S-012")!.id);
    expect((await getRawMaterial(rawMaterialId("S-012")))?.usedIn.find((u) => u.formulaNum === "KN-07")?.versionNames).toEqual(["v3 B", "v2", "v1"]);
  });
});

// US-04: the product type of a version, the limits of a composition and the compliance flag
// (FR-27, FR-37; specs/017-limit-check data-model.md › Rules the mock enforces).
describe("formulas mock – limits and product type", () => {
  it("lets only the author of a draft change its product type, saved with the time of the change", async () => {
    await signInAs("anna");
    await expect(changeProductType(V3A, "rinse_off")).rejects.toMatchObject({ status: 403 });
    await signInAs("tomasz");
    expect(await refusal(changeProductType(versionId("KN-07", "2"), "rinse_off"))).toMatchObject({ status: 409, code: "version-not-draft" });
    const version = await changeProductType(V3A, "rinse_off");
    expect(version.productTypeCode).toBe("rinse_off");
    expect(sameDay(version.lastChangeTs)).toBe(true);
    expect((await getFormula(KN07))?.versions.find((v) => v.versionSeqNum === 2)?.productTypeCode).toBe("leave_on");
    expect((await listFormulas()).find((row) => row.formulaNum === "KN-07")?.productTypeCode).toBe("leave_on");
    expect((await getComposition(V3A)).checks.find((c) => c.inciName === "Phenoxyethanol")?.limit).toMatchObject({ maxSharePct: "1", limitKindCode: "legal" });
  });

  it("gives a new formula's v1 the chosen product type", async () => {
    await signInAs("kamil");
    const formula = await createFormula({ formulaNum: "KR-16", formulaName: "Krem pod oczy", productTypeCode: "rinse_off" });
    expect(formula.versions[0]?.productTypeCode).toBe("rinse_off");
  });

  it("answers a composition with its limit check and, when approved, the applied limits", async () => {
    await signInAs("ewa");
    const draft = await getComposition(V3A);
    expect(draft.appliedLimits).toBeNull();
    expect(draft.checks.find((c) => c.inciName === "Phenoxyethanol")).toMatchObject({ ingredientTotalSharePct: "0.9", exceeded: { limitKindCode: "internal", maxSharePct: "0.8" } });
    const bl05 = await getComposition(versionId("BL-05", "1"));
    expect(bl05.appliedLimits?.find((a) => a.inciName === "Xanthan Gum")?.limit).toEqual({ appliedLimitStateCode: "number", maxSharePct: "2", limitKindCode: "internal", conditions: [] });
    expect(bl05.appliedLimits?.find((a) => a.inciName === "Phenoxyethanol")?.limit).toMatchObject({ appliedLimitStateCode: "number", maxSharePct: "0.8", limitKindCode: "internal" });
  });

  it("computes the flag on every read: only BL-05 at the start, and not after the limit goes back up", async () => {
    await signInAs("ewa");
    expect((await listFormulas()).filter((row) => row.current?.notCompliantFlag).map((row) => row.formulaNum)).toEqual(["BL-05"]);
    expect((await getFormula(formulaId("BL-05")))?.versions[0]?.notCompliantFlag).toBe(true);
    await setLimit(ingredientId("Xanthan Gum"), "internal", "leave_on", { limitFormCode: "number", maxSharePct: "2", conditionDesc: null, sourceDesc: "PR-RD-04 pkt 5.1", verificationDate: "2026-12-01" });
    expect((await listFormulas()).some((row) => row.current?.notCompliantFlag)).toBe(false);
  });

  it("names the versions in force a lower limit would flag, without saving it", async () => {
    const number = (maxSharePct: string) => ({ limitFormCode: "number" as const, maxSharePct, conditionDesc: null });
    const affected = (rows: Array<{ formulaNum: string; versionSeqNum: number }>) => rows.map((r) => `${r.formulaNum} v${r.versionSeqNum}`);
    await signInAs("ewa");
    expect(affected(await limitImpact(ingredientId("Phenoxyethanol"), "internal", "leave_on", number("0.7")))).toEqual(["KN-07 v2", "KR-15 v1"]);
    expect(affected(await limitImpact(ingredientId("Xanthan Gum"), "internal", "leave_on", number("1.4")))).toEqual(["BL-05 v1"]);
    expect(affected(await limitImpact(ingredientId("Xanthan Gum"), "internal", "rinse_off", number("0.1")))).toEqual(["SZ-02 v1", "ŻM-04 v1"]);
    expect((await listFormulas()).filter((row) => row.current?.notCompliantFlag).map((row) => row.formulaNum)).toEqual(["BL-05"]);
    await signInAs("tomasz");
    await expect(limitImpact(ingredientId("Phenoxyethanol"), "internal", "leave_on", number("0.7"))).rejects.toMatchObject({ status: 403 });
  });
});

// The INCI list and the formula sheet of an approved version (US-08; FR-17, FR-31, FR-38, BR-19, BR-20).
describe("outputs mock", () => {
  const V2 = versionId("KN-07", "2");

  it("refuses the INCI list without a session", async () => {
    await expect(getInciList(V2)).rejects.toMatchObject({ status: 401 });
  });

  it("gives a marketing viewer and a technologist the names of an approved version, without shares", async () => {
    for (const person of ["julia", "tomasz"] as const) {
      await signInAs(person);
      const inci = await getInciList(V2);
      expect(inci.slice(0, 3)).toEqual(["Aqua", "Caprylic/Capric Triglyceride", "Glycerin"]);
      expect(inci).toHaveLength(14);
    }
    const answer = (await fetch(`/v1/formula-versions/${versionId("KN-07", "1")}/inci-list`).then((r) => r.json())) as object;
    expect(Object.keys(answer)).toEqual(["formulaVersionId", "inciNames"]);
  });

  it("refuses the INCI list of a version that was never approved, and of an unknown one", async () => {
    await signInAs("julia");
    await expect(getInciList(V3A)).rejects.toMatchObject({ status: 409 });
    await expect(getInciList("00000003-0000-4000-8000-999999999999")).rejects.toMatchObject({ status: 404 });
  });

  it("gives the formula sheet for a batch size in grams, refusing a size out of range with the vector's code", async () => {
    await signInAs("tomasz");
    const sheet = await getFormulaSheet(V2, "5000");
    expect(sheet).toMatchObject({ formulaNum: "KN-07", versionSeqNum: 2, batchSizeGramQty: "5000", totalSharePct: "100" });
    expect(sheet.phases[0]?.lines[0]).toMatchObject({ rawMaterialCode: "S-001", inciNames: ["Aqua"], qsFlag: true, lineSharePct: "72.35", massGramQty: "3617.5" });
    expect(await refusal(getFormulaSheet(V2, "0.5"))).toMatchObject({ status: 422, fields: { "/batchSizeGramQty": "batch-size-below-minimum" } });
    await expect(getFormulaSheet(V3A, "5000")).rejects.toMatchObject({ status: 409 });
    await signInAs("julia");
    await expect(getFormulaSheet(V2, "5000")).rejects.toMatchObject({ status: 403 });
  });
});
