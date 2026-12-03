import { type Composition, CompositionSchema, type PhaseLetter } from "@/domain/composition";
import type { Formula } from "@/domain/formula";
import type { Ingredient } from "@/domain/ingredient";
import { codeNumber, type RawMaterial, type Usage } from "@/domain/raw-material";
import { SEED_COMPOSITIONS } from "./data/compositions";
import { seedFormulas } from "./data/formulas";
import { seedIngredients } from "./data/ingredients";
import { seedRawMaterials } from "./data/raw-materials";

// The data of the prototype's mock API, in memory until a reload (specs/014-formula-editor
// research.md R4): formulas with the compositions of their versions, raw materials and
// ingredients. The formula and catalogue handlers both read and change it, so the catalogue's
// "Używany w recepturach" follows the formula lines.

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
  /** Keyed by `${number}/${version}`. */
  compositions: Map<string, StoredPhase[]>;
  rawMaterials: RawMaterial[];
  ingredients: Ingredient[];
  /** The highest raw material code number ever given; a deleted code is never given again. */
  highestCode: number;
  /** The highest line number ever given. */
  highestLine: number;
}

function seed(): State {
  let highestLine = 0;
  const compositions = new Map<string, StoredPhase[]>();
  for (const [number, versions] of Object.entries(SEED_COMPOSITIONS)) {
    for (const [version, phases] of Object.entries(versions)) {
      compositions.set(
        keyOf(number, Number(version)),
        phases.map((phase) => ({
          letter: phase.letter,
          description: phase.description,
          lines: phase.lines.map(([code, share]) => ({ id: `l-${++highestLine}`, code, share: share === "q.s." ? null : share, qs: share === "q.s." })),
        })),
      );
    }
  }
  const rawMaterials = seedRawMaterials();
  return {
    formulas: seedFormulas(),
    compositions,
    rawMaterials,
    ingredients: seedIngredients(),
    highestCode: Math.max(...rawMaterials.map((r) => codeNumber(r.code))),
    highestLine,
  };
}

export const store: State = seed();

export function resetStore(): void {
  Object.assign(store, seed());
}

export function keyOf(number: string, version: number): string {
  return `${number}/${version}`;
}

/** The next line id; ids are never reused. */
export function nextLineId(): string {
  store.highestLine += 1;
  return `l-${store.highestLine}`;
}

/** A stored composition as the API answers it: each line with its raw material as it is now. */
export function compositionOf(number: string, version: number): Composition | undefined {
  const phases = store.compositions.get(keyOf(number, version));
  if (!phases) return undefined;
  return CompositionSchema.parse({
    number,
    version,
    phases: phases.map((phase) => ({
      ...phase,
      lines: phase.lines.map((line) => {
        const rawMaterial = store.rawMaterials.find((r) => r.code === line.code);
        return {
          id: line.id,
          rawMaterial: {
            code: line.code,
            tradeName: rawMaterial?.tradeName ?? line.code,
            inci: rawMaterial?.composition[0]?.inci ?? "",
            function: rawMaterial?.function ?? "",
            active: rawMaterial?.active ?? false,
          },
          share: line.share,
          qs: line.qs,
        };
      }),
    })),
  });
}

/** The formulas whose versions have a line of a raw material, newest version first (FR-04). */
export function usageOf(code: string): Usage[] {
  return store.formulas.flatMap((formula) => {
    const versions = formula.versions
      .map((v) => v.version)
      .filter((version) => store.compositions.get(keyOf(formula.number, version))?.some((phase) => phase.lines.some((line) => line.code === code)))
      .sort((a, b) => b - a);
    return versions.length > 0 ? [{ number: formula.number, name: formula.name, versions }] : [];
  });
}
