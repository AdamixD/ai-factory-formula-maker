import { HttpResponse, http } from "msw";
import { z } from "zod";
import { today } from "@/domain/change";
import { ProductTypeSchema } from "@/domain/formula";
import {
  type Ingredient,
  IngredientInputSchema,
  ingredientIdOf,
  LimitFormSchema,
  LimitKindSchema,
  limitInputSchema,
  sameInci,
  summaryOfIngredient,
} from "@/domain/ingredient";
import { nextCode, type RawMaterial, RawMaterialInputSchema, summaryOfRawMaterial } from "@/domain/raw-material";
import { scenarioResponse } from "../scenario";
import { issuesOf, store, usageOf } from "../store";
import { authorise, changeBy, invalid, notFound, parse, refused } from "./http";

// The raw material catalogue and the ingredient dictionary of the prototype (FR-02, FR-03, FR-04,
// FR-28; specs/011-raw-material-catalogue/data-model.md › Rules). The mock answers as a real API
// would (./http.ts). Data lives in the mock store (../store.ts) until a reload; where a raw
// material is used comes from the formula lines (specs/014-formula-editor research.md R4).

const rawMaterialsOf = (ingredientId: string) => store.rawMaterials.filter((r) => r.composition.some((c) => c.ingredientId === ingredientId));

function rawMaterialDetails(rawMaterial: RawMaterial) {
  return { ...rawMaterial, usedIn: usageOf(rawMaterial.code) };
}

function ingredientDetails(ingredient: Ingredient) {
  return { ...ingredient, rawMaterials: rawMaterialsOf(ingredient.id).map(({ code, tradeName, active }) => ({ code, tradeName, active })) };
}

const ActiveInput = z.object({ active: z.boolean() });
const LimitAddress = z.object({ id: z.string(), kind: LimitKindSchema, productType: ProductTypeSchema });
const ImpactInput = z.object({ form: LimitFormSchema });

