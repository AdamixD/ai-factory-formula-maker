import { percentOf, thousandthsOf } from "./decimal";
import { inciTotals } from "./inci";
import {
  type AppliedLimit,
  type EffectiveLimit,
  effectiveLimit,
  type ExceededLimit,
  type IngredientCheck,
  inciKey,
  type Limit,
  type LimitKind,
  numericLimit,
} from "./ingredient";
import type { ProductType } from "./product-type";

export type { IngredientCheck } from "./ingredient";

// The limit check of a formula version and its compliance flag (FR-10, FR-29, FR-37; BR-04…BR-08,
// BR-16). Totals and limits compare in integer thousandths of a percent (BR-03). The API answers
// the check with the composition; the mock computes it here.

/** 3 for a legal excess, 2 for an internal one, 1 for a warning, 0 otherwise (the order of the table). */
export function severityOf(check: Pick<IngredientCheck, "exceeded" | "limitWarningCode">): number {
  if (check.exceeded) return check.exceeded.limitKindCode === "legal" ? 3 : 2;
  return check.limitWarningCode ? 1 : 0;
}

type Slot = Pick<Limit, "limitKindCode" | "productTypeCode" | "limitFormCode" | "maxSharePct" | "conditionDesc">;

/** What the limits of one product type say about a total (FR-10, FR-29). */
function judge(limits: readonly Slot[], productType: ProductType, total: number): Pick<IngredientCheck, "limit" | "exceeded" | "limitWarningCode"> {
  const limit = effectiveLimit(limits, productType);
  const legal = limits.find((l) => l.productTypeCode === productType && l.limitKindCode === "legal" && l.limitFormCode === "number" && l.maxSharePct);
  const over = (value: number, kind: LimitKind, maxSharePct: string): ExceededLimit => ({ limitKindCode: kind, maxSharePct, excessSharePct: percentOf(total - value) });
  let exceeded: ExceededLimit | null = null;
  const applying = numericLimit(limit);
  if (legal?.maxSharePct && total > thousandthsOf(legal.maxSharePct)) exceeded = over(thousandthsOf(legal.maxSharePct), "legal", legal.maxSharePct);
  else if (applying && limit.maxSharePct && total > applying.value) exceeded = over(applying.value, applying.kind, limit.maxSharePct);
  const limitWarningCode = limit.appliedLimitStateCode === "missing" ? "missing" : (limit.conditions ?? []).length > 0 ? "text" : null;
  return { limit, exceeded, limitWarningCode };
}

/** An ingredient of a composition with the dictionary's limits. */
export type CheckedIngredient = { id: string; inciName: string; limits: readonly Slot[] };

/**
 * The limit check of a composition's lines for a product type (FR-10; BR-04): one row per INCI
 * ingredient, ordered legal excess, internal excess, warning, the rest, then by decreasing total
 * and INCI name.
 */
export function checkLimits(
  lines: ReadonlyArray<{ inciName: string; lineSharePct: string | null; qsFlag: boolean }>,
  ingredients: readonly CheckedIngredient[],
  productType: ProductType,
): IngredientCheck[] {
  const rows = [...inciTotals(lines).entries()].flatMap(([key, sum]) => {
    const ingredient = ingredients.find((i) => inciKey(i.inciName) === key);
    if (!ingredient) return [];
    return [
      {
        ingredientId: ingredient.id,
        inciName: ingredient.inciName,
        ingredientTotalSharePct: percentOf(sum.total),
        ...judge(ingredient.limits, productType, sum.total),
      },
    ];
  });
  const total = (check: IngredientCheck) => thousandthsOf(check.ingredientTotalSharePct);
  return rows.sort((a, b) => severityOf(b) - severityOf(a) || total(b) - total(a) || a.inciName.localeCompare(b.inciName, "pl"));
}

/** The ingredients over a limit, by INCI key, with the kind exceeded: the marks of the lines. */
export function exceededByInci(checks: readonly IngredientCheck[]): Map<string, LimitKind> {
  return new Map(checks.flatMap((c) => (c.exceeded ? [[inciKey(c.inciName), c.exceeded.limitKindCode] as const] : [])));
}

export const exceededKindOf = (marks: ReadonlyMap<string, LimitKind>, inciName: string): LimitKind | undefined => marks.get(inciKey(inciName));

/** The ingredients that carry the compliance flag, by INCI key. */
export const flaggedInci = (issues: readonly ComplianceIssue[]): ReadonlySet<string> => new Set(issues.map((i) => inciKey(i.inciName)));

export const isFlagged = (flagged: ReadonlySet<string>, inciName: string): boolean => flagged.has(inciKey(inciName));

export interface ComplianceIssue {
  inciName: string;
  /** Thousandths of %. */
  total: number;
  /** As applied at approval; missing when none was recorded. */
  applied: EffectiveLimit;
  /** The current numeric limit that applies, in thousandths of %. */
  current: { value: number; kind: LimitKind };
}

/**
 * The ingredients for which an approved version is not compliant with the current limits (FR-37,
 * BR-16): the total exceeds the current numeric effective limit, and that limit is lower than the
 * applied one or the applied one was not a number.
 */
export function complianceIssues(checks: readonly IngredientCheck[], applied: readonly AppliedLimit[]): ComplianceIssue[] {
  return checks.flatMap((check) => {
    const current = numericLimit(check.limit);
    const total = thousandthsOf(check.ingredientTotalSharePct);
    if (!current || total <= current.value) return [];
    const recorded = applied.find((a) => a.ingredientId === check.ingredientId)?.limit ?? { appliedLimitStateCode: "missing" as const };
    const before = numericLimit(recorded);
    if (before && current.value >= before.value) return [];
    return [{ inciName: check.inciName, total, applied: recorded, current }];
  });
}
