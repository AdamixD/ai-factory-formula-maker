import { type Composition, CompositionSchema, type PhaseLetter, sumOf, totalOf } from "@/domain/composition";
import { percentOf } from "@/domain/decimal";
import { type Formula, type FormulaVersion, mayHaveSheet, versionName } from "@/domain/formula";
import { type AppliedLimit, effectiveLimit, type IngredientCheck, type IngredientRawMaterialSchema } from "@/domain/ingredient";
import { type CheckedIngredient, checkLimits, type ComplianceIssue, complianceIssues } from "@/domain/limit-check";
import { codeNumber, type RawMaterialUsage } from "@/domain/raw-material";
import type { z } from "zod";
import { EARLIER_APPLIED_LIMITS } from "./data/applied-limits";
import { SEED_COMPOSITIONS } from "./data/compositions";
import { seedFormulas } from "./data/formulas";
import { rawMaterialId, sampleId, versionId } from "./data/ids";
import { type StoredIngredient, seedIngredients } from "./data/ingredients";
import { type StoredRawMaterial, seedRawMaterials } from "./data/raw-materials";

// The data of the prototype's mock API, in memory until a reload: formulas with the compositions
// of their versions, raw materials and ingredients, each by the public identifier the contract
// gives it (`id`). The formula and catalogue handlers both read and change it, so the catalogue's
// "Używany w recepturach" follows the formula lines. Approved and superseded versions keep the
// limits applied at their approval; the compliance flag is computed from them on every read
// (specs/017-limit-check research R4).

export interface StoredLine {
  id: string;
  rawMaterialId: string;
  /** Null exactly when the line is q.s. */
  lineSharePct: string | null;
  qsFlag: boolean;
}
export interface StoredPhase {
  id: string;
  phaseLetterCode: PhaseLetter;
  phaseDesc: string;
  lines: StoredLine[];
}

interface State {
  /** Every formula, the discarded ones too: their numbers are never used again (BR-12, BR-26). */
  formulas: Formula[];
  /** By version id; a discarded version keeps none. */
  compositions: Map<string, StoredPhase[]>;
  rawMaterials: StoredRawMaterial[];
  ingredients: StoredIngredient[];
  /** By version id: the applied limits of approved and superseded versions (BR-16). */
  appliedLimits: Map<string, AppliedLimit[]>;
  /** The highest raw material code number ever given; a deleted code is never given again. */
  highestCode: number;
}

function seed(): State {
  let phases = 0;
  let lines = 0;
  const compositions = new Map<string, StoredPhase[]>();
  for (const [formulaNum, versions] of Object.entries(SEED_COMPOSITIONS)) {
    for (const [key, seeded] of Object.entries(versions)) {
      compositions.set(
        versionId(formulaNum as Parameters<typeof versionId>[0], key),
        seeded.map((phase) => ({
          id: sampleId("phase", ++phases),
          phaseLetterCode: phase.letter,
          phaseDesc: phase.description,
          lines: phase.lines.map(([code, share]) => ({
            id: sampleId("line", ++lines),
            rawMaterialId: rawMaterialId(code),
            lineSharePct: share === "q.s." ? null : share,
            qsFlag: share === "q.s.",
          })),
        })),
      );
    }
  }
  const rawMaterials = seedRawMaterials();
  const state: State = {
    formulas: seedFormulas(),
    compositions,
    rawMaterials,
    ingredients: seedIngredients(),
    appliedLimits: new Map(),
    highestCode: Math.max(...rawMaterials.map((r) => codeNumber(r.rawMaterialCode))),
  };
  // Approved at the dictionary's current limits, except the invented history of ./data/applied-limits.ts.
  for (const formula of state.formulas) {
    for (const version of formula.versions.filter(mayHaveSheet)) {
      const earlier = EARLIER_APPLIED_LIMITS[version.id] ?? [];
      const applied = appliedLimitsOf(state, version).map((a) => earlier.find((e) => e.ingredientId === a.ingredientId) ?? a);
      state.appliedLimits.set(version.id, applied);
    }
  }
  return state;
}

export const store: State = seed();

export function resetStore(): void {
  Object.assign(store, seed());
}