export const catalogueHandlers = [
  // raw materials (FR-02, FR-04)
  http.get("/api/raw-materials", async () => {
    const scenario = await scenarioResponse("rawMaterials", []);
    if (scenario) return scenario;
    const user = authorise("rawMaterials.view");
    if (user instanceof Response) return user;
    return HttpResponse.json(store.rawMaterials.map((r) => summaryOfRawMaterial(r, usageOf(r.code).length > 0)));
  }),
  http.get("/api/raw-materials/:code", async ({ params }) => {
    const scenario = await scenarioResponse("rawMaterial", {});
    if (scenario) return scenario;
    const user = authorise("rawMaterials.view");
    if (user instanceof Response) return user;
    const rawMaterial = store.rawMaterials.find((r) => r.code === params.code);
    return rawMaterial ? HttpResponse.json(rawMaterialDetails(rawMaterial)) : notFound("raw material");
  }),
  http.post("/api/raw-materials", async ({ request }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, RawMaterialInputSchema);
    if (input instanceof Response) return input;
    const ingredient = store.ingredients.find((i) => i.id === input.ingredientId);
    if (!ingredient) return invalid("ingredientId", "Wybierz składnik ze słownika INCI");
    const code = nextCode(store.highestCode);
    store.highestCode += 1;
    const rawMaterial: RawMaterial = {
      code,
      tradeName: input.tradeName,
      function: input.function,
      supplier: input.supplier,
      price: input.price,
      priceDate: today(),
      active: true,
      composition: [{ ingredientId: ingredient.id, inci: ingredient.inci, share: 100 }],
      changed: changeBy(user),
    };
    store.rawMaterials = [...store.rawMaterials, rawMaterial];
    return HttpResponse.json(rawMaterialDetails(rawMaterial), { status: 201 });
  }),
  http.put("/api/raw-materials/:code", async ({ params, request }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const current = store.rawMaterials.find((r) => r.code === params.code);
    if (!current) return notFound("raw material");
    const input = await parse(request, RawMaterialInputSchema);
    if (input instanceof Response) return input;
    const ingredient = store.ingredients.find((i) => i.id === input.ingredientId);
    if (!ingredient) return invalid("ingredientId", "Wybierz składnik ze słownika INCI");
    const changesIngredient = current.composition[0]?.ingredientId !== ingredient.id;
    if (changesIngredient && usageOf(current.code).length > 0) {
      return refused("Surowiec jest użyty w recepturach, więc jego składu nie można zmienić. Dodaj nowy surowiec.", "ingredientId");
    }
    const updated: RawMaterial = {
      ...current,
      tradeName: input.tradeName,
      function: input.function,
      supplier: input.supplier,
      price: input.price,
      priceDate: input.price === current.price ? current.priceDate : today(),
      composition: [{ ingredientId: ingredient.id, inci: ingredient.inci, share: 100 }],
      changed: changeBy(user),
    };
    store.rawMaterials = store.rawMaterials.map((r) => (r.code === current.code ? updated : r));
    return HttpResponse.json(rawMaterialDetails(updated));
  }),
  http.put("/api/raw-materials/:code/active", async ({ params, request }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const current = store.rawMaterials.find((r) => r.code === params.code);
    if (!current) return notFound("raw material");
    const input = await parse(request, ActiveInput);
    if (input instanceof Response) return input;
    const updated: RawMaterial = { ...current, active: input.active, changed: changeBy(user) };
    store.rawMaterials = store.rawMaterials.map((r) => (r.code === current.code ? updated : r));
    return HttpResponse.json(rawMaterialDetails(updated));
  }),
  http.delete("/api/raw-materials/:code", ({ params }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const current = store.rawMaterials.find((r) => r.code === params.code);
    if (!current) return notFound("raw material");
    if (usageOf(current.code).length > 0) return refused("Surowiec jest użyty w recepturach, więc nie można go usunąć. Oznacz go jako nieaktywny.");
    store.rawMaterials = store.rawMaterials.filter((r) => r.code !== current.code);
    return new HttpResponse(null, { status: 204 });
  }),

  // ingredients and limits (FR-28, BR-21, BR-23)
  http.get("/api/ingredients", async () => {
    const scenario = await scenarioResponse("ingredients", []);
    if (scenario) return scenario;
    const user = authorise("ingredients.view");
    if (user instanceof Response) return user;
    return HttpResponse.json(store.ingredients.map((i) => summaryOfIngredient(i, rawMaterialsOf(i.id).length)));
  }),
  http.get("/api/ingredients/:id", async ({ params }) => {
    const scenario = await scenarioResponse("ingredient", {});
    if (scenario) return scenario;
    const user = authorise("ingredients.view");
    if (user instanceof Response) return user;
    const ingredient = store.ingredients.find((i) => i.id === params.id);
    return ingredient ? HttpResponse.json(ingredientDetails(ingredient)) : notFound("ingredient");
  }),
  http.post("/api/ingredients", async ({ request }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, IngredientInputSchema);
    if (input instanceof Response) return input;
    if (store.ingredients.some((i) => sameInci(i.inci, input.inci))) return refused("Ten składnik jest już w słowniku", "inci");
    const base = ingredientIdOf(input.inci) || "skladnik";
    let id = base;
    for (let n = 2; store.ingredients.some((i) => i.id === id); n += 1) id = `${base}-${n}`;
    const ingredient: Ingredient = { id, inci: input.inci, limits: [], changed: changeBy(user) };
    store.ingredients = [...store.ingredients, ingredient];
    return HttpResponse.json(ingredientDetails(ingredient), { status: 201 });
  }),
  http.put("/api/ingredients/:id", async ({ params, request }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const current = store.ingredients.find((i) => i.id === params.id);
    if (!current) return notFound("ingredient");
    const input = await parse(request, IngredientInputSchema);
    if (input instanceof Response) return input;
    if (rawMaterialsOf(current.id).length > 0) return refused("Składnik jest w składzie surowców, więc jego nazwy nie można zmienić.", "inci");
    if (store.ingredients.some((i) => i.id !== current.id && sameInci(i.inci, input.inci))) return refused("Ten składnik jest już w słowniku", "inci");
    const updated: Ingredient = { ...current, inci: input.inci, changed: changeBy(user) };
    store.ingredients = store.ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
  http.delete("/api/ingredients/:id", ({ params }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const current = store.ingredients.find((i) => i.id === params.id);
    if (!current) return notFound("ingredient");
    if (rawMaterialsOf(current.id).length > 0) return refused("Składnik jest w składzie surowców, więc nie można go usunąć.");
    store.ingredients = store.ingredients.filter((i) => i.id !== current.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.put("/api/ingredients/:id/limits/:kind/:productType", async ({ params, request }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const address = LimitAddress.safeParse(params);
    const current = address.success ? store.ingredients.find((i) => i.id === address.data.id) : undefined;
    if (!address.success || !current) return notFound("limit");
    const input = await parse(request, limitInputSchema(today()));
    if (input instanceof Response) return input;
    const { kind, productType } = address.data;
    const change = changeBy(user);
    const limit = { kind, productType, ...input, changed: change };
    const others = current.limits.filter((l) => !(l.kind === kind && l.productType === productType));
    const updated: Ingredient = { ...current, limits: [...others, limit], changed: change };
    store.ingredients = store.ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
  http.delete("/api/ingredients/:id/limits/:kind/:productType", ({ params }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const address = LimitAddress.safeParse(params);
    const current = address.success ? store.ingredients.find((i) => i.id === address.data.id) : undefined;
    if (!address.success || !current) return notFound("limit");
    const { kind, productType } = address.data;
    const updated: Ingredient = {
      ...current,
      limits: current.limits.filter((l) => !(l.kind === kind && l.productType === productType)),
      changed: changeBy(user),
    };
    store.ingredients = store.ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
  http.post("/api/ingredients/:id/limits/:kind/:productType/confirm", ({ params }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const address = LimitAddress.safeParse(params);
    const current = address.success ? store.ingredients.find((i) => i.id === address.data.id) : undefined;
    const limit = address.success ? current?.limits.find((l) => l.kind === address.data.kind && l.productType === address.data.productType) : undefined;
    if (!current || !limit) return notFound("limit");
    const change = changeBy(user);
    const updated: Ingredient = {
      ...current,
      limits: current.limits.map((l) => (l === limit ? { ...l, verifiedAt: today(), changed: change } : l)),
      changed: change,
    };
    store.ingredients = store.ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
  // The approved formulas a new limit would flag, already flagged ones included (US-04, FR-25;
  // specs/017-limit-check research R5). Nothing is saved.
  http.post("/api/ingredients/:id/limits/:kind/:productType/impact", async ({ params, request }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const address = LimitAddress.safeParse(params);
    const current = address.success ? store.ingredients.find((i) => i.id === address.data.id) : undefined;
    if (!address.success || !current) return notFound("ingredient");
    const input = await parse(request, ImpactInput);
    if (input instanceof Response) return input;
    const { kind, productType } = address.data;
    const others = current.limits.filter((l) => !(l.kind === kind && l.productType === productType));
    const changed: Ingredient = { ...current, limits: [...others, { kind, productType, form: input.form, source: "–", verifiedAt: null, changed: current.changed }] };
    const ingredients = store.ingredients.map((i) => (i.id === current.id ? changed : i));
    const affected = store.formulas.flatMap((formula) =>
      formula.versions
        .filter((v) => v.state === "approved" && v.productType === productType)
        .filter((v) => issuesOf(formula.number, v, ingredients).some((issue) => sameInci(issue.inci, current.inci)))
        .map((v) => ({ number: formula.number, version: v.version })),
    );
    return HttpResponse.json(affected.sort((a, b) => a.number.localeCompare(b.number, "pl")));
  }),
];
