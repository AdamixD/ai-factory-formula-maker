import { describe, expect, it } from "vitest";
import { ApiError, refusalOf } from "@/api/client";
import { confirmLimit, createIngredient, deleteIngredient, getIngredient, listIngredients, removeLimit, renameIngredient, setLimit } from "@/api/ingredients";
import { createRawMaterial, deleteRawMaterial, getRawMaterial, listRawMaterials, setRawMaterialActive, updateRawMaterial } from "@/api/raw-materials";
import { signIn } from "@/api/session";
import { today } from "@/domain/change";

// The catalogue mock answers as the real API will (FR-02, FR-03, FR-04, FR-28; data-model.md › Rules).

async function refusal(promise: Promise<unknown>) {
  const error = await promise.then(
    () => undefined,
    (e: unknown) => e,
  );
  expect(error).toBeInstanceOf(ApiError);
  return { status: (error as ApiError).status, ...refusalOf(error) };
}

const newRawMaterial = { tradeName: "Pantenol testowy", function: "składnik aktywny", supplier: "BioActiva", ingredientId: "allantoin" };

describe("raw materials mock", () => {
  it("lists the 17 raw materials of the initial load with S-003 as Glycerin", async () => {
    await signIn("u-tomasz-wrobel");
    const rows = await listRawMaterials();
    expect(rows).toHaveLength(17);
    expect(rows.find((r) => r.code === "S-003")).toMatchObject({ inci: "Glycerin", supplier: "Nordchem GmbH", active: true, inUse: true });
    // the catalogue keeps no price (FR-30, CR-002)
    for (const row of rows) expect(Object.keys(row)).not.toEqual(expect.arrayContaining(["price"]));
    expect(rows.find((r) => r.code === "S-017")?.inUse).toBe(false);
  });

  it("tells where a raw material is used", async () => {
    await signIn("u-tomasz-wrobel");
    expect((await getRawMaterial("S-003"))?.usedIn).toEqual([{ number: "BL-05", name: "Balsam do ciała", versions: ["v1"] }]);
    expect((await getRawMaterial("S-011"))?.usedIn.find((u) => u.number === "KN-07")?.versions).toEqual(["v3 A", "v3 B", "v2", "v1"]);
    expect(await getRawMaterial("S-999")).toBeNull();
  });

  it("refuses changes to anyone but a senior technologist, and the screens to marketing", async () => {
    await signIn("u-ewa-lis");
    expect((await refusal(createRawMaterial(newRawMaterial))).status).toBe(403);
    await signIn("u-julia-bak");
    expect((await refusal(listRawMaterials())).status).toBe(403);
  });

  it("gives a new raw material the next code, keeps no price sent with it and never reuses a code", async () => {
    await signIn("u-anna-kowal");
    const created = await createRawMaterial({ ...newRawMaterial, price: 12.5 } as typeof newRawMaterial);
    expect(created).toMatchObject({ code: "S-018", active: true, composition: [{ inci: "Allantoin", share: 100 }] });
    expect(created).not.toHaveProperty("price");
    expect(created).not.toHaveProperty("priceDate");
    expect(created.changed.by?.name).toBe("Anna Kowal");
    await deleteRawMaterial("S-018");
    expect((await createRawMaterial(newRawMaterial)).code).toBe("S-019");
  });

  it("saves a changed supplier with the person and time of the change", async () => {
    await signIn("u-anna-kowal");
    const input = { tradeName: "Gliceryna 99,5%", function: "humektant", supplier: "ChemPol Sp. z o.o.", ingredientId: "glycerin" };
    const updated = await updateRawMaterial("S-002", input);
    expect(updated).toMatchObject({ supplier: "ChemPol Sp. z o.o.", changed: { by: { name: "Anna Kowal" } } });
    expect(updated.changed.at.slice(0, 10)).toBe(today());
  });

  it("refuses to delete or change the ingredient of a used raw material, and inactivates it", async () => {
    await signIn("u-anna-kowal");
    expect(await refusal(deleteRawMaterial("S-011"))).toMatchObject({ status: 409 });
    const input = { tradeName: "PHENOXETOL-P", function: "konserwant", supplier: "Nordchem GmbH", ingredientId: "glycerin" };
    expect(await refusal(updateRawMaterial("S-011", input))).toMatchObject({ status: 409, field: "ingredientId" });
    expect((await setRawMaterialActive("S-011", false)).active).toBe(false);
    expect((await updateRawMaterial("S-017", { ...input, tradeName: "D-Pantenol 75 L" })).composition[0]?.inci).toBe("Glycerin");
  });

  it("refuses invalid input on its field", async () => {
    await signIn("u-anna-kowal");
    expect(await refusal(createRawMaterial({ ...newRawMaterial, tradeName: " " }))).toMatchObject({ status: 400, field: "tradeName" });
    expect(await refusal(createRawMaterial({ ...newRawMaterial, ingredientId: "unknown" }))).toMatchObject({ status: 400, field: "ingredientId" });
  });
});