/** A new public identifier. */
export const newId = (): string => crypto.randomUUID();

/** The formulas in use, without the discarded ones (BR-26). */
export const formulasInUse = (): Formula[] => store.formulas.filter((f) => f.formulaStatusCode === "in_use");

/** A formula in use by its id. */
export const formulaById = (id: string): Formula | undefined => formulasInUse().find((f) => f.id === id);

/** A version of a formula in use by its id, with its formula. */
export function versionById(id: string): { formula: Formula; version: FormulaVersion } | undefined {
  for (const formula of formulasInUse()) {
    const version = formula.versions.find((v) => v.id === id);
    if (version) return { formula, version };
  }
  return undefined;
}

/** The phase of a stored composition by its id, with its version's id. */
export function phaseById(id: string): { versionId: string; phase: StoredPhase } | undefined {
  for (const [versionId, phases] of store.compositions) {
    const phase = phases.find((p) => p.id === id);
    if (phase) return { versionId, phase };
  }
  return undefined;
}

/** The line of a stored composition by its id, with its version's id and phase. */
export function lineById(id: string): { versionId: string; phase: StoredPhase; line: StoredLine } | undefined {
  for (const [versionId, phases] of store.compositions) {
    for (const phase of phases) {
      const line = phase.lines.find((l) => l.id === id);
      if (line) return { versionId, phase, line };
    }
  }
  return undefined;
}

type Catalogue = Pick<State, "rawMaterials" | "ingredients">;

/** The raw material of a formula line; a used raw material can never be deleted, so none is missing. */
function catalogued(catalogue: Catalogue, id: string): StoredRawMaterial {
  const rawMaterial = catalogue.rawMaterials.find((r) => r.id === id);
  if (!rawMaterial) throw new Error(`The raw material ${id} of a formula line is not in the catalogue`);
  return rawMaterial;
}

/** The INCI name of a raw material's one ingredient (BR-15). */
const inciOf = (rawMaterial: StoredRawMaterial) => rawMaterial.composition[0]?.inciName ?? "";

/** The lines of stored phases with their raw materials' INCI names. */
function linesWithInci(catalogue: Catalogue, phases: readonly StoredPhase[]) {
  return phases.flatMap((p) => p.lines).map((line) => ({ ...line, inciName: inciOf(catalogued(catalogue, line.rawMaterialId)) }));
}

/** The ingredients of stored lines, each once, with the dictionary's limits as they are now. */
function ingredientsOfLines(catalogue: Catalogue, phases: readonly StoredPhase[]): CheckedIngredient[] {
  const found = new Map<string, CheckedIngredient>();
  for (const line of phases.flatMap((p) => p.lines)) {
    const id = catalogued(catalogue, line.rawMaterialId).composition[0]?.ingredientId;
    const ingredient = catalogue.ingredients.find((i) => i.id === id);
    if (ingredient && !found.has(ingredient.id)) found.set(ingredient.id, ingredient);
  }
  return [...found.values()];
}

/** The limit check of stored phases for a product type, with the dictionary given (FR-10). */
function checksOf(catalogue: Catalogue, phases: readonly StoredPhase[], productType: FormulaVersion["productTypeCode"]): IngredientCheck[] {
  return checkLimits(linesWithInci(catalogue, phases), ingredientsOfLines(catalogue, phases), productType);
}

/** The effective limit of each ingredient of a stored version now, recorded when it is approved (BR-16). */
function appliedLimitsOf(state: Pick<State, "compositions"> & Catalogue, version: FormulaVersion): AppliedLimit[] {
  const phases = state.compositions.get(version.id) ?? [];
  return ingredientsOfLines(state, phases).map((i) => ({ ingredientId: i.id, inciName: i.inciName, limit: effectiveLimit(i.limits, version.productTypeCode) }));
}

export const appliedLimitsNow = (version: FormulaVersion): AppliedLimit[] => appliedLimitsOf(store, version);

