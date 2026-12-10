import { describe, expect, it } from "vitest";
import {
  addLine,
  approveVersion,
  changeLine,
  createFormula,
  decideDeviation,
  getComposition,
  getFormula,
  listFormulas,
  requestDeviation,
  returnVersion,
  submitVersion,
  withdrawVersion,
} from "@/api/formulas";
import { setLimit } from "@/api/ingredients";
import { approvedWithDeviation, type Formula, type FormulaVersion } from "@/domain/formula";
import { formulaId, ingredientId, PERSON_IDS, rawMaterialId, versionId } from "@/mocks/data/ids";
import { refusal, signInAs } from "@/test/api";
import { withEditor } from "./formulas";

// The approval operations of the mock (US-05; contract submitFormulaVersion … decideDeviation,
// x-planned US-13). KN-07 v3 A totals 99,980 % and holds Phenoxyethanol 0,900 % over the internal
// 0,800 % with three warnings; ŻM-04 v2 A is submitted by Kamil Duda. Each step answers the version.

const V3A = versionId("KN-07", "3A");
const ZM04 = versionId("ŻM-04", "2A");
const PHENOXYETHANOL = ingredientId("Phenoxyethanol");
const KN07_WARNINGS = (["Ethylhexylglycerin", "Parfum", "Citric Acid"] as const).map((inci) => ingredientId(inci));

const versionIn = (formula: Formula | null, id: string) => formula?.versions.find((v) => v.id === id);
const today = () => new Date().toISOString().slice(0, 10);
const water = (share: string | null, qsFlag: boolean) => ({ phaseLetterCode: "a" as const, rawMaterialId: rawMaterialId("S-001"), lineSharePct: share, qsFlag });
const requestOf = (version: FormulaVersion | undefined) => version?.deviations.find((d) => d.ingredientId === PHENOXYETHANOL)?.id ?? "";

/** KN-07 v3 A with its water marked q.s., so its total is 100 % (as Tomasz Wróbel). */
async function kn07Within() {
  await signInAs("tomasz");
  const composition = await getComposition(V3A);
  const line = composition.phases[0]!.lines.find((l) => l.rawMaterial.rawMaterialCode === "S-001")!;
  await changeLine(line.id, water(null, true));
}

/** The S-011 line of KN-07 v3 A, and a change of its share. */
async function phenoxyethanolLine() {
  const composition = await getComposition(V3A);
  return composition.phases.flatMap((p) => p.lines.map((l) => ({ ...l, phase: p.phaseLetterCode }))).find((l) => l.rawMaterial.rawMaterialCode === "S-011")!;
}
const setShare = async (share: string) => {
  const line = await phenoxyethanolLine();
  await changeLine(line.id, { phaseLetterCode: line.phase, rawMaterialId: line.rawMaterial.id, lineSharePct: share, qsFlag: false });
};

describe("submit and withdraw (FR-12)", () => {
  it("refuses a total outside 100,00 % ±0,01 % with the vector's code and accepts it within", async () => {
    await signInAs("tomasz");
    expect(await refusal(submitVersion(V3A))).toMatchObject({ status: 409, code: "total-missing" });
    await kn07Within();
    const version = await submitVersion(V3A);
    expect(version).toMatchObject({ versionStatusCode: "submitted", history: [{ versionEventTypeCode: "submitted", performedBy: { id: PERSON_IDS.tomasz } }] });
    expect(version.history[0]?.eventTs.slice(0, 10)).toBe(today());
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-07")?.inProgress).toMatchObject({ versionSeqNum: 3, count: 2, versionStatusCode: "submitted", workStates: ["submitted"] });
  });

  it("locks the composition of a submitted version and lets only its author withdraw it", async () => {
    await kn07Within();
    await submitVersion(V3A);
    expect(await refusal(addLine(V3A, { phaseLetterCode: "a", rawMaterialId: rawMaterialId("S-002"), lineSharePct: "1", qsFlag: false }))).toMatchObject({ status: 409, code: "version-not-draft" });
    await signInAs("kamil");
    expect((await refusal(withdrawVersion(V3A))).status).toBe(403);
    await signInAs("tomasz");
    const version = await withdrawVersion(V3A);
    expect(version.versionStatusCode).toBe("draft");
    expect(version.history.map((e) => e.versionEventTypeCode)).toEqual(["submitted", "withdrawn"]);
  });

  it("refuses a step the version's current state does not allow", async () => {
    await signInAs("kamil");
    expect(await refusal(submitVersion(ZM04))).toMatchObject({ status: 409, code: "version-not-draft" });
    expect(await refusal(approveVersion(versionId("KN-07", "2"), []))).toMatchObject({ status: 403 });
  });
});

