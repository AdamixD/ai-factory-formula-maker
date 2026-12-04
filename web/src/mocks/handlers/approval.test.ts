import { describe, expect, it } from "vitest";
import { ApiError, refusalOf } from "@/api/client";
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
import { signIn } from "@/api/session";
import { today } from "@/domain/change";
import { findVersion, type Formula } from "@/domain/formula";
import { withEditor } from "./formulas";

// The approval endpoints of the mock (US-05; specs/020-version-approval data-model.md › Rules the
// mock enforces). KN-07 v3 totals 99,980 % and holds Phenoxyethanol 0,900 % over the internal
// 0,800 % with three warnings; ŻM-04 v2 is submitted by Kamil Duda.

async function refusal(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return { status: (error as ApiError).status, ...refusalOf(error) };
}

const versionOf = (formula: Formula | null, key: string) => (formula ? findVersion(formula, key) : undefined);

/** KN-07 v3 with its water marked q.s., so its total is 100 % (as Tomasz Wróbel). */
async function kn07Within() {
  await signIn("u-tomasz-wrobel");
  const composition = await getComposition("KN-07", "3A");
  const water = composition.phases[0]!.lines.find((l) => l.rawMaterial.code === "S-001")!;
  await changeLine("KN-07", "3A", water.id, { phase: "A", rawMaterialCode: "S-001", share: null, qs: true });
}

const KN07_WARNINGS = ["Ethylhexylglycerin", "Parfum", "Citric Acid"];

describe("submit and withdraw (FR-12)", () => {
  it("refuses a total outside 100,00 % ±0,01 % and accepts it within", async () => {
    await signIn("u-tomasz-wrobel");
    expect(await refusal(submitVersion("KN-07", "3A", "draft"))).toMatchObject({ status: 409, message: "Suma składu to 99,980 %; przesłać można tylko 100,00 % ±0,01 %." });
    await kn07Within();
    const formula = await submitVersion("KN-07", "3A", "draft");
    expect(versionOf(formula, "3A")).toMatchObject({ state: "submitted", history: [{ type: "submitted", by: { id: "u-tomasz-wrobel" }, at: today() }] });
    expect((await listFormulas()).find((r) => r.number === "KN-07")?.inProgress).toMatchObject({ version: 3, count: 2, state: "submitted", states: ["submitted"] });
  });

  it("locks the composition of a submitted version and lets only its author withdraw it", async () => {
    await kn07Within();
    await submitVersion("KN-07", "3A", "draft");
    expect((await refusal(addLine("KN-07", "3A", { phase: "A", rawMaterialCode: "S-002", share: 1, qs: false }))).status).toBe(409);
    await signIn("u-kamil-duda");
    expect((await refusal(withdrawVersion("KN-07", "3A", "submitted"))).status).toBe(403);
    await signIn("u-tomasz-wrobel");
    const formula = await withdrawVersion("KN-07", "3A", "submitted");
    expect(versionOf(formula, "3A")?.state).toBe("draft");
    expect(versionOf(formula, "3A")?.history.map((e) => e.type)).toEqual(["submitted", "withdrawn"]);
  });

  it("refuses an action on a version whose state changed since it was shown", async () => {
    await signIn("u-kamil-duda");
    expect(await refusal(submitVersion("ŻM-04", "2A", "draft"))).toMatchObject({ status: 409, message: "Wersja zmieniła się – odśwież stronę." });
  });
});

