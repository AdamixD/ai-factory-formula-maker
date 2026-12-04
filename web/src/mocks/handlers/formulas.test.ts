import { describe, expect, it } from "vitest";
import { ApiError, refusalOf } from "@/api/client";
import {
  addLine,
  addPhase,
  changeLine,
  changeProductType,
  createFormula,
  describePhase,
  getComposition,
  getFormula,
  getInciList,
  listFormulas,
  moveLine,
  removeLine,
  removePhase,
} from "@/api/formulas";
import { limitImpact, setLimit } from "@/api/ingredients";
import { getRawMaterial, setRawMaterialActive } from "@/api/raw-materials";
import { signIn } from "@/api/session";
import { today } from "@/domain/change";
import { type Composition, totalOf } from "@/domain/composition";
import { versionKey } from "@/domain/formula";

// The mock filters by the signed-in role as the real API will (FR-05, FR-21).
describe("formulas mock", () => {
  it("refuses the list without a session", async () => {
    await expect(listFormulas()).rejects.toBeInstanceOf(ApiError);
  });

  it("lists all eight formulas with the work in progress for a technologist", async () => {
    await signIn("u-tomasz-wrobel");
    const rows = await listFormulas();
    expect(rows.map((row) => row.number).sort()).toEqual(["BL-05", "KN-07", "KR-15", "ML-09", "SR-11", "SZ-02", "TN-03", "ŻM-04"]);
    expect(rows.find((row) => row.number === "ŻM-04")?.inProgress).toEqual({ version: 2, letter: "A", count: 1, state: "submitted", states: ["submitted"] });
  });

  it("lists only formulas with an approved version, without work or authors, for marketing", async () => {
    await signIn("u-julia-bak");
    const rows = await listFormulas();
    expect(rows).toHaveLength(7);
    expect(rows.some((row) => row.number === "TN-03")).toBe(false);
    expect(rows.every((row) => row.inProgress === null && row.author === null)).toBe(true);
  });

  it("gives marketing only the approved versions of a formula and hides a draft-only formula", async () => {
    await signIn("u-julia-bak");
    expect((await getFormula("KN-07"))?.versions.map((v) => v.state)).toEqual(["approved", "superseded"]);
    expect(await getFormula("TN-03")).toBeNull();
  });

  it("finds a formula whose number has a Polish letter, and none for an unknown number", async () => {
    await signIn("u-ewa-lis");
    expect((await getFormula("ŻM-04"))?.name).toBe("Żel myjący do twarzy");
    expect(await getFormula("XX-99")).toBeNull();
  });
});

async function refusal(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return { status: (error as ApiError).status, ...refusalOf(error) };
}

const linesOf = (composition: Composition, letter: string) => composition.phases.find((p) => p.letter === letter)?.lines ?? [];
const codesOf = (composition: Composition, letter: string) => linesOf(composition, letter).map((l) => l.rawMaterial.code);

// Creating a formula and changing a composition (FR-06–FR-09; specs/014-formula-editor data-model.md › Rules).
describe("formula creation mock", () => {
  it("creates draft v1 by the creator with empty phases A, B and C", async () => {
    await signIn("u-kamil-duda");
    const formula = await createFormula({ number: "KR-16", name: "Krem pod oczy", productType: "leave-on" });
    expect(formula.versions).toEqual([expect.objectContaining({ version: 1, state: "draft", author: { id: "u-kamil-duda", name: "Kamil Duda" }, createdAt: today() })]);
    const composition = await getComposition("KR-16", "1A");
    expect(composition.phases.map((p) => [p.letter, p.description, p.lines.length])).toEqual([
      ["A", "wodna", 0],
      ["B", "olejowa", 0],
      ["C", "chłodzenia (cool-down)", 0],
    ]);
    expect((await listFormulas()).find((row) => row.number === "KR-16")?.inProgress).toEqual({ version: 1, letter: "A", count: 1, state: "draft", states: ["draft"] });
  });

  it("refuses a number that exists, in any case, and creation to roles without formulas.edit", async () => {
    await signIn("u-anna-kowal");
    expect(await refusal(createFormula({ number: " kn-07 ", name: "X", productType: "leave-on" }))).toMatchObject({ status: 409, field: "number" });
    await signIn("u-piotr-nowicki");
    expect((await refusal(createFormula({ number: "KR-16", name: "X", productType: "leave-on" }))).status).toBe(403);
  });
});