describe("approve or return (FR-13, FR-14, FR-29, FR-32)", () => {
  it("approves ŻM-04 v2 with its warnings acknowledged and supersedes v1", async () => {
    await signInAs("anna");
    const before = versionIn(await getFormula(formulaId("ŻM-04")), ZM04)!;
    expect(before.editors.map((e) => e.id)).toEqual([PERSON_IDS.kamil]);
    const acknowledged = (["Parfum", "Citric Acid"] as const).map((inci) => ingredientId(inci));
    const version = await approveVersion(ZM04, acknowledged);
    expect(version).toMatchObject({ versionStatusCode: "approved", approvedBy: { id: PERSON_IDS.anna } });
    expect(version.approvalTs?.slice(0, 10)).toBe(today());
    expect(version.history.at(-1)).toMatchObject({ versionEventTypeCode: "approved", performedBy: { id: PERSON_IDS.anna } });
    expect(versionIn(await getFormula(formulaId("ŻM-04")), versionId("ŻM-04", "1"))?.versionStatusCode).toBe("superseded");
    expect((await listFormulas()).find((r) => r.formulaNum === "ŻM-04")).toMatchObject({ current: { versionSeqNum: 2 }, inProgress: null });
  });

  it("refuses approval without Formula.Reviewer, with an unacknowledged warning and to an editor", async () => {
    await signInAs("kamil");
    expect((await refusal(approveVersion(ZM04, []))).status).toBe(403);
    await signInAs("magdalena");
    expect(await refusal(approveVersion(ZM04, []))).toMatchObject({ status: 409, code: "warning-not-acknowledged" });
    // Anna Kowal creates and submits TN-09: she may not approve it, Magdalena Sowa may (BR-09).
    await signInAs("anna");
    const tn09 = await createFormula({ formulaNum: "TN-09", formulaName: "Tonik testowy", productTypeCode: "rinse_off" });
    const v1 = tn09.versions[0]!.id;
    await addLine(v1, water(null, true));
    await submitVersion(v1);
    expect((await refusal(approveVersion(v1, []))).status).toBe(403);
    await signInAs("magdalena");
    expect(await approveVersion(v1, [])).toMatchObject({ versionSeqNum: 1, versionStatusCode: "approved", acknowledgements: [] });
  });

  it("returns a version only with a comment and shows it in the history", async () => {
    await signInAs("anna");
    expect((await refusal(returnVersion(ZM04, " "))).status).toBe(422);
    const version = await returnVersion(ZM04, "Proszę obniżyć pH.");
    expect(version.versionStatusCode).toBe("draft");
    expect(version.history.at(-1)).toMatchObject({ versionEventTypeCode: "returned", commentDesc: "Proszę obniżyć pH." });
  });

  it("keeps the reconstructed return of ML-09 v2 and the KR-15 deviation", async () => {
    await signInAs("magdalena");
    const ml09 = versionIn(await getFormula(formulaId("ML-09")), versionId("ML-09", "2A"));
    expect(ml09?.history.map((e) => [e.versionEventTypeCode, e.eventTs])).toEqual([
      ["submitted", "2026-11-25T10:00:00Z"],
      ["returned", "2026-11-26T10:00:00Z"],
    ]);
    const kr15 = versionIn(await getFormula(formulaId("KR-15")), versionId("KR-15", "1"));
    expect(kr15?.deviations).toEqual([expect.objectContaining({ inciName: "Phenoxyethanol", ingredientTotalSharePct: "0.95", deviationStatusCode: "accepted" })]);
  });
});

