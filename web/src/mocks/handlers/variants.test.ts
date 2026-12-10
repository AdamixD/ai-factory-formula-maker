import { describe, expect, it } from "vitest";
import {
  approveVersion,
  changeLine,
  decideDeviation,
  getComposition,
  getFormula,
  listFormulas,
  requestDeviation,
  returnVersion,
  startVariant,
  submitVersion,
  withdrawVersion,
} from "@/api/formulas";
import type { Formula, FormulaVersion } from "@/domain/formula";
import { formulaId, ingredientId, PERSON_IDS, rawMaterialId, versionId } from "@/mocks/data/ids";
import { refusal, signInAs } from "@/test/api";

// Parallel variants in the mock (US-06; FR-32; BR-10, BR-25; contract startVariant and the
// approval operations). KN-07 has v2 in force, v3 A (draft, Tomasz Wróbel) and v3 B (submitted,
// Kamil Duda); TN-03 has only the draft v1 A by Kamil Duda.

const KN07 = formulaId("KN-07");
const V2 = versionId("KN-07", "2");
const V3A = versionId("KN-07", "3A");
const V3B = versionId("KN-07", "3B");
const PHENOXYETHANOL = ingredientId("Phenoxyethanol");
const KN07_WARNINGS = (["Ethylhexylglycerin", "Parfum", "Citric Acid"] as const).map((inci) => ingredientId(inci));
const tomasz = { id: PERSON_IDS.tomasz, userName: "Tomasz Wróbel" };
const anna = { id: PERSON_IDS.anna, userName: "Anna Kowal" };

const keyOf = (v: Pick<FormulaVersion, "versionSeqNum" | "variantLetterCode">) => `${v.versionSeqNum}${v.variantLetterCode ?? ""}`;
const named = (formula: Formula | null, key: string) => formula?.versions.find((v) => keyOf(v) === key);
const kn07 = async () => getFormula(KN07);
const codes = async (id: string) => (await getComposition(id)).phases.map((p) => [p.phaseLetterCode, p.lines.map((l) => [l.rawMaterial.rawMaterialCode, l.lineSharePct, l.qsFlag])]);
const requestOf = (version: FormulaVersion | undefined) => version?.deviations.find((d) => d.ingredientId === PHENOXYETHANOL)?.id ?? "";

describe("starting a variant (FR-32)", () => {
  it("copies the version in force into the next letter, without deviations, with its start in the history", async () => {
    await signInAs("tomasz");
    const created = await startVariant(KN07, V2);
    expect(created).toMatchObject({
      versionSeqNum: 3,
      variantLetterCode: "C",
      versionStatusCode: "draft",
      author: tomasz,
      editors: [tomasz],
      sourceFormulaVersionId: V2,
      deviations: [],
      history: [{ versionEventTypeCode: "created", performedBy: tomasz, relatedFormulaVersion: { id: V2, formulaNum: "KN-07", versionName: "v2" } }],
    });
    expect((await kn07())?.versions.map(keyOf)).toEqual(["3C", "3B", "3A", "2", "1"]);
    expect(await codes(created.id)).toEqual(await codes(V2));
    const lineIds = async (id: string) => (await getComposition(id)).phases.flatMap((p) => p.lines.map((l) => l.id));
    expect(new Set([...(await lineIds(created.id)), ...(await lineIds(V2))]).size).toBe((await lineIds(V2)).length * 2);
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-07")?.inProgress).toMatchObject({ count: 3 });
  });

  it("copies a chosen open variant when the formula has no version in force", async () => {
    await signInAs("kamil");
    const created = await startVariant(formulaId("TN-03"), versionId("TN-03", "1A"));
    expect(created.variantLetterCode).toBe("B");
    expect(created.history).toEqual([expect.objectContaining({ versionEventTypeCode: "created", relatedFormulaVersion: expect.objectContaining({ versionName: "v1 A" }) })]);
  });

  it("starts the version after the one in force when nothing is open", async () => {
    await signInAs("anna");
    expect(await startVariant(formulaId("SR-11"), versionId("SR-11", "1"))).toMatchObject({ versionSeqNum: 2, variantLetterCode: "A", versionStatusCode: "draft", author: anna });
  });

  it("refuses another source, and users without Formula.Author", async () => {
    await signInAs("tomasz");
    expect(await refusal(startVariant(KN07, V3A))).toMatchObject({ status: 409, code: "variant-source-invalid" });
    expect(await refusal(startVariant(KN07, versionId("KN-07", "1")))).toMatchObject({ status: 409, code: "variant-source-invalid" });
    for (const person of ["piotr", "ewa", "julia"] as const) {
      await signInAs(person);
      expect((await refusal(startVariant(KN07, V2))).status).toBe(403);
    }
  });
});

