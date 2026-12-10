import { describe, expect, it } from "vitest";
import { copyVersion, createFormula, discardVersion, getComposition, getFormula, listFormulas, startVariant, takeOverVersion } from "@/api/formulas";
import { setRawMaterialStatus } from "@/api/raw-materials";
import type { Formula, FormulaInput } from "@/domain/formula";
import { formulaId, PERSON_IDS, rawMaterialId, versionId } from "@/mocks/data/ids";
import { refusal, signInAs } from "@/test/api";
import { store } from "../store";

// Taking over, discarding and copying a draft in the mock (US-09; FR-22, FR-23, FR-35; BR-12,
// BR-26; contract takeOverFormulaVersion, discardFormulaVersion, copyFormulaVersion). KN-07 has v2
// in force, v3 A (draft, Tomasz Wróbel) and v3 B (submitted, Kamil Duda); TN-03 has only the draft
// v1 A by Kamil Duda.

const KN07 = formulaId("KN-07");
const V2 = versionId("KN-07", "2");
const V3A = versionId("KN-07", "3A");
const V3B = versionId("KN-07", "3B");
const TN03 = versionId("TN-03", "1A");
const tomasz = { id: PERSON_IDS.tomasz, userName: "Tomasz Wróbel" };
const kamil = { id: PERSON_IDS.kamil, userName: "Kamil Duda" };
const today = () => new Date().toISOString().slice(0, 10);
const copyInput = (formulaNum: string, formulaName = "Kopia"): FormulaInput => ({ formulaNum, formulaName, productTypeCode: "leave_on" });

const lines = async (id: string) => (await getComposition(id)).phases.map((p) => [p.phaseLetterCode, p.phaseDesc, p.lines.map((l) => [l.rawMaterial.rawMaterialCode, l.lineSharePct, l.qsFlag])]);
const versionNamed = (formula: Formula | null, key: string) => formula?.versions.find((v) => `${v.versionSeqNum}${v.variantLetterCode ?? ""}` === key);

describe("taking over a draft variant (FR-23)", () => {
  it("makes the taker the author, keeps the previous author among the editors and records it", async () => {
    await signInAs("kamil");
    const taken = await takeOverVersion(V3A);
    expect(taken).toMatchObject({ versionStatusCode: "draft", author: kamil });
    expect(taken.lastChangeTs.slice(0, 10)).toBe(today());
    expect(taken.editors.map((e) => e.id)).toEqual([PERSON_IDS.tomasz, PERSON_IDS.kamil]);
    expect(taken.history.at(-1)).toMatchObject({ versionEventTypeCode: "taken_over", performedBy: kamil, previousAuthor: tomasz });
  });

  it("refuses a submitted variant, one's own, and users without Formula.Author", async () => {
    await signInAs("tomasz");
    expect(await refusal(takeOverVersion(V3B))).toMatchObject({ status: 409, code: "version-not-draft" });
    expect(await refusal(takeOverVersion(V3A))).toMatchObject({ status: 409, code: "version-own" });
    await signInAs("ewa");
    expect((await refusal(takeOverVersion(V3A))).status).toBe(403);
  });
});

describe("discarding a draft variant (FR-35)", () => {
  it("keeps the variant on record without composition or deviations, and never gives its letter again", async () => {
    await signInAs("tomasz");
    const v3c = await startVariant(KN07, V2);
    const formula = await discardVersion(v3c.id);
    const discarded = versionNamed(formula, "3C");
    expect(discarded).toMatchObject({ versionStatusCode: "discarded", deviations: [], acknowledgements: [], discardedBy: tomasz });
    expect(discarded?.history.at(-1)).toMatchObject({ versionEventTypeCode: "discarded", performedBy: tomasz });
    expect((await refusal(getComposition(v3c.id))).status).toBe(404);
    expect((await startVariant(KN07, V2)).variantLetterCode).toBe("D");
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-07")?.inProgress).toMatchObject({ count: 3 });
  });

  it("refuses someone else's draft and a submitted variant", async () => {
    await signInAs("kamil");
    expect((await refusal(discardVersion(V3A))).status).toBe(403);
    expect(await refusal(discardVersion(V3B))).toMatchObject({ status: 409, code: "version-not-draft" });
  });

  it("discards a formula with its only version and keeps its number taken for ever (BR-12)", async () => {
    await signInAs("kamil");
    expect((await discardVersion(TN03)).formulaStatusCode).toBe("discarded");
    expect(await getFormula(formulaId("TN-03"))).toBeNull();
    expect((await listFormulas()).map((r) => r.formulaNum)).not.toContain("TN-03");
    expect(await refusal(createFormula({ formulaNum: "TN-03", formulaName: "Tonik", productTypeCode: "rinse_off" }))).toMatchObject({ status: 409, code: "formula-number-taken" });
    expect(await refusal(copyVersion(V2, copyInput("TN-03")))).toMatchObject({ status: 409, code: "formula-number-taken" });
  });
});

