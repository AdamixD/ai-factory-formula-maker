import type { Composition } from "@/domain/composition";
import type { Formula, FormulaVersion } from "@/domain/formula";
import { FORMULA_NUMBERS, formulaId, versionId } from "@/mocks/data/ids";
import { compositionOf, store, versionById } from "@/mocks/store";

// The sample data of the mocks for unit tests: a formula, a version or the composition the mock
// API answers, by the formula number and the version key ("3A", or "2" without a letter).

type SampleNumber = (typeof FORMULA_NUMBERS)[number];

export function sampleFormula(formulaNum: SampleNumber): Formula {
  const found = store.formulas.find((f) => f.id === formulaId(formulaNum));
  if (!found) throw new Error(`No sample formula ${formulaNum}`);
  return found;
}

export function sampleVersion(formulaNum: SampleNumber, key: string): FormulaVersion {
  const found = versionById(versionId(formulaNum, key));
  if (!found) throw new Error(`No sample version ${formulaNum} ${key}`);
  return found.version;
}

export function sampleComposition(formulaNum: SampleNumber, key: string): Composition {
  const found = compositionOf(sampleVersion(formulaNum, key));
  if (!found) throw new Error(`No composition of ${formulaNum} ${key}`);
  return found;
}