describe("composition mock", () => {
  it("answers KN-07 v3 as the sheet and v2 with water q.s. and Phenoxyethanol 0.800", async () => {
    await signIn("u-ewa-lis");
    const v3 = await getComposition("KN-07", "3A");
    expect(v3.phases.map((p) => p.lines.length)).toEqual([5, 5, 4]);
    expect(totalOf(v3).total).toBe(99_980);
    const v2 = await getComposition("KN-07", "2");
    expect(linesOf(v2, "A")[0]).toMatchObject({ qs: true, share: null });
    expect(linesOf(v2, "C")[0]).toMatchObject({ rawMaterial: { code: "S-011" }, share: 0.8 });
    expect(totalOf(v2).qs?.share).toBe(72_350);
  });

  it("totals every approved and submitted sample version within the tolerance", async () => {
    await signIn("u-ewa-lis");
    for (const row of await listFormulas()) {
      const formula = await getFormula(row.number);
      for (const version of formula?.versions.filter((v) => v.state !== "draft") ?? []) {
        expect(totalOf(await getComposition(row.number, versionKey(version))).status, `${row.number} ${versionKey(version)}`).toBe("within");
      }
    }
  });

  it("refuses the composition to marketing", async () => {
    await signIn("u-julia-bak");
    expect((await refusal(getComposition("KN-07", "2"))).status).toBe(403);
  });

  it("lets only the author change a draft, and nobody a version that is not a draft", async () => {
    await signIn("u-anna-kowal");
    expect((await refusal(addPhase("KN-07", "3A"))).status).toBe(403);
    await signIn("u-tomasz-wrobel");
    expect((await refusal(addPhase("KN-07", "2"))).status).toBe(409);
    await signIn("u-kamil-duda");
    expect((await refusal(addPhase("ŻM-04", "2A"))).status).toBe(409);
  });

  it("adds, changes, moves and removes lines, keeping the order and setting the last change", async () => {
    await signIn("u-tomasz-wrobel");
    let c = await addLine("KN-07", "3A", { phase: "C", rawMaterialCode: "S-017", share: 0.5, qs: false });
    expect(codesOf(c, "C")).toEqual(["S-011", "S-012", "S-014", "S-016", "S-017"]);
    const added = linesOf(c, "C")[4]!;
    c = await moveLine("KN-07", "3A", added.id, "up");
    expect(codesOf(c, "C")).toEqual(["S-011", "S-012", "S-014", "S-017", "S-016"]);
    expect((await refusal(moveLine("KN-07", "3A", linesOf(c, "C")[0]!.id, "up"))).status).toBe(409);
    c = await changeLine("KN-07", "3A", added.id, { phase: "A", rawMaterialCode: "S-017", share: 0.75, qs: false });
    expect(codesOf(c, "A").at(-1)).toBe("S-017");
    expect(linesOf(c, "A").at(-1)?.share).toBe(0.75);
    c = await removeLine("KN-07", "3A", added.id);
    expect(c.phases.flatMap((p) => p.lines).some((l) => l.rawMaterial.code === "S-017")).toBe(false);
    expect((await getFormula("KN-07"))?.versions.find((v) => v.letter === "A")?.changedAt).toBe(today());
  });

  it("refuses a raw material twice in one phase and accepts it in another (BR-24)", async () => {
    await signIn("u-tomasz-wrobel");
    expect(await refusal(addLine("KN-07", "3A", { phase: "A", rawMaterialCode: "S-002", share: 1, qs: false }))).toMatchObject({ status: 409, field: "rawMaterialCode" });
    const c = await addLine("KN-07", "3A", { phase: "C", rawMaterialCode: "S-001", share: 1, qs: false });
    expect(codesOf(c, "C")).toContain("S-001");
    const moved = linesOf(c, "B")[0]!;
    expect(await refusal(changeLine("KN-07", "3A", moved.id, { phase: "C", rawMaterialCode: "S-001", share: 1, qs: false }))).toMatchObject({ field: "rawMaterialCode" });
  });

  it("allows q.s. only for one water line (BR-02)", async () => {
    await signIn("u-tomasz-wrobel");
    const water = linesOf(await getComposition("KN-07", "3A"), "A")[0]!;
    let c = await changeLine("KN-07", "3A", water.id, { phase: "A", rawMaterialCode: "S-001", share: null, qs: true });
    expect(totalOf(c)).toMatchObject({ status: "within", qs: { lineId: water.id, share: 72_250 } });
    expect(await refusal(addLine("KN-07", "3A", { phase: "C", rawMaterialCode: "S-001", share: null, qs: true }))).toMatchObject({ status: 409, field: "qs" });
    expect(await refusal(addLine("KN-07", "3A", { phase: "C", rawMaterialCode: "S-017", share: null, qs: true }))).toMatchObject({ status: 400, field: "qs" });
    c = await changeLine("KN-07", "3A", water.id, { phase: "A", rawMaterialCode: "S-001", share: 72.25, qs: false });
    expect(totalOf(c).status).toBe("within");
  });

  it("refuses an inactive raw material for a new line but keeps and changes its existing lines (FR-04)", async () => {
    await signIn("u-anna-kowal");
    await setRawMaterialActive("S-012", false);
    await signIn("u-tomasz-wrobel");
    const c = await getComposition("KN-07", "3A");
    const line = linesOf(c, "C").find((l) => l.rawMaterial.code === "S-012")!;
    expect(line.rawMaterial.active).toBe(false);
    expect(await refusal(addLine("KN-07", "3A", { phase: "A", rawMaterialCode: "S-012", share: 0.1, qs: false }))).toMatchObject({ field: "rawMaterialCode" });
    const changed = await changeLine("KN-07", "3A", line.id, { phase: "C", rawMaterialCode: "S-012", share: 0.2, qs: false });
    expect(linesOf(changed, "C").find((l) => l.id === line.id)?.share).toBe(0.2);
  });

  it("adds the first free phase up to E and removes only an empty phase that is not the last (BR-13)", async () => {
    await signIn("u-kamil-duda");
    expect((await refusal(removePhase("TN-03", "1A", "A"))).status).toBe(409);
    let c = await removePhase("TN-03", "1A", "B");
    expect(c.phases.map((p) => p.letter)).toEqual(["A", "C"]);
    c = await addPhase("TN-03", "1A");
    expect(c.phases.map((p) => [p.letter, p.description])).toEqual([
      ["A", "wodna"],
      ["B", ""],
      ["C", "chłodzenia (cool-down)"],
    ]);
    await describePhase("TN-03", "1A", "B", "olejowa");
    await addPhase("TN-03", "1A");
    c = await addPhase("TN-03", "1A");
    expect(c.phases.map((p) => p.letter)).toEqual(["A", "B", "C", "D", "E"]);
    expect((await refusal(addPhase("TN-03", "1A"))).status).toBe(409);
  });

  it("moves a line down and refuses to move the last one down", async () => {
    await signIn("u-tomasz-wrobel");
    const [first, second] = linesOf(await getComposition("KN-07", "3A"), "B");
    const c = await moveLine("KN-07", "3A", first!.id, "down");
    expect(codesOf(c, "B").slice(0, 2)).toEqual([second!.rawMaterial.code, first!.rawMaterial.code]);
    expect((await refusal(moveLine("KN-07", "3A", linesOf(c, "B").at(-1)!.id, "down"))).status).toBe(409);
  });

  it("refuses to remove the only phase", async () => {
    await signIn("u-kamil-duda");
    await createFormula({ number: "TS-1", name: "Test", productType: "leave-on" });
    await removePhase("TS-1", "1A", "B");
    await removePhase("TS-1", "1A", "C");
    expect(await refusal(removePhase("TS-1", "1A", "A"))).toMatchObject({ status: 409, message: "Receptura musi mieć co najmniej jedną fazę." });
  });

  it("derives where a raw material is used from the lines", async () => {
    await signIn("u-tomasz-wrobel");
    const c = await getComposition("KN-07", "3A");
    await removeLine("KN-07", "3A", linesOf(c, "C").find((l) => l.rawMaterial.code === "S-012")!.id);
    expect((await getRawMaterial("S-012"))?.usedIn.find((u) => u.number === "KN-07")?.versions).toEqual(["v3 B", "v2", "v1"]);
  });
});

