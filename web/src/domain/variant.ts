import { type Formula, type FormulaVersion, isOpen, mayHaveSheet, openVariants } from "./formula";
import { type CurrentUser, hasRole } from "./user";

// Parallel variants of a formula (FR-32; BR-10, BR-25). The mock refuses and the screens offer
// with the same rules.

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** The number and letter of the next variant, or the refusal when the version has variants A–Z. */
export type NextVariant = { versionSeqNum: number; variantLetterCode: string } | { refusal: "variant-letters-used" };

/**
 * The next variant: the number of the open variants, otherwise the one after the version in
 * force, otherwise 1; the letter after the highest letter of that number (never reused).
 */
export function nextVariant(formula: Pick<Formula, "versions">): NextVariant {
  const open = formula.versions.find(isOpen);
  const highest = Math.max(0, ...formula.versions.filter(mayHaveSheet).map((v) => v.versionSeqNum));
  const versionSeqNum = open?.versionSeqNum ?? highest + 1;
  const used = formula.versions.filter((v) => v.versionSeqNum === versionSeqNum && v.variantLetterCode).map((v) => LETTERS.indexOf(v.variantLetterCode!));
  const index = used.length > 0 ? Math.max(...used) + 1 : 0;
  return index < LETTERS.length ? { versionSeqNum, variantLetterCode: LETTERS[index]! } : { refusal: "variant-letters-used" };
}

/** What a variant may be started from: the version in force, otherwise an open variant. */
export function variantSources<V extends Pick<FormulaVersion, "versionStatusCode" | "lastChangeTs" | "variantLetterCode">>(formula: { versions: readonly V[] }): V[] {
  const current = formula.versions.find((v) => v.versionStatusCode === "approved");
  return current ? [current] : openVariants(formula.versions);
}

/** Authors start variants (FR-32). */
export const mayStartVariant = (user: Pick<CurrentUser, "roles"> | null): boolean => hasRole(user, "Formula.Author");

/** The other open variants of a version's number, which its approval closes as not selected (BR-25). */
export function closedByApproval<V extends Pick<FormulaVersion, "id" | "versionSeqNum" | "versionStatusCode">>(
  formula: { versions: readonly V[] },
  approved: Pick<FormulaVersion, "id" | "versionSeqNum">,
): Array<V & { versionStatusCode: "draft" | "submitted" }> {
  return formula.versions.filter((v): v is V & { versionStatusCode: "draft" | "submitted" } => isOpen(v) && v.versionSeqNum === approved.versionSeqNum && v.id !== approved.id);
}
