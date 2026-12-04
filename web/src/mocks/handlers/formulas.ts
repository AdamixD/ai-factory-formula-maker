import { HttpResponse, http } from "msw";
import { z } from "zod";
import { type ApprovalEvent, withLapses } from "@/domain/approval";
import { today } from "@/domain/change";
import { inciKey } from "@/domain/limit-check";
import { isWater, LineInputSchema, MoveInputSchema, NEW_PHASES, nextLetter, PhaseInputSchema } from "@/domain/composition";
import { findVersion, type Formula, type FormulaVersion, FormulaInputSchema, type ProductType, ProductTypeSchema, summaryOf, versionKey, visibleVersions } from "@/domain/formula";
import { reservedRefusal } from "@/domain/draft";
import { inciListOf } from "@/domain/inci";
import { mayHaveSheet, sheetVersion } from "@/domain/sheet";
import { nextVariant, variantSources } from "@/domain/variant";
import { can, type PersonRef, type User } from "@/domain/user";
import { scenarioResponse } from "../scenario";
import { checkOf, compositionOf, keyOf, nextLineId, type StoredPhase, store, withFlags } from "../store";
import { authorise, forbidden, invalid, notFound, parse, refused } from "./http";
import { sessionUser, unauthorised } from "./session";

// Formulas of the prototype (FR-05, FR-06, FR-07, FR-08, FR-09, FR-21; specs/014-formula-editor
// data-model.md › Rules the mock enforces). The mock filters by the signed-in role as a real API
// would: marketing receives only formulas with an approved version, without the work in progress,
// its authors or any composition. Every change of a composition answers the whole composition.
// The compliance flag is computed on every read (US-04; specs/017-limit-check research R4), and
// the author of a draft changes its product type (FR-27, research R3).

const ProductTypeInputSchema = z.object({ productType: ProductTypeSchema });
const VariantInputSchema = z.object({ from: z.string().min(1) });

const findFormula = (number: unknown) => store.formulas.find((f) => f.number === number);

/**
 * A new formula with its first draft v1 A of `author`, created today: by "Nowa receptura" (FR-06)
 * or as a copy (FR-22, with its `copied` event in `history`; US-09).
 */
export function newFormula(input: { number: string; name: string; productType: ProductType }, author: PersonRef, history: ApprovalEvent[] = []): Formula {
  const date = today();
  return {
    number: input.number,
    name: input.name,
    versions: [
      {
        version: 1,
        letter: "A",
        state: "draft",
        productType: input.productType,
        author: { id: author.id, name: author.name },
        createdAt: date,
        changedAt: date,
        approver: null,
        approvedAt: null,
        deviationAccepted: false,
        notCompliant: false,
        editors: [{ id: author.id, name: author.name }],
        deviations: [],
        history,
        acknowledgements: [],
      },
    ],
  };
}

/** Why a number cannot be given to a new formula or a copy: in use, or reserved by a discarded formula (BR-12); null when free. */
export function numberRefusal(number: string): string | null {
  if (findFormula(number)) return `Receptura ${number} już istnieje. Podaj inny numer.`;
  const reservation = store.reservedNumbers.get(number);
  return reservation ? reservedRefusal(number, reservation) : null;
}

interface Draft {
  formula: Formula;
  /** The version key (specs/029-parallel-variants research R1). */
  version: string;
  phases: StoredPhase[];
  user: User;
}

/** The editors of a version with `user` added: who changes the composition or the product type edits it (US-05 spec FR-011). */
export function withEditor(version: FormulaVersion, user: PersonRef): FormulaVersion {
  return version.editors.some((e) => e.id === user.id) ? version : { ...version, editors: [...version.editors, { id: user.id, name: user.name }] };
}

/** The draft version whose composition the signed-in person may change, or the refusal. */
function editableDraft(params: Record<string, unknown>): Draft | Response {
  const user = authorise("formulas.edit");
  if (user instanceof Response) return user;
  const formula = findFormula(params.number);
  const version = formula ? findVersion(formula, String(params.version)) : undefined;
  const phases = formula && version ? store.compositions.get(keyOf(formula.number, versionKey(version))) : undefined;
  if (!formula || !version || !phases) return notFound("formula version");
  if (version.author.id !== user.id) return forbidden("Only the author of the draft changes its composition");
  if (version.state !== "draft") return refused("Wersja nie jest robocza, więc jej składu nie można zmienić.");
  return { formula, version: versionKey(version), phases, user };
}