// US-04: the product type of a version, the limits of a composition and the compliance flag
// (FR-25, FR-27; specs/017-limit-check data-model.md › Rules the mock enforces).
describe("formulas mock – limits and product type", () => {
  it("lets only the author of a draft change its product type, saved with today's change date", async () => {
    await signIn("u-anna-kowal");
    await expect(changeProductType("KN-07", "3A", "rinse-off")).rejects.toMatchObject({ status: 403 });
    await signIn("u-tomasz-wrobel");
    await expect(changeProductType("KN-07", "2", "rinse-off")).rejects.toMatchObject({ status: 409 });
    const formula = await changeProductType("KN-07", "3A", "rinse-off");
    expect(formula.versions.find((v) => v.letter === "A")).toMatchObject({ productType: "rinse-off", changedAt: today() });
    expect(formula.versions.find((v) => v.version === 2)?.productType).toBe("leave-on");
    expect((await listFormulas()).find((row) => row.number === "KN-07")?.productType).toBe("leave-on");
  });

  it("gives a new formula's v1 the chosen product type", async () => {
    await signIn("u-kamil-duda");
    const formula = await createFormula({ number: "KR-16", name: "Krem pod oczy", productType: "rinse-off" });
    expect(formula.versions[0]?.productType).toBe("rinse-off");
  });

  it("answers a composition with its ingredients' limits and, when approved, the applied limits", async () => {
    await signIn("u-ewa-lis");
    const draft = await getComposition("KN-07", "3A");
    expect(draft.appliedLimits).toBeNull();
    expect(draft.ingredients.find((i) => i.inci === "Phenoxyethanol")?.limits).toHaveLength(4);
    const bl05 = await getComposition("BL-05", "1");
    expect(bl05.appliedLimits?.find((a) => a.inci === "Xanthan Gum")?.limit).toEqual({ state: "number", value: 2, kind: "internal", withCondition: false });
    expect(bl05.appliedLimits?.find((a) => a.inci === "Phenoxyethanol")?.limit).toMatchObject({ state: "number", value: 0.8, kind: "internal" });
  });

  it("computes the flag on every read: only BL-05 at the start, and not after the limit goes back up", async () => {
    await signIn("u-ewa-lis");
    expect((await listFormulas()).filter((row) => row.current?.notCompliant).map((row) => row.number)).toEqual(["BL-05"]);
    expect((await getFormula("BL-05"))?.versions[0]?.notCompliant).toBe(true);
    await setLimit("xanthan-gum", "internal", "leave-on", { form: { type: "number", value: 2 }, source: "PR-RD-04 pkt 5.1", verifiedAt: "2026-12-01" });
    expect((await listFormulas()).some((row) => row.current?.notCompliant)).toBe(false);
  });

  it("names the approved formulas a lower limit would flag, without saving it", async () => {
    await signIn("u-ewa-lis");
    expect(await limitImpact("phenoxyethanol", "internal", "leave-on", { type: "number", value: 0.7 })).toEqual([
      { number: "KN-07", version: 2 },
      { number: "KR-15", version: 1 },
    ]);
    expect(await limitImpact("xanthan-gum", "internal", "leave-on", { type: "number", value: 1.4 })).toEqual([{ number: "BL-05", version: 1 }]);
    expect(await limitImpact("xanthan-gum", "internal", "rinse-off", { type: "number", value: 0.1 })).toEqual([{ number: "SZ-02", version: 1 }, { number: "ŻM-04", version: 1 }]);
    expect((await listFormulas()).filter((row) => row.current?.notCompliant).map((row) => row.number)).toEqual(["BL-05"]);
    await signIn("u-tomasz-wrobel");
    await expect(limitImpact("phenoxyethanol", "internal", "leave-on", { type: "number", value: 0.7 })).rejects.toMatchObject({ status: 403 });
  });
});

