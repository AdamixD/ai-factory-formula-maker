import { describe, expect, it } from "vitest";
import { confirmLimit, createIngredient, deleteIngredient, getIngredient, listIngredients, removeLimit, renameIngredient, setLimit } from "@/api/ingredients";
import { createRawMaterial, deleteRawMaterial, getRawMaterial, listRawMaterials, setRawMaterialStatus, updateRawMaterial } from "@/api/raw-materials";
import { today } from "@/domain/change";
import { formulaId, ingredientId, rawMaterialId } from "@/mocks/data/ids";
import { refusal, signInAs } from "@/test/api";

// The catalogue mock answers as contracts/openapi.yaml has it (FR-03, FR-04, FR-28, FR-30): the
// codes of its refusals, the System user of the initial load (FR-03).

const newRawMaterial = { tradeName: "Pantenol testowy", functionDesc: "składnik aktywny", supplierName: "BioActiva", ingredientId: ingredientId("Allantoin") };
const number = (maxSharePct: string) => ({ limitFormCode: "number" as const, maxSharePct, conditionDesc: null });

describe("raw materials mock", () => {
  it("lists the 17 raw materials of the initial load with S-003 as Glycerin", async () => {
    await signInAs("tomasz");
    const rows = await listRawMaterials();
    expect(rows).toHaveLength(17);
    expect(rows.find((r) => r.rawMaterialCode === "S-003")).toMatchObject({ inciName: "Glycerin", supplierName: "Nordchem GmbH", rawMaterialStatusCode: "active", inUse: true });
    // the catalogue keeps no price (FR-30, CR-002)
    for (const row of rows) expect(Object.keys(row)).not.toEqual(expect.arrayContaining(["price"]));
    expect(rows.find((r) => r.rawMaterialCode === "S-017")?.inUse).toBe(false);
  });

  it("tells where a raw material is used, and names the System user for the initial load", async () => {
    await signInAs("tomasz");
    const s003 = await getRawMaterial(rawMaterialId("S-003"));
    expect(s003?.usedIn).toEqual([{ formulaId: formulaId("BL-05"), formulaNum: "BL-05", formulaName: "Balsam do ciała", versionNames: ["v1"] }]);
    expect(s003?.changedBy?.userName).toBe("System");
    expect((await getRawMaterial(rawMaterialId("S-011")))?.usedIn.find((u) => u.formulaNum === "KN-07")?.versionNames).toEqual(["v3 A", "v3 B", "v2", "v1"]);
    expect(await getRawMaterial(rawMaterialId("S-999"))).toBeNull();
  });

  it("refuses changes without RawMaterial.Editor, and the screens without RawMaterial.Reader", async () => {
    await signInAs("ewa");
    expect((await refusal(createRawMaterial(newRawMaterial))).status).toBe(403);
    await signInAs("julia");
    expect((await refusal(listRawMaterials())).status).toBe(403);
  });

  it("gives a new raw material the next code, keeps no price sent with it and never reuses a code", async () => {
    await signInAs("anna");
    const created = await createRawMaterial({ ...newRawMaterial, price: 12.5 } as typeof newRawMaterial);
    expect(created).toMatchObject({ rawMaterialCode: "S-018", rawMaterialStatusCode: "active", composition: [{ inciName: "Allantoin", compositionSharePct: "100" }] });
    expect(created).not.toHaveProperty("price");
    expect(created.changedBy?.userName).toBe("Anna Kowal");
    await deleteRawMaterial(created.id);
    expect((await createRawMaterial(newRawMaterial)).rawMaterialCode).toBe("S-019");
  });

  it("saves a changed supplier with the person and time of the change", async () => {
    await signInAs("anna");
    const input = { tradeName: "Gliceryna 99,5%", functionDesc: "humektant", supplierName: "ChemPol Sp. z o.o.", ingredientId: ingredientId("Glycerin") };
    const updated = await updateRawMaterial(rawMaterialId("S-002"), input);
    expect(updated).toMatchObject({ supplierName: "ChemPol Sp. z o.o.", changedBy: { userName: "Anna Kowal" } });
    expect(updated.lastChangeTs.slice(0, 10)).toBe(new Date().toISOString().slice(0, 10));
  });

  it("refuses to delete or change the ingredient of a used raw material, and inactivates it", async () => {
    await signInAs("anna");
    expect(await refusal(deleteRawMaterial(rawMaterialId("S-011")))).toMatchObject({ status: 409, code: "raw-material-in-use" });
    const input = { tradeName: "PHENOXETOL-P", functionDesc: "konserwant", supplierName: "Nordchem GmbH", ingredientId: ingredientId("Glycerin") };
    expect(await refusal(updateRawMaterial(rawMaterialId("S-011"), input))).toMatchObject({ status: 409, code: "raw-material-composition-locked" });
    expect((await setRawMaterialStatus(rawMaterialId("S-011"), "inactive")).rawMaterialStatusCode).toBe("inactive");
    expect((await updateRawMaterial(rawMaterialId("S-017"), { ...input, tradeName: "D-Pantenol 75 L" })).composition[0]?.inciName).toBe("Glycerin");
  });

  it("refuses invalid input with the vector's code at its field, and an unknown ingredient with 409", async () => {
    await signInAs("anna");
    expect(await refusal(createRawMaterial({ ...newRawMaterial, tradeName: " " }))).toMatchObject({ status: 422, fields: { "/tradeName": "raw-material-text-blank" } });
    expect(await refusal(createRawMaterial({ ...newRawMaterial, ingredientId: "00000007-0000-4000-8000-999999999999" }))).toMatchObject({ status: 409, code: "ingredient-unknown" });
  });
});

