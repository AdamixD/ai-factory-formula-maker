import { HttpResponse, http } from "msw";
import { z } from "zod";
import { type Change, today } from "@/domain/change";
import { ProductTypeSchema } from "@/domain/formula";
import {
  type Ingredient,
  IngredientInputSchema,
  ingredientIdOf,
  LimitKindSchema,
  limitInputSchema,
  sameInci,
  summaryOfIngredient,
} from "@/domain/ingredient";
import { codeNumber, nextCode, type RawMaterial, RawMaterialInputSchema, summaryOfRawMaterial, type Usage } from "@/domain/raw-material";
import { can, type Right, type User } from "@/domain/user";
import { seedFormulas } from "../data/formulas";
import { seedIngredients } from "../data/ingredients";
import { seedRawMaterials } from "../data/raw-materials";
import { USAGE } from "../data/usage";
import { scenarioResponse } from "../scenario";
import { sessionUser, unauthorised } from "./session";

// The raw material catalogue and the ingredient dictionary of the prototype (FR-02, FR-03, FR-04,
// FR-28; specs/011-raw-material-catalogue/data-model.md › Rules). The mock answers as a real API
// would: 401 without a session, 403 without the right, 400 `{ field, message }` for invalid input,
// 409 `{ field?, message }` when a rule refuses the change. Data lives in memory until a reload.

let rawMaterials: RawMaterial[] = seedRawMaterials();
let ingredients: Ingredient[] = seedIngredients();
/** The highest code number ever given; a deleted code is never given again (research.md R6). */
let highestCode = Math.max(...rawMaterials.map((r) => codeNumber(r.code)));

export function resetCatalogue(): void {
  rawMaterials = seedRawMaterials();
  ingredients = seedIngredients();
  highestCode = Math.max(...rawMaterials.map((r) => codeNumber(r.code)));
}

const FORMULA_NAMES = new Map(seedFormulas().map((f) => [f.number, f.name]));

/** The formulas whose versions use a raw material (research.md R1). */
function usageOf(code: string): Usage[] {
  return Object.entries(USAGE).flatMap(([number, versions]) => {
    const using = Object.entries(versions)
      .filter(([, codes]) => codes.includes(code))
      .map(([version]) => Number(version))
      .sort((a, b) => b - a);
    return using.length > 0 ? [{ number, name: FORMULA_NAMES.get(number) ?? number, versions: using }] : [];
  });
}

const rawMaterialsOf = (ingredientId: string) => rawMaterials.filter((r) => r.composition.some((c) => c.ingredientId === ingredientId));

const changeBy = (user: User): Change => ({ by: { id: user.id, name: user.name }, at: new Date().toISOString() });

const invalid = (field: string, message: string) => HttpResponse.json({ field, message }, { status: 400 });
const refused = (message: string, field?: string) => HttpResponse.json(field ? { field, message } : { message }, { status: 409 });
const notFound = (what: string) => HttpResponse.json({ message: `No such ${what}` }, { status: 404 });

/** The signed-in person with `right`, or the response that refuses the request. */
function authorise(right: Right): User | Response {
  const user = sessionUser();
  if (!user) return unauthorised();
  if (!can(user.role, right)) return HttpResponse.json({ message: "Not allowed for this role" }, { status: 403 });
  return user;
}

/** The parsed body, or a 400 naming the first invalid field. */
async function parse<T>(request: Request, schema: z.ZodType<T>): Promise<T | Response> {
  const result = schema.safeParse(await request.json().catch(() => undefined));
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  return invalid(issue?.path.map(String).join(".") || "body", issue?.message ?? "Invalid input");
}

function rawMaterialDetails(rawMaterial: RawMaterial) {
  return { ...rawMaterial, usedIn: usageOf(rawMaterial.code) };
}

function ingredientDetails(ingredient: Ingredient) {
  return { ...ingredient, rawMaterials: rawMaterialsOf(ingredient.id).map(({ code, tradeName, active }) => ({ code, tradeName, active })) };
}