describe("approve or return (FR-13, FR-14, FR-29, FR-32)", () => {
  it("approves ŻM-04 v2 with its warnings acknowledged and supersedes v1", async () => {
    await signIn("u-anna-kowal");
    const before = versionOf(await getFormula("ŻM-04"), "2A")!;
    expect(before.editors.map((e) => e.id)).toEqual(["u-kamil-duda"]);
    const formula = await approveVersion("ŻM-04", "2A", "submitted", ["Parfum", "Citric Acid", "Cocamidopropyl Betaine", "Sodium Laureth Sulfate"]);
    expect(versionOf(formula, "2A")).toMatchObject({ state: "approved", approver: { id: "u-anna-kowal" }, approvedAt: today() });
    expect(versionOf(formula, "1")?.state).toBe("superseded");
    expect(versionOf(formula, "2A")?.history.at(-1)).toMatchObject({ type: "approved", by: { id: "u-anna-kowal" } });
    expect((await listFormulas()).find((r) => r.number === "ŻM-04")).toMatchObject({ current: { version: 2 }, inProgress: null });
  });

  it("refuses approval to the author's role, to an unacknowledged warning and to an editor", async () => {
    await signIn("u-kamil-duda");
    expect((await refusal(approveVersion("ŻM-04", "2A", "submitted", []))).status).toBe(403);
    await signIn("u-magdalena-sowa");
    const warnings = await refusal(approveVersion("ŻM-04", "2A", "submitted", []));
    expect(warnings.status).toBe(409);
    expect(warnings.message).toMatch(/^Potwierdź ostrzeżenie składnika /);
    // Anna Kowal creates and submits TN-09: she may not approve it, Magdalena Sowa may (BR-09).
    await signIn("u-anna-kowal");
    await createFormula({ number: "TN-09", name: "Tonik testowy", productType: "rinse-off" });
    await addLine("TN-09", "1A", { phase: "A", rawMaterialCode: "S-001", share: null, qs: true });
    await submitVersion("TN-09", "1A", "draft");
    expect((await refusal(approveVersion("TN-09", "1A", "submitted", []))).status).toBe(403);
    await signIn("u-magdalena-sowa");
    const formula = await approveVersion("TN-09", "1A", "submitted", []);
    expect(formula.versions).toEqual([expect.objectContaining({ version: 1, state: "approved", acknowledgements: [] })]);
  });

  it("returns a version only with a comment and shows it in the history", async () => {
    await signIn("u-anna-kowal");
    expect((await refusal(returnVersion("ŻM-04", "2A", "submitted", " "))).status).toBe(400);
    const formula = await returnVersion("ŻM-04", "2A", "submitted", "Proszę obniżyć pH.");
    expect(versionOf(formula, "2A")?.state).toBe("draft");
    expect(versionOf(formula, "2A")?.history.at(-1)).toMatchObject({ type: "returned", comment: "Proszę obniżyć pH." });
  });

  it("keeps the reconstructed return of ML-09 v2 and the KR-15 deviation", async () => {
    await signIn("u-magdalena-sowa");
    const ml09 = versionOf(await getFormula("ML-09"), "2A");
    expect(ml09?.history.map((e) => [e.type, e.at])).toEqual([
      ["submitted", "2026-11-25"],
      ["returned", "2026-11-26"],
    ]);
    const kr15 = versionOf(await getFormula("KR-15"), "1");
    expect(kr15?.deviations).toEqual([expect.objectContaining({ inci: "Phenoxyethanol", total: 950, decision: expect.objectContaining({ accepted: true }) })]);
  });
});

