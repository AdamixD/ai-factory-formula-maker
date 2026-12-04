import { describe, expect, it } from "vitest";
import { ApiError, refusalOf } from "@/api/client";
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
import { signIn } from "@/api/session";
import { today } from "@/domain/change";
import { findVersion, versionKey } from "@/domain/formula";

// Parallel variants in the mock (US-06; FR-32; BR-10, BR-25; specs/029-parallel-variants research
// R4, R5). KN-07 has v2 in force, v3 A (draft, Tomasz Wróbel) and v3 B (submitted, Kamil Duda);
// TN-03 has only the draft v1 A by Kamil Duda.

async function refusal(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return { status: (error as ApiError).status, ...refusalOf(error) };
}

const codes = async (number: string, key: string) =>
  (await getComposition(number, key)).phases.map((p) => [p.letter, p.lines.map((l) => [l.rawMaterial.code, l.share, l.qs])]);

describe("starting a variant (FR-32)", () => {
  it("copies the version in force into the next letter, without deviations, with its start in the history", async () => {
    await signIn("u-tomasz-wrobel");
    const formula = await startVariant("KN-07", "2");
    const created = findVersion(formula, "3C");
    expect(created).toMatchObject({
      state: "draft",
      author: { id: "u-tomasz-wrobel" },
      editors: [{ id: "u-tomasz-wrobel", name: "Tomasz Wróbel" }],
      createdAt: today(),
      deviations: [],
      history: [{ type: "created", by: { id: "u-tomasz-wrobel" }, at: today(), from: "2" }],
    });
    expect(formula.versions.map(versionKey)).toEqual(["3C", "3B", "3A", "2", "1"]);
    expect(await codes("KN-07", "3C")).toEqual(await codes("KN-07", "2"));
    const lineIds = async (key: string) => (await getComposition("KN-07", key)).phases.flatMap((p) => p.lines.map((l) => l.id));
    expect(new Set([...(await lineIds("3C")), ...(await lineIds("2"))]).size).toBe((await lineIds("2")).length * 2);
    expect((await listFormulas()).find((r) => r.number === "KN-07")?.inProgress).toMatchObject({ count: 3 });
  });

  it("copies a chosen open variant when the formula has no version in force", async () => {
    await signIn("u-kamil-duda");
    const formula = await startVariant("TN-03", "1A");
    expect(findVersion(formula, "1B")?.history).toEqual([expect.objectContaining({ type: "created", from: "1A" })]);
  });

  it("starts the version after the one in force when nothing is open", async () => {
    await signIn("u-anna-kowal");
    const formula = await startVariant("SR-11", "1");
    expect(findVersion(formula, "2A")).toMatchObject({ state: "draft", author: { id: "u-anna-kowal" } });
  });

  it("refuses another source, and refuses the head of R&D, regulatory and marketing", async () => {
    await signIn("u-tomasz-wrobel");
    expect(await refusal(startVariant("KN-07", "3A"))).toMatchObject({ status: 409, field: "from" });
    expect((await refusal(startVariant("KN-07", "1"))).status).toBe(409);
    for (const person of ["u-piotr-nowicki", "u-ewa-lis", "u-julia-bak"]) {
      await signIn(person);
      expect((await refusal(startVariant("KN-07", "2"))).status).toBe(403);
    }
  });
});

describe("approving one variant (BR-25)", () => {
  it("closes the other variants as not selected and lapses their pending deviation requests", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja wymaga 0,9 %.");
    expect((await listFormulas()).find((r) => r.number === "KN-07")?.deviationPending).toBe(true);
    await signIn("u-anna-kowal");
    const formula = await approveVersion("KN-07", "3B", "submitted", ["Ethylhexylglycerin", "Parfum", "Citric Acid"]);
    expect(findVersion(formula, "3B")).toMatchObject({ state: "approved", approver: { id: "u-anna-kowal" } });
    expect(findVersion(formula, "2")?.state).toBe("superseded");
    const closed = findVersion(formula, "3A");
    expect(closed?.state).toBe("not_selected");
    expect(closed?.history.slice(-2)).toEqual([
      { type: "deviation-expired", by: { id: "u-anna-kowal", name: "Anna Kowal" }, at: today(), inci: "Phenoxyethanol" },
      { type: "not-selected", by: { id: "u-anna-kowal", name: "Anna Kowal" }, at: today(), selected: "3B" },
    ]);
    const row = (await listFormulas()).find((r) => r.number === "KN-07");
    expect(row).toMatchObject({ current: { version: 3 }, inProgress: null, deviationPending: false });
  });

  it("allows nothing more on a variant not selected", async () => {
    await signIn("u-anna-kowal");
    await approveVersion("KN-07", "3B", "submitted", ["Ethylhexylglycerin", "Parfum", "Citric Acid"]);
    await signIn("u-tomasz-wrobel");
    expect((await refusal(requestDeviation("KN-07", "3A", "not_selected", "Phenoxyethanol", "Jeszcze raz."))).status).toBe(409);
    const next = await startVariant("KN-07", "3B");
    expect(findVersion(next, "4A")?.history[0]).toMatchObject({ type: "created", from: "3B" });
    expect((await getFormula("KN-07"))?.versions.filter((v) => v.state === "approved").map(versionKey)).toEqual(["3B"]);
  });
});