// The INCI list of an approved version (US-08; FR-31, BR-19; specs/037-formula-sheet-marketing-view research R4).
describe("INCI list mock", () => {
  it("refuses the list without a session", async () => {
    await expect(getInciList("KN-07", "2")).rejects.toMatchObject({ status: 401 });
  });

  it("gives marketing and a technologist the names of an approved version, without shares", async () => {
    for (const person of ["u-julia-bak", "u-tomasz-wrobel"]) {
      await signIn(person);
      const inci = await getInciList("KN-07", "2");
      expect(inci.slice(0, 3)).toEqual(["Aqua", "Caprylic/Capric Triglyceride", "Glycerin"]);
      expect(inci).toHaveLength(14);
    }
    const answer = await fetch("/api/formulas/KN-07/versions/1/inci").then((r) => r.json());
    expect(Object.keys(answer)).toEqual(["inci"]);
  });

  it("finds an approved version by its number and refuses a variant at work or an unknown version", async () => {
    await signIn("u-julia-bak");
    expect(await getInciList("KN-07", "2B")).toHaveLength(14);
    await expect(getInciList("KN-07", "3A")).rejects.toMatchObject({ status: 404 });
    await expect(getInciList("KN-07", "9")).rejects.toMatchObject({ status: 404 });
    await expect(getInciList("TN-03", "1A")).rejects.toMatchObject({ status: 404 });
  });
});