describe("approving one variant (BR-25)", () => {
  it("closes the other variants as not selected and expires their pending deviation requests", async () => {
    await signInAs("tomasz");
    await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja wymaga 0,9 %.");
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-07")?.deviationPending).toBe(true);
    await signInAs("anna");
    expect(await approveVersion(V3B, KN07_WARNINGS)).toMatchObject({ versionStatusCode: "approved", approvedBy: anna });
    const formula = await kn07();
    expect(named(formula, "2")?.versionStatusCode).toBe("superseded");
    const closed = formula?.versions.find((v) => v.id === V3A);
    expect(closed?.versionStatusCode).toBe("not_selected");
    expect(closed?.history.slice(-2)).toEqual([
      expect.objectContaining({ versionEventTypeCode: "deviation_expired", performedBy: anna, inciName: "Phenoxyethanol" }),
      expect.objectContaining({ versionEventTypeCode: "not_selected", performedBy: anna, relatedFormulaVersion: { id: V3B, formulaNum: "KN-07", versionName: "v3" } }),
    ]);
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-07")).toMatchObject({ current: { versionSeqNum: 3 }, inProgress: null, deviationPending: false });
  });

  it("allows nothing more on a variant not selected", async () => {
    await signInAs("anna");
    await approveVersion(V3B, KN07_WARNINGS);
    await signInAs("tomasz");
    expect(await refusal(requestDeviation(V3A, PHENOXYETHANOL, "Jeszcze raz."))).toMatchObject({ status: 409, code: "version-not-open" });
    const next = await startVariant(KN07, V3B);
    expect(next).toMatchObject({ versionSeqNum: 4, variantLetterCode: "A" });
    expect(next.history[0]).toMatchObject({ versionEventTypeCode: "created", relatedFormulaVersion: { id: V3B } });
    expect((await kn07())?.versions.filter((v) => v.versionStatusCode === "approved").map((v) => v.id)).toEqual([V3B]);
  });
});

/** Marks the water of a KN-07 variant q.s., so its total is 100 % (as its author, signed in). */
async function waterQs(id: string) {
  const water = (await getComposition(id)).phases[0]!.lines.find((l) => l.rawMaterial.rawMaterialCode === "S-001")!;
  await changeLine(water.id, { phaseLetterCode: "a", rawMaterialId: rawMaterialId("S-001"), lineSharePct: null, qsFlag: true });
}

describe("each variant on its own (FR-004, AC US1/7)", () => {
  it("keeps a change, a submission and a withdrawal of one variant out of the other", async () => {
    await signInAs("tomasz");
    const before = await codes(V3B);
    await waterQs(V3A);
    await submitVersion(V3A);
    expect(await codes(V3B)).toEqual(before);
    await signInAs("kamil");
    expect((await withdrawVersion(V3B)).versionStatusCode).toBe("draft");
    expect((await kn07())?.versions.find((v) => v.id === V3A)).toMatchObject({ versionStatusCode: "submitted", editors: [tomasz] });
  });

  it("does not count a deviation accepted for one variant for another", async () => {
    await signInAs("tomasz");
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja wymaga 0,9 %.");
    await signInAs("piotr");
    await decideDeviation(requestOf(requested), true);
    await signInAs("tomasz");
    const v3c = await startVariant(KN07, V2);
    const phenoxyethanol = (await getComposition(v3c.id)).phases[2]!.lines.find((l) => l.rawMaterial.rawMaterialCode === "S-011")!;
    await changeLine(phenoxyethanol.id, { phaseLetterCode: "c", rawMaterialId: rawMaterialId("S-011"), lineSharePct: "0.9", qsFlag: false });
    expect((await submitVersion(v3c.id)).deviations).toEqual([]);
    await signInAs("anna");
    expect(await refusal(approveVersion(v3c.id, KN07_WARNINGS))).toMatchObject({ status: 409, code: "limit-exceeded" });
  });
});

describe("several submitted variants (AC US2/5, SC-001)", () => {
  it("decides each on its own until one is approved, then none of the others", async () => {
    await signInAs("tomasz");
    await waterQs(V3A);
    await submitVersion(V3A);
    await signInAs("anna");
    expect((await returnVersion(V3B, "Proszę sprawdzić pH.")).versionStatusCode).toBe("draft");
    expect((await kn07())?.versions.find((v) => v.id === V3A)?.versionStatusCode).toBe("submitted");
    // v3 A still exceeds the internal limit of Phenoxyethanol, so it needs a deviation first.
    expect((await refusal(approveVersion(V3A, KN07_WARNINGS))).status).toBe(409);
    await signInAs("kamil");
    await submitVersion(V3B);
    await signInAs("anna");
    await approveVersion(V3B, KN07_WARNINGS);
    expect((await kn07())?.versions.find((v) => v.id === V3A)?.versionStatusCode).toBe("not_selected");
    expect(await refusal(approveVersion(V3A, KN07_WARNINGS))).toMatchObject({ status: 409, code: "version-not-submitted" });
    expect(await refusal(returnVersion(V3A, "Jeszcze raz."))).toMatchObject({ status: 409, code: "version-not-submitted" });
  });

  it("marks the expired request so it is no longer pending", async () => {
    await signInAs("tomasz");
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja wymaga 0,9 %.");
    await signInAs("anna");
    await approveVersion(V3B, KN07_WARNINGS);
    expect((await kn07())?.versions.find((v) => v.id === V3A)?.deviations).toEqual([expect.objectContaining({ inciName: "Phenoxyethanol", deviationStatusCode: "expired" })]);
    await signInAs("piotr");
    expect(await refusal(decideDeviation(requestOf(requested), true))).toMatchObject({ status: 409, code: "version-not-open" });
  });
});

describe("the letters A–Z (AC US1/5)", () => {
  it("refuses a variant after Z", async () => {
    await signInAs("kamil");
    const tn03 = formulaId("TN-03");
    for (let i = 0; i < 25; i += 1) await startVariant(tn03, versionId("TN-03", "1A"));
    expect(named(await getFormula(tn03), "1Z")).toBeDefined();
    expect(await refusal(startVariant(tn03, versionId("TN-03", "1A")))).toMatchObject({ status: 409, code: "variant-letters-used" });
  });
});
