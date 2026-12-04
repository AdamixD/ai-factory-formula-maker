import { type Formula, type FormulaVersion, isOpen, openVariants } from "./formula";
import { can, type User } from "./user";

// Parallel variants of a formula (US-06; FR-32; BR-10, BR-25; specs/029-parallel-variants
// research R4, R5). The mock refuses and the screens offer with the same rules.

const LETTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";

/** The number and letter of the next variant, or the refusal when the version has variants A–Z. */
export type NextVariant = { version: number; letter: string } | { refusal: "letters" };

/**
 * The next variant: the number of the open variants, otherwise the one after the version in
 * force, otherwise 1; the letter after the highest letter of that number (never reused).
 */
export function nextVariant(formula: Pick<Formula, "versions">): NextVariant {
  const open = formula.versions.find(isOpen);
  const highest = Math.max(0, ...formula.versions.filter((v) => v.state === "approved" || v.state === "superseded").map((v) => v.version));
  const version = open?.version ?? highest + 1;
  const used = formula.versions.filter((v) => v.version === version && v.letter).map((v) => LETTERS.indexOf(v.letter!));
  const index = used.length > 0 ? Math.max(...used) + 1 : 0;
  return index < LETTERS.length ? { version, letter: LETTERS[index]! } : { refusal: "letters" };
}

/** What a variant may be copied from: the version in force, otherwise an open variant (Clarification 2). */
export function variantSources<V extends Pick<FormulaVersion, "state" | "changedAt" | "letter">>(formula: { versions: readonly V[] }): V[] {
  const current = formula.versions.find((v) => v.state === "approved");
  return current ? [current] : openVariants(formula.versions);
}

/** Technologists and senior technologists start variants (Clarification 2): the right to edit formulas. */
export const mayStartVariant = (user: Pick<User, "role"> | null): boolean => Boolean(user && can(user.role, "formulas.edit"));

/** The other open variants of a version's number, which its approval closes as not selected (BR-25). */
export function closedByApproval<V extends Pick<FormulaVersion, "version" | "letter" | "state">>(
  formula: { versions: readonly V[] },
  approved: Pick<FormulaVersion, "version" | "letter">,
): Array<V & { state: "draft" | "submitted" }> {
  return formula.versions.filter((v): v is V & { state: "draft" | "submitted" } => isOpen(v) && v.version === approved.version && v.letter !== approved.letter);
}
