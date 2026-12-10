import { HttpResponse, http } from "msw";
import { z } from "zod";
import { today } from "@/domain/change";
import { ProductTypeSchema } from "@/domain/formula";
import { IngredientInputSchema, LimitFormSchema, LimitKindSchema, type Limit, limitInputSchema, sameInci, sameSlot, summaryOfIngredient } from "@/domain/ingredient";
import { nextCode, RawMaterialInputSchema, RawMaterialStatusSchema, summaryOfRawMaterial } from "@/domain/raw-material";
import type { UserRef } from "@/domain/user";
import type { StoredIngredient } from "../data/ingredients";
import type { StoredRawMaterial } from "../data/raw-materials";
import { scenarioResponse } from "../scenario";
import { formulasInUse, issuesOf, newId, rawMaterialsOf, store, usageOf } from "../store";
import { authorise, notFound, now, parse, refused } from "./http";

// The raw material catalogue and the ingredient dictionary as contracts/openapi.yaml has them
// (FR-03, FR-04, FR-28, FR-30; the operations of /v1/raw-materials and /v1/ingredients but
// listLimitChanges, which no screen of the prototype reads). Data lives in the mock store
// (../store.ts) until a reload; where a raw material is used comes from the formula lines.

const rawMaterialDetails = (rawMaterial: StoredRawMaterial) => ({ ...rawMaterial, usedIn: usageOf(rawMaterial.id) });
const ingredientDetails = (ingredient: StoredIngredient) => ({ ...ingredient, rawMaterials: rawMaterialsOf(ingredient.id) });

const StatusInput = z.object({ rawMaterialStatusCode: RawMaterialStatusSchema });
const LimitAddress = z.object({ ingredientId: z.string(), limitKindCode: LimitKindSchema, productTypeCode: ProductTypeSchema });

const stamp = (user: UserRef) => ({ changedBy: { id: user.id, userName: user.userName }, lastChangeTs: now() });

const ingredientUnknown = () => refused("ingredient-unknown", "The dictionary does not hold the ingredient.");
const nameTaken = () => refused("ingredient-name-taken", "Another ingredient has the name.");
const inUse = () => refused("ingredient-in-use", "A raw material consists of the ingredient.");

/** The ingredient and the slot of a limit's address; undefined when either is unknown. */
function limitTarget(params: Record<string, unknown>) {
  const address = LimitAddress.safeParse(params);
  const ingredient = address.success ? store.ingredients.find((i) => i.id === address.data.ingredientId) : undefined;
  return address.success && ingredient ? { ingredient, slot: { limitKindCode: address.data.limitKindCode, productTypeCode: address.data.productTypeCode } } : undefined;
}

function saveIngredient(updated: StoredIngredient): Response {
  store.ingredients = store.ingredients.map((i) => (i.id === updated.id ? updated : i));
  return HttpResponse.json(ingredientDetails(updated));
}

function saveRawMaterial(updated: StoredRawMaterial): Response {
  store.rawMaterials = store.rawMaterials.map((r) => (r.id === updated.id ? updated : r));
  return HttpResponse.json(rawMaterialDetails(updated));
}

