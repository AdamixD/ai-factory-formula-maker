import { HttpResponse, http } from "msw";
import { z } from "zod";
import { type VersionEvent, withLapses } from "@/domain/approval";
import { FormulaLineInputSchema, MoveInputSchema, NEW_PHASES, nextLetter, PhaseInputSchema, qsLineRefusal, twiceInPhase } from "@/domain/composition";
import { BATCH_SIZE_CODES, BatchSizeSchema, decigramsOf, thousandthsOf } from "@/domain/decimal";
import { formulaNumberTaken } from "@/domain/draft";
import { type Formula, type FormulaInput, FormulaInputSchema, type FormulaVersion, ProductTypeSchema, summaryOf, versionName, visibleVersions } from "@/domain/formula";
import { inciListOf } from "@/domain/inci";
import { mayHaveSheet, sheetOf } from "@/domain/sheet";
import { isMarketingViewer, type UserRef } from "@/domain/user";
import { nextVariant, variantSources } from "@/domain/variant";
import { scenarioResponse } from "../scenario";
import {
  changeVersion,
  checkOf,
  compositionOf,
  formulaById,
  formulasInUse,
  lineById,
  newId,
  phaseById,
  type StoredPhase,
  store,
  versionById,
  withFlags,
} from "../store";
import { authorise, forbidden, invalid, notFound, now, parse, provisional, refused } from "./http";

// Formulas, versions, variants and draft compositions of the prototype as contracts/openapi.yaml
// has them (FR-05…FR-10, FR-31, FR-27, FR-32; listFormulas, createFormula, getFormula, startVariant,
// updateFormulaVersion, getComposition, the phase and line operations, getInciList). The mock
// filters by the caller's roles as the API does: a marketing viewer (Formula.Viewer without
// Formula.Reader) receives only formulas with an approved version, without the work in progress,
// its authors or any composition (BR-19). Every change of a composition answers the whole
// composition; the compliance flag is computed on every read.

const VersionInputSchema = z.object({ productTypeCode: ProductTypeSchema });
const VariantInputSchema = z.object({ sourceFormulaVersionId: z.uuid() });

const ref = (user: UserRef): UserRef => ({ id: user.id, userName: user.userName });

/** A new formula with its first draft v1 A of `author` and phases A, B and C: by "Nowa receptura" (FR-06) or as a copy (FR-22). */
export function addFormula(input: FormulaInput, author: UserRef, copy?: { copiedFrom: Formula["copiedFrom"]; event: VersionEvent; phases: StoredPhase[] }): Formula {
  const stamp = now();
  const version: FormulaVersion = {
    id: newId(),
    versionSeqNum: 1,
    variantLetterCode: "A",
    versionStatusCode: "draft",
    productTypeCode: input.productTypeCode,
    author: ref(author),
    auditCreateTs: stamp,
    lastChangeTs: stamp,
    approvedBy: null,
    approvalTs: null,
    discardedBy: null,
    discardTs: null,
    sourceFormulaVersionId: null,
    notCompliantFlag: false,
    editors: [ref(author)],
    deviations: [],
    acknowledgements: [],
    history: copy ? [copy.event] : [],
  };
  const formula: Formula = { id: newId(), formulaNum: input.formulaNum, formulaName: input.formulaName, formulaStatusCode: "in_use", copiedFrom: copy?.copiedFrom ?? null, versions: [version] };
  store.formulas = [...store.formulas, formula];
  store.compositions.set(
    version.id,
    copy?.phases ?? NEW_PHASES.map((phase) => ({ id: newId(), ...phase, lines: [] })),
  );
  return formula;
}

/** A copy of stored phases with new ids for the phases and lines. */
export const copiedPhases = (phases: readonly StoredPhase[]): StoredPhase[] =>
  phases.map((phase) => ({ ...phase, id: newId(), lines: phase.lines.map((line) => ({ ...line, id: newId() })) }));