describe("deviations (FR-15)", () => {
  it("blocks KN-07 v3 until the head of R&D accepts a deviation, then approves it with the mark", async () => {
    await kn07Within();
    await submitVersion(V3A);
    await signInAs("anna");
    expect(await refusal(approveVersion(V3A, KN07_WARNINGS))).toMatchObject({ status: 409, code: "limit-exceeded" });
    await signInAs("tomasz");
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja przy pH 6,0.");
    expect(requested.deviations).toEqual([expect.objectContaining({ inciName: "Phenoxyethanol", ingredientTotalSharePct: "0.9", deviationStatusCode: "requested" })]);
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-07")?.deviationPending).toBe(true);
    expect(await refusal(requestDeviation(V3A, PHENOXYETHANOL, "Jeszcze raz."))).toMatchObject({ status: 409, code: "deviation-pending" });
    await signInAs("anna");
    expect((await refusal(decideDeviation(requestOf(requested), true))).status).toBe(403);
    await signInAs("piotr");
    await decideDeviation(requestOf(requested), true);
    expect((await listFormulas()).find((r) => r.formulaNum === "KN-07")?.deviationPending).toBe(false);
    await signInAs("anna");
    expect(await refusal(approveVersion(V3A, [ingredientId("Parfum")]))).toMatchObject({ code: "warning-not-acknowledged" });
    const version = await approveVersion(V3A, KN07_WARNINGS);
    expect(version.versionStatusCode).toBe("approved");
    expect(approvedWithDeviation(version)).toBe(true);
    expect(version.acknowledgements.map((a) => a.inciName).sort()).toEqual(["Citric Acid", "Ethylhexylglycerin", "Parfum"]);
    expect(versionIn(await getFormula(formulaId("KN-07")), versionId("KN-07", "2"))?.versionStatusCode).toBe("superseded");
  });

  it("needs a comment to reject and lets the author ask again", async () => {
    await signInAs("tomasz");
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja.");
    await signInAs("piotr");
    expect(await refusal(decideDeviation(requestOf(requested), false))).toMatchObject({ status: 422, fields: { "/decisionCommentDesc": "decision-comment-missing" } });
    const rejected = await decideDeviation(requestOf(requested), false, "Za wysoko.");
    expect(rejected.deviations[0]).toMatchObject({ deviationStatusCode: "rejected", decisionCommentDesc: "Za wysoko." });
    await signInAs("tomasz");
    const again = await requestDeviation(V3A, PHENOXYETHANOL, "Nowe uzasadnienie.");
    expect(again.deviations).toEqual([expect.objectContaining({ justificationDesc: "Nowe uzasadnienie.", deviationStatusCode: "requested" })]);
    expect(again.history.map((e) => e.versionEventTypeCode)).toEqual(["deviation_requested", "deviation_rejected", "deviation_requested"]);
  });

  it("lets an accepted deviation lapse when the total rises and refuses one over a legal limit", async () => {
    await kn07Within();
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja.");
    await signInAs("piotr");
    await decideDeviation(requestOf(requested), true);
    await signInAs("tomasz");
    await setShare("0.95");
    await submitVersion(V3A);
    await signInAs("anna");
    expect(await refusal(approveVersion(V3A, KN07_WARNINGS))).toMatchObject({ code: "limit-exceeded" });
    await signInAs("tomasz");
    await withdrawVersion(V3A);
    await setShare("1.2");
    expect(await refusal(requestDeviation(V3A, PHENOXYETHANOL, "Więcej."))).toMatchObject({ status: 409, code: "deviation-legal-limit" });
  });

  it("records who changed a version as its editor", async () => {
    await kn07Within();
    expect(versionIn(await getFormula(formulaId("KN-07")), V3A)?.editors.map((e) => e.id)).toEqual([PERSON_IDS.tomasz]);
  });

  it("shows a marketing viewer only the approval of an approved version", async () => {
    await signInAs("julia");
    const kr15 = versionIn(await getFormula(formulaId("KR-15")), versionId("KR-15", "1"));
    expect(kr15).toMatchObject({ deviations: [], editors: [], acknowledgements: [] });
    expect(kr15?.history.map((e) => e.versionEventTypeCode)).toEqual(["approved"]);
  });
});