/** Stores the changed phases, sets the version's last change to today and answers the composition. */
function saved({ formula, version, user }: Draft, phases: StoredPhase[]): Response {
  store.compositions.set(keyOf(formula.number, version), phases);
  // An accepted deviation lapses for good when the change raises its ingredient's total (US-05 spec FR-010).
  const lapsed = (v: FormulaVersion) => {
    const checks = checkOf(formula.number, v);
    return withLapses(v.deviations, (inci) => checks.find((c) => inciKey(c.inci) === inciKey(inci))?.total);
  };
  store.formulas = store.formulas.map((f) =>
    f.number === formula.number
      ? { ...f, versions: f.versions.map((v) => (versionKey(v) === version ? withEditor({ ...v, changedAt: today(), deviations: lapsed(v) }, user) : v)) }
      : f,
  );
  return HttpResponse.json(compositionOf(formula.number, version));
}

const rawMaterialOf = (code: string) => store.rawMaterials.find((r) => r.code === code);

/** Checks a line for `phase` against the rules of BR-02, BR-24 and FR-04; undefined when it may be saved. */
function refusalOfLine(
  phases: StoredPhase[],
  input: { phase: string; rawMaterialCode: string; qs: boolean },
  current?: { id: string; code: string },
): Response | undefined {
  const rawMaterial = rawMaterialOf(input.rawMaterialCode);
  if (!rawMaterial) return invalid("rawMaterialCode", "Wybierz surowiec z katalogu");
  const target = phases.find((p) => p.letter === input.phase);
  if (!target) return invalid("phase", "Wybierz fazę receptury");
  if (!rawMaterial.active && current?.code !== rawMaterial.code) {
    return refused("Surowiec jest nieaktywny, więc nie można go dodać do składu. Wybierz aktywny surowiec.", "rawMaterialCode");
  }
  if (target.lines.some((line) => line.code === rawMaterial.code && line.id !== current?.id)) {
    return refused(`Surowiec ${rawMaterial.code} jest już w fazie ${input.phase}. Zmień udział w istniejącej linii.`, "rawMaterialCode");
  }
  if (input.qs && !isWater({ inci: rawMaterial.composition[0]?.inci ?? "" })) return invalid("qs", "Tylko woda (Aqua) może być q.s.");
  if (input.qs && phases.some((p) => p.lines.some((line) => line.qs && line.id !== current?.id))) {
    return refused("Tylko jedna linia może być q.s. Najpierw odznacz q.s. w drugiej linii wody.", "qs");
  }
  return undefined;
}

const versionPath = "/api/formulas/:number/versions/:version/composition";