const ActiveInput = z.object({ active: z.boolean() });
const LimitAddress = z.object({ id: z.string(), kind: LimitKindSchema, productType: ProductTypeSchema });

export const catalogueHandlers = [
  // raw materials (FR-02, FR-04)
  http.get("/api/raw-materials", async () => {
    const scenario = await scenarioResponse("rawMaterials", []);
    if (scenario) return scenario;
    const user = authorise("rawMaterials.view");
    if (user instanceof Response) return user;
    return HttpResponse.json(rawMaterials.map((r) => summaryOfRawMaterial(r, usageOf(r.code).length > 0)));
  }),
  http.get("/api/raw-materials/:code", async ({ params }) => {
    const scenario = await scenarioResponse("rawMaterial", {});
    if (scenario) return scenario;
    const user = authorise("rawMaterials.view");
    if (user instanceof Response) return user;
    const rawMaterial = rawMaterials.find((r) => r.code === params.code);
    return rawMaterial ? HttpResponse.json(rawMaterialDetails(rawMaterial)) : notFound("raw material");
  }),
  http.post("/api/raw-materials", async ({ request }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, RawMaterialInputSchema);
    if (input instanceof Response) return input;
    const ingredient = ingredients.find((i) => i.id === input.ingredientId);
    if (!ingredient) return invalid("ingredientId", "Wybierz składnik ze słownika INCI");
    const code = nextCode(highestCode);
    highestCode += 1;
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
    rawMaterials = [...rawMaterials, rawMaterial];
    return HttpResponse.json(rawMaterialDetails(rawMaterial), { status: 201 });
  }),
  http.put("/api/raw-materials/:code", async ({ params, request }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const current = rawMaterials.find((r) => r.code === params.code);
    if (!current) return notFound("raw material");
    const input = await parse(request, RawMaterialInputSchema);
    if (input instanceof Response) return input;
    const ingredient = ingredients.find((i) => i.id === input.ingredientId);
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
    rawMaterials = rawMaterials.map((r) => (r.code === current.code ? updated : r));
    return HttpResponse.json(rawMaterialDetails(updated));
  }),
  http.put("/api/raw-materials/:code/active", async ({ params, request }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const current = rawMaterials.find((r) => r.code === params.code);
    if (!current) return notFound("raw material");
    const input = await parse(request, ActiveInput);
    if (input instanceof Response) return input;
    const updated: RawMaterial = { ...current, active: input.active, changed: changeBy(user) };
    rawMaterials = rawMaterials.map((r) => (r.code === current.code ? updated : r));
    return HttpResponse.json(rawMaterialDetails(updated));
  }),
  http.delete("/api/raw-materials/:code", ({ params }) => {
    const user = authorise("rawMaterials.edit");
    if (user instanceof Response) return user;
    const current = rawMaterials.find((r) => r.code === params.code);
    if (!current) return notFound("raw material");
    if (usageOf(current.code).length > 0) return refused("Surowiec jest użyty w recepturach, więc nie można go usunąć. Oznacz go jako nieaktywny.");
    rawMaterials = rawMaterials.filter((r) => r.code !== current.code);
    return new HttpResponse(null, { status: 204 });
  }),

  // ingredients and limits (FR-28, BR-21, BR-23)
  http.get("/api/ingredients", async () => {
    const scenario = await scenarioResponse("ingredients", []);
    if (scenario) return scenario;
    const user = authorise("ingredients.view");
    if (user instanceof Response) return user;
    return HttpResponse.json(ingredients.map((i) => summaryOfIngredient(i, rawMaterialsOf(i.id).length)));
  }),
  http.get("/api/ingredients/:id", async ({ params }) => {
    const scenario = await scenarioResponse("ingredient", {});
    if (scenario) return scenario;
    const user = authorise("ingredients.view");
    if (user instanceof Response) return user;
    const ingredient = ingredients.find((i) => i.id === params.id);
    return ingredient ? HttpResponse.json(ingredientDetails(ingredient)) : notFound("ingredient");
  }),
  http.post("/api/ingredients", async ({ request }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, IngredientInputSchema);
    if (input instanceof Response) return input;
    if (ingredients.some((i) => sameInci(i.inci, input.inci))) return refused("Ten składnik jest już w słowniku", "inci");
    const base = ingredientIdOf(input.inci) || "skladnik";
    let id = base;
    for (let n = 2; ingredients.some((i) => i.id === id); n += 1) id = `${base}-${n}`;
    const ingredient: Ingredient = { id, inci: input.inci, limits: [], changed: changeBy(user) };
    ingredients = [...ingredients, ingredient];
    return HttpResponse.json(ingredientDetails(ingredient), { status: 201 });
  }),
  http.put("/api/ingredients/:id", async ({ params, request }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const current = ingredients.find((i) => i.id === params.id);
    if (!current) return notFound("ingredient");
    const input = await parse(request, IngredientInputSchema);
    if (input instanceof Response) return input;
    if (rawMaterialsOf(current.id).length > 0) return refused("Składnik jest w składzie surowców, więc jego nazwy nie można zmienić.", "inci");
    if (ingredients.some((i) => i.id !== current.id && sameInci(i.inci, input.inci))) return refused("Ten składnik jest już w słowniku", "inci");
    const updated: Ingredient = { ...current, inci: input.inci, changed: changeBy(user) };
    ingredients = ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
  http.delete("/api/ingredients/:id", ({ params }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const current = ingredients.find((i) => i.id === params.id);
    if (!current) return notFound("ingredient");
    if (rawMaterialsOf(current.id).length > 0) return refused("Składnik jest w składzie surowców, więc nie można go usunąć.");
    ingredients = ingredients.filter((i) => i.id !== current.id);
    return new HttpResponse(null, { status: 204 });
  }),
  http.put("/api/ingredients/:id/limits/:kind/:productType", async ({ params, request }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const address = LimitAddress.safeParse(params);
    const current = address.success ? ingredients.find((i) => i.id === address.data.id) : undefined;
    if (!address.success || !current) return notFound("limit");
    const input = await parse(request, limitInputSchema(today()));
    if (input instanceof Response) return input;
    const { kind, productType } = address.data;
    const change = changeBy(user);
    const limit = { kind, productType, ...input, changed: change };
    const others = current.limits.filter((l) => !(l.kind === kind && l.productType === productType));
    const updated: Ingredient = { ...current, limits: [...others, limit], changed: change };
    ingredients = ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
  http.delete("/api/ingredients/:id/limits/:kind/:productType", ({ params }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const address = LimitAddress.safeParse(params);
    const current = address.success ? ingredients.find((i) => i.id === address.data.id) : undefined;
    if (!address.success || !current) return notFound("limit");
    const { kind, productType } = address.data;
    const updated: Ingredient = {
      ...current,
      limits: current.limits.filter((l) => !(l.kind === kind && l.productType === productType)),
      changed: changeBy(user),
    };
    ingredients = ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
  http.post("/api/ingredients/:id/limits/:kind/:productType/confirm", ({ params }) => {
    const user = authorise("ingredients.edit");
    if (user instanceof Response) return user;
    const address = LimitAddress.safeParse(params);
    const current = address.success ? ingredients.find((i) => i.id === address.data.id) : undefined;
    const limit = address.success ? current?.limits.find((l) => l.kind === address.data.kind && l.productType === address.data.productType) : undefined;
    if (!current || !limit) return notFound("limit");
    const change = changeBy(user);
    const updated: Ingredient = {
      ...current,
      limits: current.limits.map((l) => (l === limit ? { ...l, verifiedAt: today(), changed: change } : l)),
      changed: change,
    };
    ingredients = ingredients.map((i) => (i.id === current.id ? updated : i));
    return HttpResponse.json(ingredientDetails(updated));
  }),
];