describe("copying a version into a new formula (FR-22)", () => {
  it("creates a draft v1 A of the copier with the source's composition and its record", async () => {
    await signInAs("tomasz");
    const copy = await copyVersion(V3B, copyInput("KN-20", "Krem nawilżający – próba"));
    expect(copy).toMatchObject({ formulaNum: "KN-20", formulaName: "Krem nawilżający – próba", copiedFrom: { formulaNum: "KN-07", versionName: "v3 B" } });
    expect(copy.versions).toHaveLength(1);
    expect(copy.versions[0]).toMatchObject({
      versionSeqNum: 1,
      variantLetterCode: "A",
      versionStatusCode: "draft",
      productTypeCode: "leave_on",
      author: tomasz,
      editors: [tomasz],
      deviations: [],
      acknowledgements: [],
      history: [{ versionEventTypeCode: "copied", performedBy: tomasz, relatedFormulaVersion: { id: V3B, formulaNum: "KN-07", versionName: "v3 B" } }],
    });
    expect(await lines(copy.versions[0]!.id)).toEqual(await lines(V3B));
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-20")?.inProgress).toMatchObject({ versionSeqNum: 1, variantLetterCode: "A", versionStatusCode: "draft" });
  });

  it("names an approved source by its number alone", async () => {
    await signInAs("anna");
    const copy = await copyVersion(V2, copyInput("KN-21"));
    expect(copy.versions[0]?.history[0]).toMatchObject({ versionEventTypeCode: "copied", relatedFormulaVersion: { formulaNum: "KN-07", versionName: "v2" } });
  });

  it("refuses a number in use, an invalid number and users without Formula.Author", async () => {
    await signInAs("tomasz");
    expect(await refusal(copyVersion(V2, copyInput("SR-11")))).toMatchObject({ status: 409, code: "formula-number-taken" });
    expect(await refusal(copyVersion(V2, copyInput("kn 20")))).toMatchObject({ status: 422, fields: { "/formulaNum": "invalid_format" } });
    await signInAs("julia");
    expect((await refusal(copyVersion(V2, copyInput("KN-22")))).status).toBe(403);
  });
});

describe("a stale page (spec Edge Cases)", () => {
  it("refuses a discard after someone else took the variant over, and a take-over of a variant no longer a draft", async () => {
    await signInAs("kamil");
    await takeOverVersion(V3A);
    await signInAs("tomasz");
    expect((await refusal(discardVersion(V3A))).status).toBe(403);
    await signInAs("anna");
    expect(await refusal(takeOverVersion(V3B))).toMatchObject({ status: 409, code: "version-not-draft" });
  });

  it("does not find a variant whose formula was discarded meanwhile with it", async () => {
    await signInAs("kamil");
    await discardVersion(TN03);
    await signInAs("tomasz");
    expect((await refusal(takeOverVersion(TN03))).status).toBe(404);
  });
});

describe("the record of a discard (BR-26, NFR-02)", () => {
  it("keeps a discarded formula's versions and their history with its number", async () => {
    await signInAs("kamil");
    const b = await startVariant(formulaId("TN-03"), TN03);
    await discardVersion(b.id);
    await discardVersion(TN03);
    const record = store.formulas.find((f) => f.formulaNum === "TN-03");
    expect(record?.formulaStatusCode).toBe("discarded");
    expect(record?.versions.map((v) => [`${v.versionSeqNum}${v.variantLetterCode}`, v.versionStatusCode, v.history.at(-1)?.versionEventTypeCode])).toEqual([
      ["1B", "discarded", "discarded"],
      ["1A", "discarded", "discarded"],
    ]);
  });

  it("refuses to copy a discarded variant", async () => {
    await signInAs("tomasz");
    const v3c = await startVariant(KN07, V2);
    await discardVersion(v3c.id);
    expect(await refusal(copyVersion(v3c.id, copyInput("KN-23")))).toMatchObject({ status: 409, code: "version-discarded" });
  });
});

describe("a copy with an inactive raw material (AC US3/5)", () => {
  it("keeps the line of the inactive raw material", async () => {
    await signInAs("anna");
    await setRawMaterialStatus(rawMaterialId("S-012"), "inactive");
    await signInAs("tomasz");
    const copy = await copyVersion(V3B, copyInput("KN-24"));
    const line = (await getComposition(copy.versions[0]!.id)).phases.flatMap((p) => p.lines).find((l) => l.rawMaterial.rawMaterialCode === "S-012");
    expect(line?.rawMaterial.rawMaterialStatusCode).toBe("inactive");
  });
});
