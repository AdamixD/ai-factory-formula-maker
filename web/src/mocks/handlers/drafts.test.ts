import { describe, expect, it } from "vitest";
import { ApiError, refusalOf } from "@/api/client";
import { copyVersion, createFormula, discardVersion, getComposition, getFormula, listFormulas, startVariant, takeOverVersion } from "@/api/formulas";
import { signIn } from "@/api/session";
import { today } from "@/domain/change";
import { findVersion, versionKey } from "@/domain/formula";

// Taking over, discarding and copying a draft in the mock (US-09; FR-22, FR-23, FR-24; BR-12,
// BR-26; specs/034-copy-take-over-discard research R1, R2, R5). KN-07 has v2 in force, v3 A
// (draft, Tomasz Wróbel) and v3 B (submitted, Kamil Duda); TN-03 has only the draft v1 A by Kamil Duda.

async function refusal(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return { status: (error as ApiError).status, ...refusalOf(error) };
}

const lines = async (number: string, key: string) => (await getComposition(number, key)).phases.map((p) => [p.letter, p.description, p.lines.map((l) => [l.rawMaterial.code, l.share, l.qs])]);

describe("taking over a draft variant (FR-23)", () => {
  it("makes the taker the author, keeps the previous author among the editors and records it", async () => {
    await signIn("u-kamil-duda");
    const formula = await takeOverVersion("KN-07", "3A", "draft", "u-tomasz-wrobel");
    const taken = findVersion(formula, "3A");
    expect(taken).toMatchObject({ state: "draft", author: { id: "u-kamil-duda" }, changedAt: today() });
    expect(taken?.editors.map((e) => e.id)).toEqual(["u-tomasz-wrobel", "u-kamil-duda"]);
    expect(taken?.history.at(-1)).toEqual({ type: "taken-over", by: { id: "u-kamil-duda", name: "Kamil Duda" }, at: today(), from: { id: "u-tomasz-wrobel", name: "Tomasz Wróbel" } });
  });

  it("refuses a submitted variant, one's own, a stale author and roles that do not edit formulas", async () => {
    await signIn("u-tomasz-wrobel");
    expect(await refusal(takeOverVersion("KN-07", "3B", "submitted", "u-kamil-duda"))).toMatchObject({ status: 409, message: "Przejąć można tylko wariant w stanie Szkic." });
    expect(await refusal(takeOverVersion("KN-07", "3A", "draft", "u-tomasz-wrobel"))).toMatchObject({ status: 409, message: "To już Twój wariant." });
    await signIn("u-anna-kowal");
    expect(await refusal(takeOverVersion("KN-07", "3A", "draft", "u-kamil-duda"))).toMatchObject({ status: 409, message: "Wariant ma już innego autora – odśwież stronę." });
    await signIn("u-ewa-lis");
    expect((await refusal(takeOverVersion("KN-07", "3A", "draft", "u-tomasz-wrobel"))).status).toBe(403);
  });
});

describe("discarding a draft variant (FR-24)", () => {
  it("keeps the variant on record without composition or deviations, and never gives its letter again", async () => {
    await signIn("u-tomasz-wrobel");
    await startVariant("KN-07", "2");
    const formula = await discardVersion("KN-07", "3C", "draft");
    expect(findVersion(formula!, "3C")).toMatchObject({ state: "discarded", deviations: [], acknowledgements: [] });
    expect(findVersion(formula!, "3C")?.history.at(-1)).toEqual({ type: "discarded", by: { id: "u-tomasz-wrobel", name: "Tomasz Wróbel" }, at: today() });
    expect((await refusal(getComposition("KN-07", "3C"))).status).toBe(404);
    const next = await startVariant("KN-07", "2");
    expect(next.versions.map(versionKey)).toContain("3D");
    expect((await listFormulas()).find((r) => r.number === "KN-07")?.inProgress).toMatchObject({ count: 3 });
  });

  it("refuses someone else's draft and a submitted variant", async () => {
    await signIn("u-kamil-duda");
    expect((await refusal(discardVersion("KN-07", "3A", "draft"))).status).toBe(403);
    expect(await refusal(discardVersion("KN-07", "3B", "submitted"))).toMatchObject({ status: 409, message: "Odrzucić można tylko wariant w stanie Szkic." });
  });

  it("discards a formula with its only version and reserves its number for ever (BR-12)", async () => {
    await signIn("u-kamil-duda");
    expect(await discardVersion("TN-03", "1A", "draft")).toBeNull();
    expect(await getFormula("TN-03")).toBeNull();
    expect((await listFormulas()).map((r) => r.number)).not.toContain("TN-03");
    const reserved = `Numer TN-03 należał do receptury odrzuconej ${new Intl.DateTimeFormat("pl", { dateStyle: "medium" }).format(new Date(`${today()}T00:00:00`))} (odrzucenie: Kamil Duda). Podaj inny numer.`;
    expect(await refusal(createFormula({ number: "TN-03", name: "Tonik", productType: "rinse-off" }))).toMatchObject({ status: 409, field: "number", message: reserved });
    expect(await refusal(copyVersion("KN-07", "2", { number: "TN-03", name: "Tonik" }))).toMatchObject({ status: 409, field: "number", message: reserved });
  });
});

describe("copying a version into a new formula (FR-22)", () => {
  it("creates a draft v1 A of the copier with the source's composition and its record", async () => {
    await signIn("u-tomasz-wrobel");
    const copy = await copyVersion("KN-07", "3B", { number: "KN-20", name: "Krem nawilżający – próba" });
    expect(copy).toMatchObject({ number: "KN-20", name: "Krem nawilżający – próba" });
    expect(copy.versions).toHaveLength(1);
    expect(copy.versions[0]).toMatchObject({
      version: 1,
      letter: "A",
      state: "draft",
      author: { id: "u-tomasz-wrobel" },
      editors: [{ id: "u-tomasz-wrobel", name: "Tomasz Wróbel" }],
      deviations: [],
      acknowledgements: [],
      history: [{ type: "copied", by: { id: "u-tomasz-wrobel", name: "Tomasz Wróbel" }, at: today(), formula: "KN-07", version: "v3 B" }],
    });
    expect(copy.versions[0]?.productType).toBe(findVersion((await getFormula("KN-07"))!, "3B")?.productType);
    expect(await lines("KN-20", "1A")).toEqual(await lines("KN-07", "3B"));
    expect((await listFormulas()).find((r) => r.number === "KN-20")?.inProgress).toMatchObject({ version: 1, letter: "A", state: "draft" });
  });

  it("names an approved source by its number alone", async () => {
    await signIn("u-anna-kowal");
    const copy = await copyVersion("KN-07", "2", { number: "KN-21", name: "Kopia" });
    expect(copy.versions[0]?.history[0]).toMatchObject({ type: "copied", formula: "KN-07", version: "v2" });
  });

  it("refuses a number in use, an invalid number and roles that do not edit formulas", async () => {
    await signIn("u-tomasz-wrobel");
    expect(await refusal(copyVersion("KN-07", "2", { number: "SR-11", name: "Kopia" }))).toMatchObject({ status: 409, field: "number", message: "Receptura SR-11 już istnieje. Podaj inny numer." });
    expect(await refusal(copyVersion("KN-07", "2", { number: "kn 20", name: "Kopia" }))).toMatchObject({ status: 400, field: "number" });
    await signIn("u-julia-bak");
    expect((await refusal(copyVersion("KN-07", "2", { number: "KN-22", name: "Kopia" }))).status).toBe(403);
  });
});
