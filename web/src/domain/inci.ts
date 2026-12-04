import { type Phase, toThousandths, totalOf } from "./composition";

// The ingredients of a composition by INCI name (FR-10, FR-31; BR-19; specs/037-formula-sheet-marketing-view
// research R4): the limit check and the list marketing sees both sum every line of an ingredient.

/** The key of an INCI name: one ingredient however its name is cased or spaced (FR-28). */
export const inciKey = (inci: string) => inci.trim().toLowerCase();

export interface InciTotal {
  /** The name as the first line with the ingredient has it. */
  inci: string;
  /** Thousandths of %: every line of the ingredient, a q.s. line with its computed share. */
  total: number;
}

/** One entry per INCI ingredient of the lines, in the order the ingredients first appear. */
export function inciTotals(phases: readonly Phase[]): Map<string, InciTotal> {
  const total = totalOf({ phases: [...phases] });
  const sums = new Map<string, InciTotal>();
  for (const line of phases.flatMap((p) => p.lines)) {
    const share = line.qs ? (total.qs?.share ?? 0) : line.share === null ? 0 : toThousandths(line.share);
    const key = inciKey(line.rawMaterial.inci);
    const sum = sums.get(key) ?? { inci: line.rawMaterial.inci, total: 0 };
    sums.set(key, { ...sum, total: sum.total + share });
  }
  return sums;
}

/**
 * The INCI list of a version (FR-31; spec Clarification 7): the names by total share, highest
 * first, the same ingredient once; equal totals in alphabetical order. No shares.
 */
export function inciListOf(phases: readonly Phase[]): string[] {
  return [...inciTotals(phases).values()].sort((a, b) => b.total - a.total || a.inci.localeCompare(b.inci, "pl")).map((i) => i.inci);
}
