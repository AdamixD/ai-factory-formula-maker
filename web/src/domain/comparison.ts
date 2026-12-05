import { type Composition, type LineRawMaterial, type PhaseLetter, shareOf, toThousandths, totalOf } from "./composition";

// The comparison of two versions or variants of a formula (US-06; FR-36; spec Clarification 4,
// specs/029-parallel-variants research R8; T-03 marks a different total, CR-005). Lines are
// matched by raw material: first in the same phase, then the remaining lines of the same raw
// material in another phase; the rest are on one side only. Shares are compared in thousandths of
// a percent (BR-03); a q.s. line by its computed share.

export type ComparisonMarker = "only-left" | "only-right" | "share" | "phase";

export interface ComparedSide {
  phase: PhaseLetter;
  /** The share in thousandths; null for a q.s. line whose share cannot be computed. */
  share: number | null;
  qs: boolean;
}

export interface ComparisonRow {
  rawMaterial: Pick<LineRawMaterial, "code" | "tradeName" | "inci">;
  left: ComparedSide | null;
  right: ComparedSide | null;
  markers: ComparisonMarker[];
  /** Right minus left in thousandths, when both sides have the line and the shares differ. */
  difference: number | null;
}

export interface Comparison {
  rows: ComparisonRow[];
  /** The totals of both sides in thousandths, and right minus left when they differ ("inna suma", FR-36). */
  totals: { left: number; right: number; difference: number | null };
  /** No row has a marker and the totals are equal ("Brak różnic"). */
  identical: boolean;
}

interface SideLine {
  rawMaterial: LineRawMaterial;
  side: ComparedSide;
}

function linesOf(composition: Pick<Composition, "phases">): SideLine[] {
  const total = totalOf(composition);
  return composition.phases.flatMap((phase) =>
    phase.lines.map((line) => {
      const share = shareOf(line, total);
      return { rawMaterial: line.rawMaterial, side: { phase: phase.letter, share: share === null ? null : toThousandths(share), qs: line.qs } };
    }),
  );
}

function rowOf(rawMaterial: LineRawMaterial, left: ComparedSide | null, right: ComparedSide | null): ComparisonRow {
  const markers: ComparisonMarker[] = [];
  let difference: number | null = null;
  if (!right) markers.push("only-left");
  else if (!left) markers.push("only-right");
  else {
    if (left.phase !== right.phase) markers.push("phase");
    if (left.share !== right.share) {
      markers.push("share");
      difference = left.share !== null && right.share !== null ? right.share - left.share : null;
    }
  }
  const { code, tradeName, inci } = rawMaterial;
  return { rawMaterial: { code, tradeName, inci }, left, right, markers, difference };
}

/** The rows of two compositions in the left side's order, then the lines only on the right. */
export function compareCompositions(left: Pick<Composition, "phases">, right: Pick<Composition, "phases">): Comparison {
  const leftLines = linesOf(left);
  const rightLines = linesOf(right);
  const partner = new Map<SideLine, SideLine>();
  const taken = new Set<SideLine>();
  // Same raw material in the same phase first, then in another phase.
  for (const samePhase of [true, false]) {
    for (const line of leftLines) {
      if (partner.has(line)) continue;
      const match = rightLines.find((r) => !taken.has(r) && r.rawMaterial.code === line.rawMaterial.code && (r.side.phase === line.side.phase) === samePhase);
      if (match) {
        partner.set(line, match);
        taken.add(match);
      }
    }
  }
  const rows = [
    ...leftLines.map((line) => rowOf(line.rawMaterial, line.side, partner.get(line)?.side ?? null)),
    ...rightLines.filter((line) => !taken.has(line)).map((line) => rowOf(line.rawMaterial, null, line.side)),
  ];
  const totals = { left: totalOf(left).total, right: totalOf(right).total };
  const difference = totals.right === totals.left ? null : totals.right - totals.left;
  return {
    rows,
    totals: { ...totals, difference },
    identical: difference === null && rows.every((row) => row.markers.length === 0),
  };
}