/** A stored composition as the API answers it: each line with its raw material as it is now, the q.s. share computed, the total and the limit check. */
export function compositionOf(version: FormulaVersion): Composition | undefined {
  const phases = store.compositions.get(version.id);
  if (!phases) return undefined;
  const qs = sumOf(phases.flatMap((p) => p.lines)).qs;
  return CompositionSchema.parse({
    formulaVersionId: version.id,
    phases: phases.map((phase) => ({
      ...phase,
      lines: phase.lines.map((line) => {
        const rawMaterial = catalogued(store, line.rawMaterialId);
        return {
          id: line.id,
          rawMaterial: {
            id: rawMaterial.id,
            rawMaterialCode: rawMaterial.rawMaterialCode,
            tradeName: rawMaterial.tradeName,
            inciName: inciOf(rawMaterial),
            functionDesc: rawMaterial.functionDesc,
            rawMaterialStatusCode: rawMaterial.rawMaterialStatusCode,
          },
          lineSharePct: line.qsFlag ? (qs === null ? null : percentOf(qs)) : line.lineSharePct,
          qsFlag: line.qsFlag,
        };
      }),
    })),
    total: totalOf({ phases }),
    checks: checksOf(store, phases, version.productTypeCode),
    appliedLimits: store.appliedLimits.get(version.id) ?? null,
  });
}

/** The limit check of a stored version for its product type, with the dictionary given (FR-10). */
export function checkOf(version: FormulaVersion, ingredients: readonly StoredIngredient[] = store.ingredients): IngredientCheck[] {
  const phases = store.compositions.get(version.id) ?? [];
  return checksOf({ rawMaterials: store.rawMaterials, ingredients: [...ingredients] }, phases, version.productTypeCode);
}

/** The ingredients for which the version in force exceeds a limit lowered since its approval (FR-37, BR-16). */
export function issuesOf(version: FormulaVersion, ingredients: readonly StoredIngredient[] = store.ingredients): ComplianceIssue[] {
  if (version.versionStatusCode !== "approved") return [];
  return complianceIssues(checkOf(version, ingredients), store.appliedLimits.get(version.id) ?? []);
}

/** A formula as the API answers it: the compliance flag computed now, never stored. */
export function withFlags(formula: Formula): Formula {
  return { ...formula, versions: formula.versions.map((v) => ({ ...v, notCompliantFlag: issuesOf(v).length > 0 })) };
}

/** The formulas whose versions have a line of a raw material, with the version names newest first (FR-04). */
export function usageOf(rawMaterialId: string): RawMaterialUsage[] {
  return formulasInUse().flatMap((formula) => {
    const versionNames = formula.versions
      .filter((v) => store.compositions.get(v.id)?.some((phase) => phase.lines.some((line) => line.rawMaterialId === rawMaterialId)))
      .sort((a, b) => b.versionSeqNum - a.versionSeqNum || (a.variantLetterCode ?? "").localeCompare(b.variantLetterCode ?? ""))
      .map(versionName);
    return versionNames.length > 0 ? [{ formulaId: formula.id, formulaNum: formula.formulaNum, formulaName: formula.formulaName, versionNames }] : [];
  });
}

/** The raw materials that consist of an ingredient (contract IngredientRawMaterial). */
export function rawMaterialsOf(ingredientId: string): Array<z.infer<typeof IngredientRawMaterialSchema>> {
  return store.rawMaterials
    .filter((r) => r.composition.some((c) => c.ingredientId === ingredientId))
    .map(({ id, rawMaterialCode, tradeName, rawMaterialStatusCode }) => ({ id, rawMaterialCode, tradeName, rawMaterialStatusCode }));
}

/** Replaces the versions of a formula through `change` and answers the formula with its flags. */
export function changeVersions(formulaId: string, change: (versions: FormulaVersion[]) => FormulaVersion[]): Formula | undefined {
  store.formulas = store.formulas.map((f) => (f.id === formulaId ? { ...f, versions: change(f.versions) } : f));
  const formula = store.formulas.find((f) => f.id === formulaId);
  return formula ? withFlags(formula) : undefined;
}

/** Replaces one version of a formula and answers it with its compliance flag. */
export function changeVersion(formulaId: string, id: string, change: (version: FormulaVersion) => FormulaVersion): FormulaVersion | undefined {
  return changeVersions(formulaId, (versions) => versions.map((v) => (v.id === id ? change(v) : v)))?.versions.find((v) => v.id === id);
}
