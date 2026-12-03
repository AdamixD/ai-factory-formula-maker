import { type Phase, toThousandths, totalOf } from "./composition";
import type { ProductType } from "./formula";
import { type AppliedLimit, type CheckedIngredient, type EffectiveLimit, effectiveLimit, type Limit, type LimitKind } from "./ingredient";

// The limit check of a formula version and its compliance flag (FR-10, FR-25, FR-29; BR-04…BR-08,
// BR-16; specs/017-limit-check/data-model.md and research.md R1, R4). Totals and limits are
// compared in integer thousandths of a percent, like the total (BR-03).

export interface Exceeded {
  /** The legal limit when the total is above it (spec Clarifications 1a), otherwise the one that applies. */
  kind: LimitKind;
  /** The limit exceeded, in thousandths of %. */
  value: number;
  /** Total minus the limit, in thousandths of %. */
  excess: number;
}

export type Warning = { kind: "missing" } | { kind: "text"; texts: Array<{ kind: LimitKind; text: string }> };

export interface IngredientCheck {
  inci: string;
  /** Thousandths of %: every line of the ingredient, a q.s. line with its computed share. */
  total: number;
  /** The limit that applies for the product type (BR-05). */
  limit: EffectiveLimit;
  exceeded: Exceeded | null;
  /** A missing limit or a text condition the approver must acknowledge (BR-08). */
  warning: Warning | null;
}

/** The key of an INCI name: one ingredient however its name is cased or spaced (FR-28). */
export const inciKey = (inci: string) => inci.trim().toLowerCase();
const keyOf = inciKey;

/** 3 for a legal excess, 2 for an internal one, 1 for a warning, 0 otherwise (the order of the table). */
export function severityOf(check: Pick<IngredientCheck, "exceeded" | "warning">): number {
  if (check.exceeded) return check.exceeded.kind === "legal" ? 3 : 2;
  return check.warning ? 1 : 0;
}

/** What the limits of one product type say about a total (FR-10, FR-29). */
function judge(limits: readonly Pick<Limit, "kind" | "productType" | "form">[], productType: ProductType, total: number) {
  const limit = effectiveLimit(limits, productType);
  const ofType = limits.filter((l) => l.productType === productType);
  const legal = ofType.find((l) => l.kind === "legal" && l.form.type === "number");
  let exceeded: Exceeded | null = null;
  if (legal?.form.type === "number" && total > toThousandths(legal.form.value)) {
    const value = toThousandths(legal.form.value);
    exceeded = { kind: "legal", value, excess: total - value };
  } else if (limit.state === "number" && total > toThousandths(limit.value)) {
    const value = toThousandths(limit.value);
    exceeded = { kind: limit.kind, value, excess: total - value };
  }
  const texts = ofType.flatMap((l) => (l.form.type === "text" ? [{ kind: l.kind, text: l.form.text }] : []));
  const warning: Warning | null = limit.state === "missing" ? { kind: "missing" } : texts.length > 0 ? { kind: "text", texts } : null;
  return { limit, exceeded, warning };
}

/**
 * The limit check of a composition for a product type (FR-10; BR-04): one row per INCI ingredient
 * of its lines, ordered legal excess, internal excess, warning, the rest, then by decreasing
 * total and INCI name.
 */
export function checkLimits(phases: readonly Phase[], ingredients: readonly CheckedIngredient[], productType: ProductType): IngredientCheck[] {
  const total = totalOf({ phases: [...phases] });
  const sums = new Map<string, { inci: string; total: number }>();
  for (const line of phases.flatMap((p) => p.lines)) {
    const share = line.qs ? (total.qs?.share ?? 0) : line.share === null ? 0 : toThousandths(line.share);
    const key = keyOf(line.rawMaterial.inci);
    const sum = sums.get(key) ?? { inci: line.rawMaterial.inci, total: 0 };
    sums.set(key, { ...sum, total: sum.total + share });
  }
  const rows = [...sums.entries()].map(([key, sum]) => {
    const ingredient = ingredients.find((i) => keyOf(i.inci) === key);
    return { inci: ingredient?.inci ?? sum.inci, total: sum.total, ...judge(ingredient?.limits ?? [], productType, sum.total) };
  });
  return rows.sort((a, b) => severityOf(b) - severityOf(a) || b.total - a.total || a.inci.localeCompare(b.inci, "pl"));
}

/** The ingredients over a limit, by INCI (lowercase), with the kind exceeded: the marks of the lines. */
export function exceededByInci(checks: readonly IngredientCheck[]): Map<string, LimitKind> {
  return new Map(checks.flatMap((c) => (c.exceeded ? [[keyOf(c.inci), c.exceeded.kind] as const] : [])));
}

export const exceededKindOf = (marks: ReadonlyMap<string, LimitKind>, inci: string): LimitKind | undefined => marks.get(keyOf(inci));

/** The ingredients that carry the compliance flag, by INCI key. */
export const flaggedInci = (issues: readonly ComplianceIssue[]): ReadonlySet<string> => new Set(issues.map((i) => keyOf(i.inci)));

export const isFlagged = (flagged: ReadonlySet<string>, inci: string): boolean => flagged.has(keyOf(inci));

export interface ComplianceIssue {
  inci: string;
  total: number;
  /** As applied at approval; missing when none was recorded. */
  applied: EffectiveLimit;
  /** The current numeric limit that applies, in thousandths of %. */
  current: { value: number; kind: LimitKind };
}

/**
 * The ingredients for which an approved version is not compliant with the current limits (FR-25,
 * BR-16): the total exceeds the current numeric effective limit, and that limit is lower than the
 * applied one or the applied one was not a number. The caller asks only for the approved current
 * version.
 */
export function complianceIssues(checks: readonly IngredientCheck[], applied: readonly AppliedLimit[]): ComplianceIssue[] {
  return checks.flatMap((check) => {
    if (check.limit.state !== "number") return [];
    const current = { value: toThousandths(check.limit.value), kind: check.limit.kind };
    if (check.total <= current.value) return [];
    const recorded = applied.find((a) => keyOf(a.inci) === keyOf(check.inci))?.limit ?? { state: "missing" as const };
    if (recorded.state === "number" && current.value >= toThousandths(recorded.value)) return [];
    return [{ inci: check.inci, total: check.total, applied: recorded, current }];
  });
}