describe("ingredients mock", () => {
  it("lists the effective limits of the initial load", async () => {
    await signInAs("tomasz");
    const rows = await listIngredients();
    const of = (inciName: string) => rows.find((r) => r.inciName === inciName);
    expect(of("Phenoxyethanol")).toMatchObject({
      leaveOn: { appliedLimitStateCode: "number", maxSharePct: "0.8", limitKindCode: "internal" },
      rinseOff: { appliedLimitStateCode: "number", maxSharePct: "1", limitKindCode: "legal" },
      verificationDate: "2026-06-15",
      toVerify: false,
      rawMaterialCount: 1,
    });
    expect(of("Niacinamide")?.leaveOn).toMatchObject({ maxSharePct: "5", limitKindCode: "internal" });
    expect(of("Parfum")?.leaveOn).toEqual({ appliedLimitStateCode: "text", conditions: [{ limitKindCode: "legal", conditionDesc: "wg IFRA" }] });
    expect(of("Aqua")).toMatchObject({ leaveOn: { appliedLimitStateCode: "not_restricted" }, verificationDate: null, toVerify: true });
    expect(of("Ethylhexylglycerin")).toMatchObject({ leaveOn: { appliedLimitStateCode: "missing" }, toVerify: true });
    expect(of("Glycerin")?.rawMaterialCount).toBe(2);
    expect(rows.filter((r) => r.toVerify).map((r) => r.inciName).sort()).toEqual(
      ["Allantoin", "Aqua", "Butyrospermum Parkii Butter", "Caprylic/Capric Triglyceride", "Cetearyl Alcohol", "Ethylhexylglycerin", "Glyceryl Stearate", "Panthenol"].sort(),
    );
  });

  it("lets only Ingredient.Editor set, remove and verify a limit", async () => {
    const ethylhexylglycerin = ingredientId("Ethylhexylglycerin");
    await signInAs("anna");
    expect((await refusal(setLimit(ethylhexylglycerin, "internal", "leave_on", { ...number("0.3"), sourceDesc: "x", verificationDate: "2026-01-01" }))).status).toBe(403);
    await signInAs("ewa");
    const set = await setLimit(ethylhexylglycerin, "internal", "leave_on", { ...number("0.3"), sourceDesc: "PR-RD-04", verificationDate: today() });
    expect(set.limits).toEqual([expect.objectContaining({ limitKindCode: "internal", productTypeCode: "leave_on", limitFormCode: "number", maxSharePct: "0.3" })]);
    expect((await removeLimit(ethylhexylglycerin, "internal", "leave_on")).limits).toEqual([]);
    const confirmed = await confirmLimit(ingredientId("Aqua"), "legal", "leave_on");
    expect(confirmed.limits.find((l) => l.productTypeCode === "leave_on")).toMatchObject({ verificationDate: today(), sourceDesc: "decyzja PO 2026-12-03" });
  });

  it("refuses a verification date in the future with the vector's code", async () => {
    await signInAs("ewa");
    const input = { ...number("1"), sourceDesc: "x", verificationDate: "2999-01-01" };
    expect(await refusal(setLimit(ingredientId("Aqua"), "internal", "leave_on", input))).toMatchObject({ status: 422, fields: { "/verificationDate": "verification-date-in-future" } });
  });

  it("adds a unique ingredient and renames or deletes only one no raw material uses (BR-23)", async () => {
    await signInAs("ewa");
    expect(await refusal(createIngredient({ inciName: " glycerin " }))).toMatchObject({ status: 409, code: "ingredient-name-taken" });
    expect(await refusal(createIngredient({ inciName: "   " }))).toMatchObject({ status: 422, fields: { "/inciName": "inci-name-blank" } });
    const created = await createIngredient({ inciName: "Bisabolol" });
    expect(created).toMatchObject({ inciName: "Bisabolol", limits: [], rawMaterials: [] });
    expect((await renameIngredient(created.id, { inciName: "alpha-Bisabolol" })).inciName).toBe("alpha-Bisabolol");
    await deleteIngredient(created.id);
    expect(await getIngredient(created.id)).toBeNull();
    expect(await refusal(renameIngredient(ingredientId("Glycerin"), { inciName: "Glycerine" }))).toMatchObject({ status: 409, code: "ingredient-in-use" });
    expect(await refusal(deleteIngredient(ingredientId("Glycerin")))).toMatchObject({ status: 409, code: "ingredient-in-use" });
  });
});