/** Marks the water of a KN-07 variant q.s., so its total is 100 % (as its author, signed in). */
async function waterQs(key: string) {
  const water = (await getComposition("KN-07", key)).phases[0]!.lines.find((l) => l.rawMaterial.code === "S-001")!;
  await changeLine("KN-07", key, water.id, { phase: "A", rawMaterialCode: "S-001", share: null, qs: true });
}

const KN07_WARNINGS = ["Ethylhexylglycerin", "Parfum", "Citric Acid"];

describe("each variant on its own (FR-004, AC US1/7)", () => {
  it("keeps a change, a submission and a withdrawal of one variant out of the other", async () => {
    await signIn("u-tomasz-wrobel");
    const before = await codes("KN-07", "3B");
    await waterQs("3A");
    await submitVersion("KN-07", "3A", "draft");
    expect(await codes("KN-07", "3B")).toEqual(before);
    await signIn("u-kamil-duda");
    const formula = await withdrawVersion("KN-07", "3B", "submitted");
    expect(findVersion(formula, "3B")?.state).toBe("draft");
    expect(findVersion(formula, "3A")).toMatchObject({ state: "submitted", editors: [{ id: "u-tomasz-wrobel", name: "Tomasz Wróbel" }] });
  });

  it("does not count a deviation accepted for one variant for another", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja wymaga 0,9 %.");
    await signIn("u-piotr-nowicki");
    await decideDeviation("KN-07", "3A", "draft", "Phenoxyethanol", true);
    await signIn("u-tomasz-wrobel");
    await startVariant("KN-07", "2");
    const phenoxyethanol = (await getComposition("KN-07", "3C")).phases[2]!.lines.find((l) => l.rawMaterial.code === "S-011")!;
    await changeLine("KN-07", "3C", phenoxyethanol.id, { phase: "C", rawMaterialCode: "S-011", share: 0.9, qs: false });
    const formula = await submitVersion("KN-07", "3C", "draft");
    expect(findVersion(formula, "3C")?.deviations).toEqual([]);
    await signIn("u-anna-kowal");
    expect(await refusal(approveVersion("KN-07", "3C", "submitted", KN07_WARNINGS))).toMatchObject({ status: 409, message: expect.stringContaining("wymaga przyjętego odstępstwa") });
  });
});

describe("several submitted variants (AC US2/5, SC-001)", () => {
  it("decides each on its own until one is approved, then none of the others", async () => {
    await signIn("u-tomasz-wrobel");
    await waterQs("3A");
    await submitVersion("KN-07", "3A", "draft");
    await signIn("u-anna-kowal");
    const returned = await returnVersion("KN-07", "3B", "submitted", "Proszę sprawdzić pH.");
    expect(findVersion(returned, "3B")?.state).toBe("draft");
    expect(findVersion(returned, "3A")?.state).toBe("submitted");
    // v3 A still exceeds the internal limit of Phenoxyethanol, so it needs a deviation first.
    expect((await refusal(approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS))).status).toBe(409);
    await signIn("u-kamil-duda");
    await submitVersion("KN-07", "3B", "draft");
    await signIn("u-anna-kowal");
    const formula = await approveVersion("KN-07", "3B", "submitted", KN07_WARNINGS);
    expect(findVersion(formula, "3A")?.state).toBe("not_selected");
    expect((await refusal(approveVersion("KN-07", "3A", "submitted", KN07_WARNINGS))).status).toBe(409);
    expect((await refusal(approveVersion("KN-07", "3A", "not_selected", KN07_WARNINGS))).status).toBe(403);
    expect((await refusal(returnVersion("KN-07", "3A", "not_selected", "Jeszcze raz."))).status).toBe(403);
  });

  it("marks the expired request so it is no longer pending", async () => {
    await signIn("u-tomasz-wrobel");
    await requestDeviation("KN-07", "3A", "draft", "Phenoxyethanol", "Konserwacja wymaga 0,9 %.");
    await signIn("u-anna-kowal");
    const formula = await approveVersion("KN-07", "3B", "submitted", KN07_WARNINGS);
    expect(findVersion(formula, "3A")?.deviations).toEqual([expect.objectContaining({ inci: "Phenoxyethanol", decision: null, expired: true })]);
    await signIn("u-piotr-nowicki");
    expect((await refusal(decideDeviation("KN-07", "3A", "not_selected", "Phenoxyethanol", true))).status).toBe(403);
  });
});

describe("the letters A–Z (AC US1/5)", () => {
  it("refuses a variant after Z", async () => {
    await signIn("u-kamil-duda");
    for (let i = 0; i < 25; i += 1) await startVariant("TN-03", "1A");
    expect(findVersion((await getFormula("TN-03"))!, "1Z")).toBeDefined();
    expect(await refusal(startVariant("TN-03", "1A"))).toMatchObject({ status: 409, message: "Wersja ma już warianty A–Z." });
  });
});