export const catalogueHandlers = [
  // raw materials (FR-03, FR-04, FR-30)
  http.get("/v1/raw-materials", async () => {
    const scenario = await scenarioResponse("rawMaterials", []);
    if (scenario) return scenario;
    const user = authorise("RawMaterial.Reader");
    if (user instanceof Response) return user;
    return HttpResponse.json(store.rawMaterials.map((r) => summaryOfRawMaterial(r, usageOf(r.id).length > 0)));
  }),
  http.get("/v1/raw-materials/:rawMaterialId", async ({ params }) => {
    const scenario = await scenarioResponse("rawMaterial", {});
    if (scenario) return scenario;
    const user = authorise("RawMaterial.Reader");
    if (user instanceof Response) return user;
    const rawMaterial = store.rawMaterials.find((r) => r.id === params.rawMaterialId);
    return rawMaterial ? HttpResponse.json(rawMaterialDetails(rawMaterial)) : notFound("raw material");
  }),
  http.post("/v1/raw-materials", async ({ request }) => {
    const user = authorise("RawMaterial.Editor");
    if (user instanceof Response) return user;
    const input = await parse(request, RawMaterialInputSchema);
    if (input instanceof Response) return input;
    const ingredient = store.ingredients.find((i) => i.id === input.ingredientId);
    if (!ingredient) return ingredientUnknown();
    // The number after the highest ever given, never given again.
    store.highestCode += 1;
    const rawMaterial: StoredRawMaterial = {
      id: newId(),
      rawMaterialCode: nextCode(store.highestCode - 1),
      tradeName: input.tradeName,
      functionDesc: input.functionDesc,
      supplierName: input.supplierName,
      rawMaterialStatusCode: "active",
      composition: [{ ingredientId: ingredient.id, inciName: ingredient.inciName, compositionSharePct: "100" }],
      ...stamp(user),
    };
    store.rawMaterials = [...store.rawMaterials, rawMaterial];
    return HttpResponse.json(rawMaterialDetails(rawMaterial), { status: 201 });
  }),
  http.put("/v1/raw-materials/:rawMaterialId", async ({ params, request }) => {
    const user = authorise("RawMaterial.Editor");
    if (user instanceof Response) return user;
    const current = store.rawMaterials.find((r) => r.id === params.rawMaterialId);
    if (!current) return notFound("raw material");
    const input = await parse(request, RawMaterialInputSchema);
    if (input instanceof Response) return input;
    const ingredient = store.ingredients.find((i) => i.id === input.ingredientId);
    if (!ingredient) return ingredientUnknown();
    if (current.composition[0]?.ingredientId !== ingredient.id && usageOf(current.id).length > 0) {
      return refused("raw-material-composition-locked", "A formula line uses the raw material, so its ingredient stays (BR-22).");
    }
    return saveRawMaterial({
      ...current,
      tradeName: input.tradeName,
      functionDesc: input.functionDesc,
      supplierName: input.supplierName,
      composition: [{ ingredientId: ingredient.id, inciName: ingredient.inciName, compositionSharePct: "100" }],
      ...stamp(user),
    });
  }),
  http.put("/v1/raw-materials/:rawMaterialId/status", async ({ params, request }) => {
    const user = authorise("RawMaterial.Editor");
    if (user instanceof Response) return user;
    const current = store.rawMaterials.find((r) => r.id === params.rawMaterialId);
    if (!current) return notFound("raw material");
    const input = await parse(request, StatusInput);
    if (input instanceof Response) return input;
    return saveRawMaterial({ ...current, rawMaterialStatusCode: input.rawMaterialStatusCode, ...stamp(user) });
  }),
  http.delete("/v1/raw-materials/:rawMaterialId", ({ params }) => {
    const user = authorise("RawMaterial.Editor");
    if (user instanceof Response) return user;
    const current = store.rawMaterials.find((r) => r.id === params.rawMaterialId);
    if (!current) return notFound("raw material");
    if (usageOf(current.id).length > 0) return refused("raw-material-in-use", "A formula line uses the raw material (BR-14); mark it inactive instead.");
    store.rawMaterials = store.rawMaterials.filter((r) => r.id !== current.id);
    return new HttpResponse(null, { status: 204 });
  }),

  // ingredients and limits (FR-28, FR-29, BR-21, BR-23)
  http.get("/v1/ingredients", async () => {
    const scenario = await scenarioResponse("ingredients", []);
    if (scenario) return scenario;
    const user = authorise("Ingredient.Reader");
    if (user instanceof Response) return user;
    return HttpResponse.json(store.ingredients.map((i) => summaryOfIngredient(i, rawMaterialsOf(i.id).length)));
  }),
  http.get("/v1/ingredients/:ingredientId", async ({ params }) => {
    const scenario = await scenarioResponse("ingredient", {});
    if (scenario) return scenario;
    const user = authorise("Ingredient.Reader");
    if (user instanceof Response) return user;
    const ingredient = store.ingredients.find((i) => i.id === params.ingredientId);
    return ingredient ? HttpResponse.json(ingredientDetails(ingredient)) : notFound("ingredient");
  }),
  http.post("/v1/ingredients", async ({ request }) => {
    const user = authorise("Ingredient.Editor");
    if (user instanceof Response) return user;
    const input = await parse(request, IngredientInputSchema);
    if (input instanceof Response) return input;
    if (store.ingredients.some((i) => sameInci(i.inciName, input.inciName))) return nameTaken();
    const ingredient: StoredIngredient = { id: newId(), inciName: input.inciName, limits: [], ...stamp(user) };
    store.ingredients = [...store.ingredients, ingredient];
    return HttpResponse.json(ingredientDetails(ingredient), { status: 201 });
  }),
  http.put("/v1/ingredients/:ingredientId", async ({ params, request }) => {
    const user = authorise("Ingredient.Editor");
    if (user instanceof Response) return user;
    const current = store.ingredients.find((i) => i.id === params.ingredientId);
    if (!current) return notFound("ingredient");
    const input = await parse(request, IngredientInputSchema);
    if (input instanceof Response) return input;
    if (rawMaterialsOf(current.id).length > 0) return inUse();
    if (store.ingredients.some((i) => i.id !== current.id && sameInci(i.inciName, input.inciName))) return nameTaken();
    return saveIngredient({ ...current, inciName: input.inciName, ...stamp(user) });
  }),
  http.delete("/v1/ingredients/:ingredientId", ({ params }) => {
    const user = authorise("Ingredient.Editor");
    if (user instanceof Response) return user;
    const current = store.ingredients.find((i) => i.id === params.ingredientId);
    if (!current) return notFound("ingredient");
    if (rawMaterialsOf(current.id).length > 0) return inUse();
    store.ingredients = store.ingredients.filter((i) => i.id !== current.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.put("/v1/ingredients/:ingredientId/limits/:limitKindCode/:productTypeCode", async ({ params, request }) => {
    const user = authorise("Ingredient.Editor");
    if (user instanceof Response) return user;
    const target = limitTarget(params);
    if (!target) return notFound("limit");
    const input = await parse(request, limitInputSchema(today()));
    if (input instanceof Response) return input;
    const change = stamp(user);
    const limit: Limit = {
      ...target.slot,
      limitFormCode: input.limitFormCode,
      maxSharePct: input.maxSharePct ?? null,
      conditionDesc: input.conditionDesc?.trim() || null,
      sourceDesc: input.sourceDesc,
      verificationDate: input.verificationDate,
      ...change,
    };
    const others = target.ingredient.limits.filter((l) => !sameSlot(l, target.slot));
    return saveIngredient({ ...target.ingredient, limits: [...others, limit], ...change });
  }),
  http.delete("/v1/ingredients/:ingredientId/limits/:limitKindCode/:productTypeCode", ({ params }) => {
    const user = authorise("Ingredient.Editor");
    if (user instanceof Response) return user;
    const target = limitTarget(params);
    if (!target) return notFound("limit");
    return saveIngredient({ ...target.ingredient, limits: target.ingredient.limits.filter((l) => !sameSlot(l, target.slot)), ...stamp(user) });
  }),
  http.post("/v1/ingredients/:ingredientId/limits/:limitKindCode/:productTypeCode/verification", ({ params }) => {
    const user = authorise("Ingredient.Editor");
    if (user instanceof Response) return user;
    const target = limitTarget(params);
    const limit = target?.ingredient.limits.find((l) => sameSlot(l, target.slot));
    if (!target || !limit) return notFound("limit");
    const change = stamp(user);
    return saveIngredient({
      ...target.ingredient,
      limits: target.ingredient.limits.map((l) => (l === limit ? { ...l, verificationDate: today(), ...change } : l)),
      ...change,
    });
  }),
  // The versions in force a new limit would flag, already flagged ones included (FR-37). Nothing is saved.
  http.post("/v1/ingredients/:ingredientId/limits/:limitKindCode/:productTypeCode/impact", async ({ params, request }) => {
    const user = authorise("Ingredient.Editor");
    if (user instanceof Response) return user;
    const target = limitTarget(params);
    if (!target) return notFound("ingredient");
    const input = await parse(request, LimitFormSchema);
    if (input instanceof Response) return input;
    const { ingredient, slot } = target;
    const others = ingredient.limits.filter((l) => !sameSlot(l, slot));
    const limit: Limit = {
      ...slot,
      limitFormCode: input.limitFormCode,
      maxSharePct: input.maxSharePct ?? null,
      conditionDesc: input.conditionDesc ?? null,
      sourceDesc: "–",
      verificationDate: null,
      changedBy: ingredient.changedBy,
      lastChangeTs: ingredient.lastChangeTs,
    };
    const ingredients = store.ingredients.map((i) => (i.id === ingredient.id ? { ...ingredient, limits: [...others, limit] } : i));
    const affected = formulasInUse().flatMap((formula) =>
      formula.versions
        .filter((v) => v.versionStatusCode === "approved" && v.productTypeCode === slot.productTypeCode)
        .filter((v) => issuesOf(v, ingredients).some((issue) => sameInci(issue.inciName, ingredient.inciName)))
        .map((v) => ({ formulaId: formula.id, formulaNum: formula.formulaNum, versionSeqNum: v.versionSeqNum })),
    );
    return HttpResponse.json(affected.sort((a, b) => a.formulaNum.localeCompare(b.formulaNum, "pl")));
  }),
];
