import type { Formula, FormulaVersion } from "./formula";
import { type CurrentUser, hasRole } from "./user";

// Taking over, discarding and copying a draft (FR-22, FR-23, FR-35; BR-12, BR-26). The mock refuses
// and the screens offer with the same rules.

type Person = Pick<CurrentUser, "id" | "roles">;
type Version = Pick<FormulaVersion, "versionStatusCode" | "author">;

/** Another author takes over a draft variant whose author is someone else (FR-23). */
export const mayTakeOver = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(user && version && version.versionStatusCode === "draft" && version.author.id !== user.id && hasRole(user, "Formula.Author"));

/** Only the author discards, and only a draft (FR-35). */
export const mayDiscard = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(user && version && version.versionStatusCode === "draft" && version.author.id === user.id && hasRole(user, "Formula.Author"));

/** Any author copies any version they can open, never a discarded one (FR-22). */
export const mayCopy = (user: Person | null, version: Pick<FormulaVersion, "versionStatusCode"> | undefined): boolean =>
  Boolean(user && version && version.versionStatusCode !== "discarded" && hasRole(user, "Formula.Author"));

/**
 * Whether discarding a version discards its formula: the formula has no approved or superseded
 * version and every other version is already discarded (FR-35).
 */
export function discardsFormula(formula: Pick<Formula, "versions">, version: Pick<FormulaVersion, "id">): boolean {
  return formula.versions.every((v) => v.id === version.id || v.versionStatusCode === "discarded");
}

/**
 * Whether a formula number is taken: a formula holds it, a discarded one included, so it is never
 * used again (BR-12; vector `formula-number-unique`).
 */
export function formulaNumberTaken(formulaNum: string, formulas: ReadonlyArray<{ formulaNum: string }>): boolean {
  return formulas.some((formula) => formula.formulaNum === formulaNum);
}