describe("ingredients mock", () => {
  it("lists the effective limits of the initial load", async () => {
    await signIn("u-tomasz-wrobel");
    const rows = await listIngredients();
    const of = (inci: string) => rows.find((r) => r.inci === inci);
    expect(of("Phenoxyethanol")).toMatchObject({
      leaveOn: { state: "number", value: 0.8, kind: "internal" },
      rinseOff: { state: "number", value: 1, kind: "legal" },
      verifiedAt: "2026-06-15",
      toVerify: false,
      rawMaterialCount: 1,
    });
    expect(of("Niacinamide")?.leaveOn).toMatchObject({ value: 5, kind: "internal" });
    expect(of("Parfum")?.leaveOn).toEqual({ state: "text", texts: [{ kind: "legal", text: "wg IFRA" }] });
    expect(of("Aqua")).toMatchObject({ leaveOn: { state: "not-restricted" }, verifiedAt: null, toVerify: true });
    expect(of("Ethylhexylglycerin")).toMatchObject({ leaveOn: { state: "missing" }, toVerify: true });
    expect(of("Glycerin")?.rawMaterialCount).toBe(2);
    expect(rows.filter((r) => r.toVerify).map((r) => r.inci).sort()).toEqual(
      ["Allantoin", "Aqua", "Butyrospermum Parkii Butter", "Caprylic/Capric Triglyceride", "Cetearyl Alcohol", "Ethylhexylglycerin", "Glyceryl Stearate", "Panthenol"].sort(),
    );
  });

  it("lets only regulatory set, remove and confirm a limit", async () => {
    await signIn("u-anna-kowal");
    expect((await refusal(setLimit("ethylhexylglycerin", "internal", "leave-on", { form: { type: "number", value: 0.3 }, source: "x", verifiedAt: "2026-01-01" }))).status).toBe(403);
    await signIn("u-ewa-lis");
    const set = await setLimit("ethylhexylglycerin", "internal", "leave-on", { form: { type: "number", value: 0.3 }, source: "PR-RD-04", verifiedAt: today() });
    expect(set.limits).toEqual([expect.objectContaining({ kind: "internal", productType: "leave-on", form: { type: "number", value: 0.3 } })]);
    expect((await removeLimit("ethylhexylglycerin", "internal", "leave-on")).limits).toEqual([]);
    const confirmed = await confirmLimit("aqua", "legal", "leave-on");
    expect(confirmed.limits.find((l) => l.productType === "leave-on")).toMatchObject({ verifiedAt: today(), source: "decyzja PO 2026-12-03" });
  });

  it("refuses a verification date in the future", async () => {
    await signIn("u-ewa-lis");
    const input = { form: { type: "number" as const, value: 1 }, source: "x", verifiedAt: "2999-01-01" };
    expect(await refusal(setLimit("aqua", "internal", "leave-on", input))).toMatchObject({ status: 400, field: "verifiedAt" });
  });

  it("adds a unique ingredient and renames or deletes only one no raw material uses (BR-23)", async () => {
    await signIn("u-ewa-lis");
    expect(await refusal(createIngredient({ inci: " glycerin " }))).toMatchObject({ status: 409, field: "inci" });
    const created = await createIngredient({ inci: "Bisabolol" });
    expect(created).toMatchObject({ id: "bisabolol", limits: [], rawMaterials: [] });
    expect((await renameIngredient("bisabolol", { inci: "alpha-Bisabolol" })).inci).toBe("alpha-Bisabolol");
    await deleteIngredient("bisabolol");
    expect(await getIngredient("bisabolol")).toBeNull();
    expect(await refusal(renameIngredient("glycerin", { inci: "Glycerine" }))).toMatchObject({ status: 409, field: "inci" });
    expect((await refusal(deleteIngredient("glycerin"))).status).toBe(409);
  });
});
