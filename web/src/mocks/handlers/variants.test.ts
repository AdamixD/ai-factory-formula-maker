import { describe, expect, it } from "vitest";
import { ApiError, refusalOf } from "@/api/client";
import { approveVersion, getComposition, getFormula, listFormulas, requestDeviation, startVariant } from "@/api/formulas";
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
      history: [{ type: "created", by: { id: "u-tomasz-wrobel" }, at: today(), from: "v2" }],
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
    expect(findVersion(formula, "1B")?.history).toEqual([expect.objectContaining({ type: "created", from: "v1 A" })]);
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
    expect(findVersion(next, "4A")?.history[0]).toMatchObject({ type: "created", from: "v3" });
    expect((await getFormula("KN-07"))?.versions.filter((v) => v.state === "approved").map(versionKey)).toEqual(["3B"]);
  });
});