/** The refusal of a number a formula holds, a discarded one included (BR-12; vector `formula-number-unique`). */
export const numberRefusal = (formulaNum: string): Response | null =>
  formulaNumberTaken(formulaNum, store.formulas) ? refused("formula-number-taken", `The number ${formulaNum} is taken; a discarded formula keeps its number.`) : null;

/** The editors of a version with `user` added: who changes the composition or the product type edits it (BR-09). */
export function withEditor(version: FormulaVersion, user: UserRef): FormulaVersion {
  return version.editors.some((e) => e.id === user.id) ? version : { ...version, editors: [...version.editors, ref(user)] };
}

interface Draft {
  formula: Formula;
  version: FormulaVersion;
  phases: StoredPhase[];
  user: UserRef;
}

/** The draft whose composition the caller may change, or the refusal: only its author changes it (403), only while it is a draft (409). */
function editableDraft(versionId: string | undefined): Draft | Response {
  const user = authorise("Formula.Author");
  if (user instanceof Response) return user;
  const found = versionId ? versionById(versionId) : undefined;
  const phases = found ? store.compositions.get(found.version.id) : undefined;
  if (!found || !phases) return notFound("formula version");
  if (found.version.author.id !== user.id) return forbidden("Only the draft's author changes it; another author takes it over.");
  if (found.version.versionStatusCode !== "draft") return refused("version-not-draft", "The version is not a draft.");
  return { ...found, phases, user };
}

/** Stores the changed phases, stamps the version's last change and answers the composition. */
function saved({ formula, version, user }: Draft, phases: StoredPhase[], status = 200): Response {
  store.compositions.set(version.id, phases);
  changeVersion(formula.id, version.id, (v) => {
    // An accepted deviation lapses for good when the change raises its ingredient's total.
    const checks = checkOf(v);
    const deviations = withLapses(v.deviations, (ingredientId) => {
      const check = checks.find((c) => c.ingredientId === ingredientId);
      return check ? thousandthsOf(check.ingredientTotalSharePct) : undefined;
    });
    return withEditor({ ...v, lastChangeTs: now(), deviations }, user);
  });
  const changed = versionById(version.id);
  return HttpResponse.json(changed ? compositionOf(changed.version) : undefined, { status });
}

/** Checks a line for its phase against FR-04, BR-02 and BR-24; undefined when it may be saved. */
function refusalOfLine(phases: StoredPhase[], input: z.infer<typeof FormulaLineInputSchema>, current?: { id: string; rawMaterialId: string }): Response | undefined {
  const rawMaterial = store.rawMaterials.find((r) => r.id === input.rawMaterialId);
  if (!rawMaterial) return refused("raw-material-unknown", "The catalogue does not hold the raw material.");
  const target = phases.find((p) => p.phaseLetterCode === input.phaseLetterCode);
  if (!target) return refused("phase-unknown", "The version has no such phase.");
  if (rawMaterial.rawMaterialStatusCode === "inactive" && current?.rawMaterialId !== rawMaterial.id) {
    return refused("raw-material-inactive", "An inactive raw material is not added to a composition.");
  }
  const others = phases.flatMap((p) => p.lines.filter((l) => l.id !== current?.id).map((l) => ({ ...l, phaseLetterCode: p.phaseLetterCode })));
  if (twiceInPhase([...others, input])) return refused("raw-material-twice-in-phase", "The raw material is in the phase already.");
  const inciOf = (id: string) => store.rawMaterials.find((r) => r.id === id)?.composition[0]?.inciName ?? "";
  const qs = qsLineRefusal([...others, input].map((line) => ({ inciName: inciOf(line.rawMaterialId), qsFlag: line.qsFlag })));
  if (qs) return refused(qs, qs === "qs-line-second" ? "A version has one q.s. line." : "Only water (Aqua) may be q.s.");
  return undefined;
}

