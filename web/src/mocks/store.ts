import { type Composition, CompositionSchema, type PhaseLetter } from "@/domain/composition";
import { type Formula, type FormulaVersion, versionKey, versionName } from "@/domain/formula";
import { type AppliedLimit, type CheckedIngredient, effectiveLimit, type Ingredient } from "@/domain/ingredient";
import { checkLimits, type ComplianceIssue, complianceIssues, type IngredientCheck } from "@/domain/limit-check";
import type { Reservation } from "@/domain/draft";
import { codeNumber, type RawMaterial, type Usage } from "@/domain/raw-material";
import { EARLIER_APPLIED_LIMITS } from "./data/applied-limits";
import { SEED_COMPOSITIONS } from "./data/compositions";
import { seedFormulas } from "./data/formulas";
import { seedIngredients } from "./data/ingredients";
import { seedRawMaterials } from "./data/raw-materials";

// The data of the prototype's mock API, in memory until a reload (specs/014-formula-editor
// research.md R4): formulas with the compositions of their versions, raw materials and
// ingredients. The formula and catalogue handlers both read and change it, so the catalogue's
// "Używany w recepturach" follows the formula lines. Approved and superseded versions keep the
// limits applied at their approval; the compliance flag is computed from them on every read
// (specs/017-limit-check research R4).

export interface StoredLine {
  id: string;
  code: string;
  /** Null exactly when the line is q.s. */
  share: number | null;
  qs: boolean;
}
export interface StoredPhase {
  letter: PhaseLetter;
  description: string;
  lines: StoredLine[];
}

interface State {
  formulas: Formula[];
  /** Keyed by `${number}/${key}`, the version key such as "3A" (specs/029-parallel-variants research R1). */
  compositions: Map<string, StoredPhase[]>;
  rawMaterials: RawMaterial[];
  ingredients: Ingredient[];
  /** Keyed by `${number}/${key}`: the applied limits of approved and superseded versions (BR-16). */
  appliedLimits: Map<string, AppliedLimit[]>;
  /** The highest raw material code number ever given; a deleted code is never given again. */
  highestCode: number;
  /** The highest line number ever given. */
  highestLine: number;
  /**
   * Discarded formulas by number: who discarded them and when, and their record (versions and
   * history, without compositions); the number is never used again (BR-12, BR-26;
   * specs/034-copy-take-over-discard research R2).
   */
  reservedNumbers: Map<string, Reservation & { formula: Formula }>;
}

function seed(): State {
  let highestLine = 0;
  const compositions = new Map<string, StoredPhase[]>();
  for (const [number, versions] of Object.entries(SEED_COMPOSITIONS)) {
    for (const [version, phases] of Object.entries(versions)) {
      compositions.set(
        keyOf(number, version),
        phases.map((phase) => ({
          letter: phase.letter,
          description: phase.description,
          lines: phase.lines.map(([code, share]) => ({ id: `l-${++highestLine}`, code, share: share === "q.s." ? null : share, qs: share === "q.s." })),
        })),
      );
    }
  }
  const rawMaterials = seedRawMaterials();
  const formulas = seedFormulas();
  const ingredients = seedIngredients();
  const state = { formulas, compositions, rawMaterials, ingredients, appliedLimits: new Map<string, AppliedLimit[]>() };
  // Approved at the dictionary's current limits, except the invented history of ./data/applied-limits.ts.
  for (const formula of formulas) {
    for (const version of formula.versions.filter((v) => v.state === "approved" || v.state === "superseded")) {
      const key = keyOf(formula.number, versionKey(version));
      const earlier = EARLIER_APPLIED_LIMITS[key] ?? [];
      const applied = ingredientsOfLines(state, compositions.get(key) ?? []).map((ingredient) => ({
        inci: ingredient.inci,
        limit: earlier.find((e) => e.inci === ingredient.inci)?.limit ?? effectiveLimit(ingredient.limits, version.productType),
      }));
      state.appliedLimits.set(key, applied);
    }
  }
  return {
    ...state,
    highestCode: Math.max(...rawMaterials.map((r) => codeNumber(r.code))),
    highestLine,
    reservedNumbers: new Map<string, Reservation & { formula: Formula }>(),
  };
}

export const store: State = seed();

export function resetStore(): void {
  Object.assign(store, seed());
}

/** The store key of a version: the formula number and the version key ("KN-07/3A"). */
export function keyOf(number: string, version: string): string {
  return `${number}/${version}`;
}

/** The next line id; ids are never reused. */
export function nextLineId(): string {
  store.highestLine += 1;
  return `l-${store.highestLine}`;
}

type Catalogue = Pick<State, "rawMaterials" | "ingredients">;