describe("deviations (FR-15)", () => {
  it("blocks KN-07 v3 until the head of R&D accepts a deviation, then approves it with the mark", async () => {
    await kn07Within();
    await submitVersion("KN-07", "3A", "draft");
    await signIn("u-anna-kowal");
    expect(await refusal(approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS))).toMatchObject({
      status: 409,
      message: "Phenoxyethanol przekracza limit wewnętrzny 0,800 % – wymaga przyjętego odstępstwa.",
    });
    await signIn("u-tomasz-wrobel");
    const requested = await requestDeviation("KN-07", "3A", "submitted", "Phenoxyethanol", "Konserwacja przy pH 6,0.");
    expect(versionOf(requested, "3A")?.deviations).toEqual([expect.objectContaining({ inci: "Phenoxyethanol", total: 900, decision: null })]);
    expect((await listFormulas()).find((r) => r.number === "KN-07")?.deviationPending).toBe(true);
    expect((await refusal(requestDeviation("KN-07", "3A", "submitted", "Phenoxyethanol", "Jeszcze raz."))).status).toBe(409);
    await signIn("u-anna-kowal");
    expect((await refusal(decideDeviation("KN-07", "3A", "submitted", "Phenoxyethanol", true))).status).toBe(403);
    await signIn("u-piotr-nowicki");
    await decideDeviation("KN-07", "3A", "submitted", "Phenoxyethanol", true);
    expect((await listFormulas()).find((r) => r.number === "KN-07")?.deviationPending).toBe(false);
    await signIn("u-anna-kowal");
    expect((await refusal(approveVersion("KN-07", "3A", "submitted", ["Parfum"]))).message).toBe("Potwierdź ostrzeżenie składnika Ethylhexylglycerin.");
    const formula = await approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS);
    expect(versionOf(formula, "3A")).toMatchObject({ state: "approved", deviationAccepted: true });
    expect(versionOf(formula, "3A")?.acknowledgements.map((a) => a.inci).sort()).toEqual([...KN07_WARNINGS].sort());
    expect(versionOf(formula, "2")?.state).toBe("superseded");
  });

  it("needs a comment to reject and lets the author ask again", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja.");
    await signIn("u-piotr-nowicki");
    expect(await refusal(decideDeviation("KN-07", "3A", "draft", "Phenoxyethanol", false))).toMatchObject({ status: 400, field: "comment" });
    const rejected = await decideDeviation("KN-07", "3A", "draft", "Phenoxyethanol", false, "Za wysoko.");
    expect(versionOf(rejected, "3A")?.deviations[0]?.decision).toMatchObject({ accepted: false, comment: "Za wysoko." });
    await signIn("u-tomasz-wrobel");
    const again = await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Nowe uzasadnienie.");
    expect(versionOf(again, "3A")?.deviations).toEqual([expect.objectContaining({ justification: "Nowe uzasadnienie.", decision: null })]);
    expect(versionOf(again, "3A")?.history.map((e) => e.type)).toEqual(["deviation-requested", "deviation-rejected", "deviation-requested"]);
  });

  it("lets an accepted deviation lapse when the total rises and refuses one over a legal limit", async () => {
    await kn07Within();
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja.");
    await signIn("u-piotr-nowicki");
    await decideDeviation("KN-07", "3A", "draft", "Phenoxyethanol", true);
    await signIn("u-tomasz-wrobel");
    const composition = await getComposition("KN-07", "3A");
    const phenoxyethanol = composition.phases.flatMap((p) => p.lines.map((l) => ({ ...l, phase: p.letter }))).find((l) => l.rawMaterial.code === "S-011")!;
    await changeLine("KN-07", "3A", phenoxyethanol.id, { phase: phenoxyethanol.phase, rawMaterialCode: "S-011", share: 0.95, qs: false });
    await submitVersion("KN-07", "3A", "draft");
    await signIn("u-anna-kowal");
    expect((await refusal(approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS))).message).toMatch(/wymaga przyjętego odstępstwa/);
    await signIn("u-tomasz-wrobel");
    await withdrawVersion("KN-07", "3A", "submitted");
    await changeLine("KN-07", "3A", phenoxyethanol.id, { phase: phenoxyethanol.phase, rawMaterialCode: "S-011", share: 1.2, qs: false });
    expect(await refusal(requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Więcej."))).toMatchObject({
      status: 409,
      message: "Od limitu prawnego nie ma odstępstwa (Phenoxyethanol).",
    });
  });

  it("records who changed a version as its editor", async () => {
    await kn07Within();
    expect(versionOf(await getFormula("KN-07"), "3A")?.editors.map((e) => e.id)).toEqual(["u-tomasz-wrobel"]);
  });

  it("shows marketing only the approval of an approved version", async () => {
    await signIn("u-julia-bak");
    const kr15 = versionOf(await getFormula("KR-15"), "1");
    expect(kr15).toMatchObject({ deviations: [], editors: [], acknowledgements: [] });
    expect(kr15?.history.map((e) => e.type)).toEqual(["approved"]);
  });
});

