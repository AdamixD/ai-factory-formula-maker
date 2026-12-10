// The public identifiers of the sample data (contract `id`: a UUID). Fixed, so the addresses of the
// sample records stay the same across reloads and the end-to-end tests can open them
// (e2e/ids.ts); the first eight digits name the kind of record, the last twelve its number. A
// record the prototype creates gets a random one. No imports: e2e/ids.ts reads this file.

const KINDS = {
  user: "00000001",
  formula: "00000002",
  version: "00000003",
  phase: "00000004",
  line: "00000005",
  rawMaterial: "00000006",
  ingredient: "00000007",
  deviation: "00000008",
} as const;

export type IdKind = keyof typeof KINDS;

/** The fixed id of the `n`-th sample record of a kind. */
export const sampleId = (kind: IdKind, n: number): string => `${KINDS[kind]}-0000-4000-8000-${String(n).padStart(12, "0")}`;

/** The sample people (src/mocks/data/users.ts) and the System user of the initial load (FR-03). */
export const PERSON_IDS = {
  system: sampleId("user", 0),
  tomasz: sampleId("user", 1),
  kamil: sampleId("user", 2),
  anna: sampleId("user", 3),
  magdalena: sampleId("user", 4),
  piotr: sampleId("user", 5),
  ewa: sampleId("user", 6),
  julia: sampleId("user", 7),
} as const;

/** The sample formulas in their order of src/mocks/data/formulas.ts. */
export const FORMULA_NUMBERS = ["KN-07", "SR-11", "KR-15", "BL-05", "SZ-02", "ŻM-04", "ML-09", "TN-03"] as const;

/** The id of a sample formula by its number. */
export function formulaId(formulaNum: (typeof FORMULA_NUMBERS)[number]): string {
  return sampleId("formula", FORMULA_NUMBERS.indexOf(formulaNum) + 1);
}

/** The id of a sample version: its formula's number, then the version and letter ("3A", or "2" without a letter). */
export function versionId(formulaNum: (typeof FORMULA_NUMBERS)[number], key: string): string {
  const match = /^(\d+)([A-Z]?)$/.exec(key);
  if (!match) throw new Error(`Not a version key: ${key}`);
  const letter = match[2] ? match[2].charCodeAt(0) - 64 : 0;
  return sampleId("version", (FORMULA_NUMBERS.indexOf(formulaNum) + 1) * 10_000 + Number(match[1]) * 100 + letter);
}

/** The id of a sample raw material by its code ("S-011"). */
export const rawMaterialId = (code: string): string => sampleId("rawMaterial", Number(code.slice(2)));

/** The sample ingredients in their order of src/mocks/data/ingredients.ts. */
export const INCI_NAMES = [
  "Aqua",
  "Glycerin",
  "Niacinamide",
  "Sodium Hyaluronate",
  "Caprylic/Capric Triglyceride",
  "Cetearyl Alcohol",
  "Glyceryl Stearate",
  "Butyrospermum Parkii Butter",
  "Tocopherol",
  "Phenoxyethanol",
  "Ethylhexylglycerin",
  "Salicylic Acid",
  "Parfum",
  "Xanthan Gum",
  "Citric Acid",
  "Panthenol",
  "Allantoin",
] as const;

/** The id of a sample ingredient by its INCI name. */
export function ingredientId(inciName: (typeof INCI_NAMES)[number]): string {
  return sampleId("ingredient", INCI_NAMES.indexOf(inciName) + 1);
}