describe("deviation totals, editors, applied limits and the legal refusal", () => {
  it("lets an accepted deviation cover the total at its acceptance, not at its request", async () => {
    await signInAs("tomasz");
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja.");
    await setShare("0.85");
    await signInAs("piotr");
    const accepted = await decideDeviation(requestOf(requested), true);
    expect(accepted.deviations[0]).toMatchObject({ ingredientTotalSharePct: "0.85", deviationStatusCode: "accepted" });
    expect(accepted.history.at(-1)).toMatchObject({ versionEventTypeCode: "deviation_accepted", ingredientTotalSharePct: "0.85" });
    await signInAs("tomasz");
    await setShare("0.9");
    const line = (await getComposition(V3A)).phases[0]!.lines.find((l) => l.rawMaterial.rawMaterialCode === "S-001")!;
    await changeLine(line.id, water(null, true));
    await submitVersion(V3A);
    await signInAs("anna");
    expect(await refusal(approveVersion(V3A, KN07_WARNINGS))).toMatchObject({ code: "limit-exceeded" });
  });

  it("keeps a lapsed deviation lapsed when the total falls back", async () => {
    await signInAs("tomasz");
    const requested = await requestDeviation(V3A, PHENOXYETHANOL, "Konserwacja.");
    await signInAs("piotr");
    await decideDeviation(requestOf(requested), true);
    await signInAs("tomasz");
    await setShare("0.95");
    await setShare("0.9");
    expect(versionIn(await getFormula(formulaId("KN-07")), V3A)?.deviations[0]).toMatchObject({ ingredientTotalSharePct: "0.9", deviationStatusCode: "lapsed" });
  });

  it("adds a new person to the editors once and keeps the author first", () => {
    const tomasz = { id: PERSON_IDS.tomasz, userName: "Tomasz Wróbel" };
    const anna = { id: PERSON_IDS.anna, userName: "Anna Kowal" };
    const version = { editors: [tomasz] } as unknown as Parameters<typeof withEditor>[0];
    const edited = withEditor(version, anna);
    expect(edited.editors).toEqual([tomasz, anna]);
    expect(withEditor(edited, anna)).toBe(edited);
    expect(withEditor(version, tomasz)).toBe(version);
  });

  it("records the limits in force at the moment of approval", async () => {
    await kn07Within();
    await submitVersion(V3A);
    await signInAs("ewa");
    await setLimit(PHENOXYETHANOL, "internal", "leave_on", { limitFormCode: "number", maxSharePct: "1", conditionDesc: null, sourceDesc: "PR-RD-04 pkt 5.1", verificationDate: "2026-12-01" });
    await signInAs("anna");
    await approveVersion(V3A, KN07_WARNINGS);
    const applied = (await getComposition(V3A)).appliedLimits ?? [];
    expect(applied.find((a) => a.inciName === "Phenoxyethanol")?.limit).toMatchObject({ appliedLimitStateCode: "number", maxSharePct: "1" });
    expect(applied.map((a) => a.inciName)).toEqual(expect.arrayContaining(["Aqua", "Glycerin", "Ethylhexylglycerin", "Parfum", "Citric Acid"]));
  });

  it("refuses approval over a legal limit", async () => {
    await kn07Within();
    await setShare("1.2");
    await submitVersion(V3A);
    await signInAs("anna");
    expect(await refusal(approveVersion(V3A, KN07_WARNINGS))).toMatchObject({ status: 409, code: "limit-exceeded" });
  });
});