describe("deviation totals, editors, applied limits and the legal refusal", () => {
  /** The S-011 line of KN-07 v3 with its phase. */
  async function phenoxyethanolLine() {
    const composition = await getComposition("KN-07", "3A");
    return composition.phases.flatMap((p) => p.lines.map((l) => ({ ...l, phase: p.letter }))).find((l) => l.rawMaterial.code === "S-011")!;
  }
  const setShare = async (share: number) => {
    const line = await phenoxyethanolLine();
    await changeLine("KN-07", "3A", line.id, { phase: line.phase, rawMaterialCode: "S-011", share, qs: false });
  };

  it("lets an accepted deviation cover the total at its acceptance, not at its request", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja.");
    await setShare(0.85);
    await signIn("u-piotr-nowicki");
    const accepted = await decideDeviation("KN-07", "3A", "draft", "Phenoxyethanol", true);
    expect(versionOf(accepted, "3A")?.deviations[0]).toMatchObject({ total: 850, decision: { accepted: true } });
    expect(versionOf(accepted, "3A")?.history.at(-1)).toMatchObject({ type: "deviation-accepted", total: 850 });
    await signIn("u-tomasz-wrobel");
    await setShare(0.9);
    const composition = await getComposition("KN-07", "3A");
    const water = composition.phases[0]!.lines.find((l) => l.rawMaterial.code === "S-001")!;
    await changeLine("KN-07", "3A", water.id, { phase: "A", rawMaterialCode: "S-001", share: null, qs: true });
    await submitVersion("KN-07", "3A", "draft");
    await signIn("u-anna-kowal");
    expect((await refusal(approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS))).message).toBe(
      "Phenoxyethanol przekracza limit wewnętrzny 0,800 % – wymaga przyjętego odstępstwa.",
    );
  });

  it("keeps a lapsed deviation lapsed when the total falls back", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja.");
    await signIn("u-piotr-nowicki");
    await decideDeviation("KN-07", "3A", "draft", "Phenoxyethanol", true);
    await signIn("u-tomasz-wrobel");
    await setShare(0.95);
    await setShare(0.9);
    const formula = await getFormula("KN-07");
    expect(versionOf(formula, "3A")?.deviations[0]).toMatchObject({ total: 900, lapsed: true });
  });

  it("adds a new person to the editors once and keeps the author first", () => {
    const tomasz = { id: "u-tomasz-wrobel", name: "Tomasz Wróbel" };
    const anna = { id: "u-anna-kowal", name: "Anna Kowal" };
    const version = { editors: [tomasz] } as unknown as Parameters<typeof withEditor>[0];
    const edited = withEditor(version, anna);
    expect(edited.editors).toEqual([tomasz, anna]);
    expect(withEditor(edited, anna)).toBe(edited);
    expect(withEditor(version, tomasz)).toBe(version);
  });

  it("records the limits in force at the moment of approval", async () => {
    await kn07Within();
    await submitVersion("KN-07", "3A", "draft");
    await signIn("u-ewa-lis");
    await setLimit("phenoxyethanol", "internal", "leave-on", { form: { type: "number", value: 1 }, source: "PR-RD-04 pkt 5.1", verifiedAt: "2026-12-01" });
    await signIn("u-anna-kowal");
    await approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS);
    const applied = (await getComposition("KN-07", "3A")).appliedLimits ?? [];
    expect(applied.find((a) => a.inci === "Phenoxyethanol")?.limit).toMatchObject({ state: "number", value: 1 });
    expect(applied.map((a) => a.inci)).toEqual(expect.arrayContaining(["Aqua", "Glycerin", ...KN07_WARNINGS]));
  });

  it("refuses approval over a legal limit with the ingredient and the limit", async () => {
    await kn07Within();
    await setShare(1.2);
    await submitVersion("KN-07", "3A", "draft");
    await signIn("u-anna-kowal");
    expect(await refusal(approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS))).toMatchObject({
      status: 409,
      message: "Phenoxyethanol przekracza limit prawny 1,000 %; tej wersji nie można zatwierdzić.",
    });
  });
});
