import { sumOf } from "./composition";
import { thousandthsOf } from "./decimal";
import { inciKey } from "./ingredient";

// The ingredients of a composition by INCI name (FR-10, FR-31; BR-19): the limit check and the list
// a marketing viewer sees both sum every line of an ingredient.

export interface InciTotal {
  /** The name as the first line with the ingredient has it. */
  inciName: string;
  /** Thousandths of %: every line of the ingredient, a q.s. line with its computed share. */
  total: number;
}

type Line = { inciName: string; lineSharePct: string | null; qsFlag: boolean };

/** One entry per INCI ingredient of the lines, by INCI key, in the order the ingredients first appear. */
export function inciTotals(lines: readonly Line[]): Map<string, InciTotal> {
  const qs = sumOf(lines).qs ?? 0;
  const sums = new Map<string, InciTotal>();
  for (const line of lines) {
    const share = line.qsFlag ? qs : line.lineSharePct === null ? 0 : thousandthsOf(line.lineSharePct);
    const key = inciKey(line.inciName);
    const sum = sums.get(key) ?? { inciName: line.inciName, total: 0 };
    sums.set(key, { ...sum, total: sum.total + share });
  }
  return sums;
}

/**
 * The INCI list of a version (FR-31): the names by total share, highest first, the same ingredient
 * once; equal totals in alphabetical order. No shares.
 */
export function inciListOf(lines: readonly Line[]): string[] {
  return [...inciTotals(lines).values()].sort((a, b) => b.total - a.total || a.inciName.localeCompare(b.inciName, "pl")).map((i) => i.inciName);
}