export const formulaHandlers = [
  http.get("/v1/formulas", async () => {
    const scenario = await scenarioResponse("formulas", []);
    if (scenario) return scenario;
    const user = authorise("Formula.Viewer");
    if (user instanceof Response) return user;
    const withWork = !isMarketingViewer(user);
    const rows = formulasInUse()
      .map((formula) => summaryOf(withFlags(formula), { withWork }))
      .filter((row) => withWork || row.current !== null);
    return HttpResponse.json(rows);
  }),
  http.post("/v1/formulas", async ({ request }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const input = await parse(request, FormulaInputSchema);
    if (input instanceof Response) return input;
    const taken = numberRefusal(input.formulaNum);
    if (taken) return taken;
    return HttpResponse.json(withFlags(addFormula(input, user)), { status: 201 });
  }),
  http.get("/v1/formulas/:formulaId", async ({ params }) => {
    const scenario = await scenarioResponse("formula", {});
    if (scenario) return scenario;
    const user = authorise("Formula.Viewer");
    if (user instanceof Response) return user;
    const found = formulaById(String(params.formulaId));
    const formula = found ? withFlags(found) : undefined;
    const versions = formula ? visibleVersions(formula, { withWork: !isMarketingViewer(user) }) : [];
    if (!formula || versions.length === 0) return notFound("formula");
    return HttpResponse.json({ ...formula, versions });
  }),
  // a variant of the next version (FR-32)
  http.post("/v1/formulas/:formulaId/variants", async ({ params, request }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const formula = formulaById(String(params.formulaId));
    if (!formula) return notFound("formula");
    const input = await parse(request, VariantInputSchema);
    if (input instanceof Response) return input;
    const source = variantSources(formula).find((v) => v.id === input.sourceFormulaVersionId);
    if (!source) return refused("variant-source-invalid", "A variant starts from the version in force, otherwise from an open variant.");
    const next = nextVariant(formula);
    if ("refusal" in next) return refused(next.refusal, "The version has variants A–Z.");
    const stamp = now();
    const variant: FormulaVersion = {
      id: newId(),
      versionSeqNum: next.versionSeqNum,
      variantLetterCode: next.variantLetterCode,
      versionStatusCode: "draft",
      productTypeCode: source.productTypeCode,
      author: ref(user),
      auditCreateTs: stamp,
      lastChangeTs: stamp,
      approvedBy: null,
      approvalTs: null,
      discardedBy: null,
      discardTs: null,
      sourceFormulaVersionId: source.id,
      notCompliantFlag: false,
      editors: [ref(user)],
      // Deviations stay with their variant.
      deviations: [],
      acknowledgements: [],
      history: [
        {
          versionEventTypeCode: "created",
          performedBy: ref(user),
          eventTs: stamp,
          relatedFormulaVersion: { id: source.id, formulaNum: formula.formulaNum, versionName: versionName(source) },
        },
      ],
    };
    store.compositions.set(variant.id, copiedPhases(store.compositions.get(source.id) ?? []));
    store.formulas = store.formulas.map((f) => (f.id === formula.id ? { ...f, versions: [variant, ...f.versions] } : f));
    return HttpResponse.json(variant, { status: 201 });
  }),
  http.patch("/v1/formula-versions/:formulaVersionId", async ({ params, request }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const found = versionById(String(params.formulaVersionId));
    if (!found) return notFound("formula version");
    if (found.version.author.id !== user.id) return forbidden("Only the draft's author changes it; another author takes it over.");
    if (found.version.versionStatusCode !== "draft") return refused("version-not-draft", "The version is not a draft.");
    const input = await parse(request, VersionInputSchema);
    if (input instanceof Response) return input;
    if (input.productTypeCode === found.version.productTypeCode) return HttpResponse.json(found.version);
    return HttpResponse.json(changeVersion(found.formula.id, found.version.id, (v) => withEditor({ ...v, productTypeCode: input.productTypeCode, lastChangeTs: now() }, user)));
  }),
  // The INCI list of an approved version for every viewer, a marketing viewer included: names only, never shares (FR-31, BR-19).
  http.get("/v1/formula-versions/:formulaVersionId/inci-list", async ({ params }) => {
    const scenario = await scenarioResponse("inci", {});
    if (scenario) return scenario;
    const user = authorise("Formula.Viewer");
    if (user instanceof Response) return user;
    const found = versionById(String(params.formulaVersionId));
    if (!found) return notFound("formula version");
    if (!mayHaveSheet(found.version)) return provisional("version-not-approved", "The version was never approved.");
    const composition = compositionOf(found.version);
    if (!composition) return notFound("formula version");
    const lines = composition.phases.flatMap((p) => p.lines.map((l) => ({ inciName: l.rawMaterial.inciName, lineSharePct: l.lineSharePct, qsFlag: l.qsFlag })));
    return HttpResponse.json({ formulaVersionId: found.version.id, inciNames: inciListOf(lines) });
  }),
  // The formula sheet of an approved or superseded version for a batch size, the data report-service gets (FR-17, FR-38, BR-20).
  http.get("/v1/formula-versions/:formulaVersionId/formula-sheet", async ({ params, request }) => {
    const scenario = await scenarioResponse("sheet", {});
    if (scenario) return scenario;
    const user = authorise("Formula.Reader");
    if (user instanceof Response) return user;
    const found = versionById(String(params.formulaVersionId));
    if (!found) return notFound("formula version");
    const size = BatchSizeSchema.safeParse(new URL(request.url).searchParams.get("batchSizeGramQty") ?? undefined);
    if (!size.success) {
      const issue = size.error.issues[0];
      const own: unknown = issue?.code === "custom" ? issue.params?.code : undefined;
      return invalid({ pointer: "/batchSizeGramQty", code: typeof own === "string" ? own : BATCH_SIZE_CODES.invalid_format, detail: issue?.message ?? "Invalid batch size." });
    }
    const composition = compositionOf(found.version);
    const sheet = composition ? sheetOf(withFlags(found.formula), found.version, composition, decigramsOf(size.data)) : null;
    return sheet ? HttpResponse.json(sheet) : provisional("version-not-approved", "The version was never approved.");
  }),
  http.get("/v1/formula-versions/:formulaVersionId/composition", async ({ params }) => {
    const scenario = await scenarioResponse("composition", {});
    if (scenario) return scenario;
    const user = authorise("Formula.Reader");
    if (user instanceof Response) return user;
    const found = versionById(String(params.formulaVersionId));
    const composition = found ? compositionOf(found.version) : undefined;
    return composition ? HttpResponse.json(composition) : notFound("formula version");
  }),

  // phases (FR-07, BR-13)
  http.post("/v1/formula-versions/:formulaVersionId/phases", async ({ params, request }) => {
    const draft = editableDraft(String(params.formulaVersionId));
    if (draft instanceof Response) return draft;
    const input = await parse(request, PhaseInputSchema);
    if (input instanceof Response) return input;
    const letter = nextLetter(draft.phases.map((p) => p.phaseLetterCode));
    if (!letter) return refused("phase-limit-reached", "The version has phases A–E.");
    const phases = [...draft.phases, { id: newId(), phaseLetterCode: letter, phaseDesc: input.phaseDesc, lines: [] }].sort((a, b) =>
      a.phaseLetterCode.localeCompare(b.phaseLetterCode),
    );
    return saved(draft, phases, 201);
  }),
  http.patch("/v1/phases/:phaseId", async ({ params, request }) => {
    const found = phaseById(String(params.phaseId));
    if (!found) return notFound("phase");
    const draft = editableDraft(found.versionId);
    if (draft instanceof Response) return draft;
    const input = await parse(request, PhaseInputSchema);
    if (input instanceof Response) return input;
    return saved(
      draft,
      draft.phases.map((p) => (p.id === found.phase.id ? { ...p, phaseDesc: input.phaseDesc } : p)),
    );
  }),
  http.delete("/v1/phases/:phaseId", ({ params }) => {
    const found = phaseById(String(params.phaseId));
    if (!found) return notFound("phase");
    const draft = editableDraft(found.versionId);
    if (draft instanceof Response) return draft;
    if (found.phase.lines.length > 0) return refused("phase-not-empty", "Only an empty phase is deleted.");
    if (draft.phases.length === 1) return refused("phase-last", "A version keeps at least one phase.");
    return saved(
      draft,
      draft.phases.filter((p) => p.id !== found.phase.id),
    );
  }),

  // lines (FR-08, FR-09, BR-02, BR-24, FR-04)
  http.post("/v1/formula-versions/:formulaVersionId/formula-lines", async ({ params, request }) => {
    const draft = editableDraft(String(params.formulaVersionId));
    if (draft instanceof Response) return draft;
    const input = await parse(request, FormulaLineInputSchema);
    if (input instanceof Response) return input;
    const refusal = refusalOfLine(draft.phases, input);
    if (refusal) return refusal;
    const line = { id: newId(), rawMaterialId: input.rawMaterialId, lineSharePct: input.lineSharePct, qsFlag: input.qsFlag };
    return saved(
      draft,
      draft.phases.map((p) => (p.phaseLetterCode === input.phaseLetterCode ? { ...p, lines: [...p.lines, line] } : p)),
      201,
    );
  }),
  http.put("/v1/formula-lines/:formulaLineId", async ({ params, request }) => {
    const found = lineById(String(params.formulaLineId));
    if (!found) return notFound("formula line");
    const draft = editableDraft(found.versionId);
    if (draft instanceof Response) return draft;
    const input = await parse(request, FormulaLineInputSchema);
    if (input instanceof Response) return input;
    const refusal = refusalOfLine(draft.phases, input, found.line);
    if (refusal) return refusal;
    const line = { id: found.line.id, rawMaterialId: input.rawMaterialId, lineSharePct: input.lineSharePct, qsFlag: input.qsFlag };
    // A line moved to another phase goes to its end.
    const phases = draft.phases.map((p) => {
      if (p.id === found.phase.id && p.phaseLetterCode === input.phaseLetterCode) return { ...p, lines: p.lines.map((l) => (l.id === line.id ? line : l)) };
      if (p.id === found.phase.id) return { ...p, lines: p.lines.filter((l) => l.id !== line.id) };
      if (p.phaseLetterCode === input.phaseLetterCode) return { ...p, lines: [...p.lines, line] };
      return p;
    });
    return saved(draft, phases);
  }),
  http.delete("/v1/formula-lines/:formulaLineId", ({ params }) => {
    const found = lineById(String(params.formulaLineId));
    if (!found) return notFound("formula line");
    const draft = editableDraft(found.versionId);
    if (draft instanceof Response) return draft;
    return saved(
      draft,
      draft.phases.map((p) => ({ ...p, lines: p.lines.filter((l) => l.id !== found.line.id) })),
    );
  }),
  http.post("/v1/formula-lines/:formulaLineId/move", async ({ params, request }) => {
    const found = lineById(String(params.formulaLineId));
    if (!found) return notFound("formula line");
    const draft = editableDraft(found.versionId);
    if (draft instanceof Response) return draft;
    const input = await parse(request, MoveInputSchema);
    if (input instanceof Response) return input;
    const phase = draft.phases.find((p) => p.id === found.phase.id)!;
    const index = phase.lines.findIndex((l) => l.id === found.line.id);
    const target = input.direction === "up" ? index - 1 : index + 1;
    // Moving the first line up or the last line down changes nothing.
    if (target < 0 || target >= phase.lines.length) return HttpResponse.json(compositionOf(draft.version));
    const lines = [...phase.lines];
    [lines[index], lines[target]] = [lines[target]!, lines[index]!];
    return saved(
      draft,
      draft.phases.map((p) => (p.id === phase.id ? { ...p, lines } : p)),
    );
  }),
];