/** The ingredients of stored lines, each once, with the dictionary's limits as they are now. */
function ingredientsOfLines(catalogue: Catalogue, phases: readonly StoredPhase[]): CheckedIngredient[] {
  const found = new Map<string, CheckedIngredient>();
  for (const line of phases.flatMap((p) => p.lines)) {
    const ingredientId = catalogue.rawMaterials.find((r) => r.code === line.code)?.composition[0]?.ingredientId;
    const ingredient = catalogue.ingredients.find((i) => i.id === ingredientId);
    if (ingredient && !found.has(ingredient.id)) {
      found.set(ingredient.id, {
        id: ingredient.id,
        inci: ingredient.inci,
        limits: ingredient.limits.map(({ kind, productType, form }) => ({ kind, productType, form })),
      });
    }
  }
  return [...found.values()];
}

/** The raw material of a formula line; a used raw material can never be deleted (US-02), so none is missing. */
function catalogued(code: string): RawMaterial {
  const rawMaterial = store.rawMaterials.find((r) => r.code === code);
  if (!rawMaterial) throw new Error(`The raw material ${code} of a formula line is not in the catalogue`);
  return rawMaterial;
}

/** A stored composition as the API answers it: each line with its raw material as it is now. */
export function compositionOf(number: string, version: string): Composition | undefined {
  const phases = store.compositions.get(keyOf(number, version));
  if (!phases) return undefined;
  return CompositionSchema.parse({
    number,
    version,
    ingredients: ingredientsOfLines(store, phases),
    appliedLimits: store.appliedLimits.get(keyOf(number, version)) ?? null,
    phases: phases.map((phase) => ({
      ...phase,
      lines: phase.lines.map((line) => {
        const rawMaterial = catalogued(line.code);
        return {
          id: line.id,
          rawMaterial: {
            code: line.code,
            tradeName: rawMaterial.tradeName,
            inci: rawMaterial.composition[0]?.inci ?? "",
            function: rawMaterial.function,
            active: rawMaterial.active,
          },
          share: line.share,
          qs: line.qs,
        };
      }),
    })),
  });
}

/** The formulas whose versions have a line of a raw material, by version name, newest first (FR-04; specs/029-parallel-variants research R9). */
export function usageOf(code: string): Usage[] {
  return store.formulas.flatMap((formula) => {
    const versions = formula.versions
      .filter((v) => store.compositions.get(keyOf(formula.number, versionKey(v)))?.some((phase) => phase.lines.some((line) => line.code === code)))
      .sort((a, b) => b.version - a.version || (a.letter ?? "").localeCompare(b.letter ?? ""))
      .map(versionName);
    return versions.length > 0 ? [{ number: formula.number, name: formula.name, versions }] : [];
  });
}

/** The limit check of a stored version for its product type, with the dictionary given (FR-10). */
export function checkOf(number: string, version: FormulaVersion, ingredients: readonly Ingredient[] = store.ingredients): IngredientCheck[] {
  const composition = compositionOf(number, versionKey(version));
  if (!composition) return [];
  const stored = store.compositions.get(keyOf(number, versionKey(version))) ?? [];
  return checkLimits(composition.phases, ingredientsOfLines({ rawMaterials: store.rawMaterials, ingredients: [...ingredients] }, stored), version.productType);
}

/** The ingredients for which the approved version exceeds a limit lowered since its approval (FR-25, BR-16). */
export function issuesOf(number: string, version: FormulaVersion, ingredients: readonly Ingredient[] = store.ingredients): ComplianceIssue[] {
  if (version.state !== "approved") return [];
  const applied = store.appliedLimits.get(keyOf(number, versionKey(version))) ?? [];
  return complianceIssues(checkOf(number, version, ingredients), applied);
}

export const isNotCompliant = (number: string, version: FormulaVersion) => issuesOf(number, version).length > 0;

/** A formula as the API answers it: the compliance flag computed now, never stored (research R4). */
export function withFlags(formula: Formula): Formula {
  return { ...formula, versions: formula.versions.map((v) => ({ ...v, notCompliant: isNotCompliant(formula.number, v) })) };
}

/** The effective limit of each ingredient of a stored version now, recorded when it is approved (BR-16). */
export function appliedLimitsNow(number: string, version: FormulaVersion): AppliedLimit[] {
  const phases = store.compositions.get(keyOf(number, versionKey(version))) ?? [];
  return ingredientsOfLines(store, phases).map((ingredient) => ({ inci: ingredient.inci, limit: effectiveLimit(ingredient.limits, version.productType) }));
}

/** Replaces the versions of a formula through `change` and answers the formula with its flags. */
export function changeVersions(number: string, change: (versions: FormulaVersion[]) => FormulaVersion[]): Formula | undefined {
  store.formulas = store.formulas.map((f) => (f.number === number ? { ...f, versions: change(f.versions) } : f));
  const formula = store.formulas.find((f) => f.number === number);
  return formula ? withFlags(formula) : undefined;
}