export const formulaHandlers = [
  http.get("/api/formulas", async () => {
    const scenario = await scenarioResponse("formulas", []);
    if (scenario) return scenario;
    const user = sessionUser();
    if (!user) return unauthorised();
    const withWork = can(user.role, "formulas.viewWork");
    const rows = store.formulas.map((formula) => summaryOf(withFlags(formula), { withWork })).filter((row) => withWork || row.current !== null);
    return HttpResponse.json(rows);
  }),
  http.post("/api/formulas", async ({ request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const input = await parse(request, FormulaInputSchema);
    if (input instanceof Response) return input;
    const taken = numberRefusal(input.number);
    if (taken) return refused(taken, "number");
    const formula = newFormula(input, user);
    store.formulas = [...store.formulas, formula];
    store.compositions.set(
      keyOf(formula.number, "1A"),
      NEW_PHASES.map((phase) => ({ ...phase, lines: [] })),
    );
    return HttpResponse.json(formula, { status: 201 });
  }),
  // a variant of the next version (FR-32; specs/029-parallel-variants research R4)
  http.post("/api/formulas/:number/variants", async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const formula = findFormula(params.number);
    if (!formula) return notFound("formula");
    const input = await parse(request, VariantInputSchema);
    if (input instanceof Response) return input;
    const source = variantSources(formula).find((v) => versionKey(v) === input.from);
    if (!source) return refused("Nowy wariant powstaje z wersji obowiązującej, a bez niej – z otwartego wariantu. Odśwież stronę.", "from");
    const next = nextVariant(formula);
    if ("refusal" in next) return refused("Wersja ma już warianty A–Z.");
    const date = today();
    const author = { id: user.id, name: user.name };
    const variant: FormulaVersion = {
      version: next.version,
      letter: next.letter,
      state: "draft",
      productType: source.productType,
      author,
      createdAt: date,
      changedAt: date,
      approver: null,
      approvedAt: null,
      deviationAccepted: false,
      notCompliant: false,
      editors: [author],
      // Deviations stay with their variant (Clarification 3).
      deviations: [],
      history: [{ type: "created", by: author, at: date, from: versionKey(source) }],
      acknowledgements: [],
    };
    const phases = store.compositions.get(keyOf(formula.number, versionKey(source))) ?? [];
    store.compositions.set(
      keyOf(formula.number, versionKey(variant)),
      phases.map((phase) => ({ ...phase, lines: phase.lines.map((line) => ({ ...line, id: nextLineId() })) })),
    );
    store.formulas = store.formulas.map((f) => (f.number === formula.number ? { ...f, versions: [variant, ...f.versions] } : f));
    return HttpResponse.json(withFlags(findFormula(formula.number)!), { status: 201 });
  }),
  http.get("/api/formulas/:number", async ({ params }) => {
    const scenario = await scenarioResponse("formula", {});
    if (scenario) return scenario;
    const user = sessionUser();
    if (!user) return unauthorised();
    const withWork = can(user.role, "formulas.viewWork");
    const found = findFormula(params.number);
    const formula = found ? withFlags(found) : undefined;
    const versions = formula ? visibleVersions(formula, { withWork }) : [];
    if (!formula || versions.length === 0) return notFound("formula");
    return HttpResponse.json({ ...formula, versions });
  }),
  http.patch("/api/formulas/:number/versions/:version", async ({ params, request }) => {
    const user = authorise("formulas.edit");
    if (user instanceof Response) return user;
    const formula = findFormula(params.number);
    const version = formula ? findVersion(formula, String(params.version)) : undefined;
    if (!formula || !version) return notFound("formula version");
    if (version.author.id !== user.id) return forbidden("Only the author of the draft changes its product type");
    if (version.state !== "draft") return refused("Wersja nie jest robocza, więc jej typu produktu nie można zmienić.");
    const input = await parse(request, ProductTypeInputSchema);
    if (input instanceof Response) return input;
    if (input.productType !== version.productType) {
      store.formulas = store.formulas.map((f) =>
        f.number === formula.number
          ? { ...f, versions: f.versions.map((v) => (v === version ? withEditor({ ...v, productType: input.productType, changedAt: today() }, user) : v)) }
          : f,
      );
    }
    const changed = withFlags(findFormula(params.number) ?? formula);
    return HttpResponse.json(changed);
  }),
  // The INCI list of an approved version for every role, marketing included: names only, never
  // shares (FR-31, BR-19; specs/037-formula-sheet-marketing-view research R4).
  http.get("/api/formulas/:number/versions/:version/inci", async ({ params }) => {
    const scenario = await scenarioResponse("inci", {});
    if (scenario) return scenario;
    const user = authorise("formulas.view");
    if (user instanceof Response) return user;
    const formula = findFormula(params.number);
    // Marketing sees an approved variant without its letter ("v3", not "3B"), so the number finds it too.
    const version = formula && params.version ? sheetVersion(formula, String(params.version)) : undefined;
    const composition = formula && version && mayHaveSheet(version) ? compositionOf(formula.number, versionKey(version)) : undefined;
    if (!composition) return notFound("approved formula version");
    return HttpResponse.json({ inci: inciListOf(composition.phases) });
  }),
  http.get(versionPath, async ({ params }) => {
    const scenario = await scenarioResponse("composition", {});
    if (scenario) return scenario;
    const user = authorise("formulas.viewWork");
    if (user instanceof Response) return user;
    const composition = compositionOf(String(params.number), String(params.version));
    return composition ? HttpResponse.json(composition) : notFound("formula version");
  }),

  // phases (FR-07, BR-13)
  http.post(`${versionPath}/phases`, ({ params }) => {
    const draft = editableDraft(params);
    if (draft instanceof Response) return draft;
    const letter = nextLetter(draft.phases);
    if (!letter) return refused("Receptura ma już fazy A–E.");
    const phases = [...draft.phases, { letter, description: "", lines: [] }].sort((a, b) => a.letter.localeCompare(b.letter));
    return saved(draft, phases);
  }),
  http.patch(`${versionPath}/phases/:letter`, async ({ params, request }) => {
    const draft = editableDraft(params);
    if (draft instanceof Response) return draft;
    const phase = draft.phases.find((p) => p.letter === params.letter);
    if (!phase) return notFound("phase");
    const input = await parse(request, PhaseInputSchema);
    if (input instanceof Response) return input;
    return saved(
      draft,
      draft.phases.map((p) => (p === phase ? { ...p, description: input.description } : p)),
    );
  }),
  http.delete(`${versionPath}/phases/:letter`, ({ params }) => {
    const draft = editableDraft(params);
    if (draft instanceof Response) return draft;
    const phase = draft.phases.find((p) => p.letter === params.letter);
    if (!phase) return notFound("phase");
    if (phase.lines.length > 0) return refused(`Faza ${phase.letter} ma surowce. Usunąć można tylko pustą fazę.`);
    if (draft.phases.length === 1) return refused("Receptura musi mieć co najmniej jedną fazę.");
    return saved(
      draft,
      draft.phases.filter((p) => p !== phase),
    );
  }),

  // lines (FR-08, FR-09, BR-02, BR-24, FR-04)
  http.post(`${versionPath}/lines`, async ({ params, request }) => {
    const draft = editableDraft(params);
    if (draft instanceof Response) return draft;
    const input = await parse(request, LineInputSchema);
    if (input instanceof Response) return input;
    const refusal = refusalOfLine(draft.phases, input);
    if (refusal) return refusal;
    const line = { id: nextLineId(), code: input.rawMaterialCode, share: input.share, qs: input.qs };
    return saved(
      draft,
      draft.phases.map((p) => (p.letter === input.phase ? { ...p, lines: [...p.lines, line] } : p)),
    );
  }),
  http.put(`${versionPath}/lines/:id`, async ({ params, request }) => {
    const draft = editableDraft(params);
    if (draft instanceof Response) return draft;
    const from = draft.phases.find((p) => p.lines.some((l) => l.id === params.id));
    const current = from?.lines.find((l) => l.id === params.id);
    if (!from || !current) return notFound("line");
    const input = await parse(request, LineInputSchema);
    if (input instanceof Response) return input;
    const refusal = refusalOfLine(draft.phases, input, current);
    if (refusal) return refusal;
    const line = { id: current.id, code: input.rawMaterialCode, share: input.share, qs: input.qs };
    // A line that changes its phase goes to the end of the new phase (research.md R6).
    const phases = draft.phases.map((p) => {
      if (p.letter === from.letter && p.letter === input.phase) return { ...p, lines: p.lines.map((l) => (l.id === current.id ? line : l)) };
      if (p.letter === from.letter) return { ...p, lines: p.lines.filter((l) => l.id !== current.id) };
      if (p.letter === input.phase) return { ...p, lines: [...p.lines, line] };
      return p;
    });
    return saved(draft, phases);
  }),
  http.delete(`${versionPath}/lines/:id`, ({ params }) => {
    const draft = editableDraft(params);
    if (draft instanceof Response) return draft;
    if (!draft.phases.some((p) => p.lines.some((l) => l.id === params.id))) return notFound("line");
    return saved(
      draft,
      draft.phases.map((p) => ({ ...p, lines: p.lines.filter((l) => l.id !== params.id) })),
    );
  }),
  http.post(`${versionPath}/lines/:id/move`, async ({ params, request }) => {
    const draft = editableDraft(params);
    if (draft instanceof Response) return draft;
    const phase = draft.phases.find((p) => p.lines.some((l) => l.id === params.id));
    if (!phase) return notFound("line");
    const input = await parse(request, MoveInputSchema);
    if (input instanceof Response) return input;
    const index = phase.lines.findIndex((l) => l.id === params.id);
    const target = input.direction === "up" ? index - 1 : index + 1;
    if (target < 0 || target >= phase.lines.length) return refused(input.direction === "up" ? "To pierwsza linia fazy." : "To ostatnia linia fazy.");
    const lines = [...phase.lines];
    [lines[index], lines[target]] = [lines[target]!, lines[index]!];
    return saved(
      draft,
      draft.phases.map((p) => (p === phase ? { ...p, lines } : p)),
    );
  }),
];
