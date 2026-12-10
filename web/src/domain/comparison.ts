import { type Composition, type LineRawMaterial, type PhaseLetter, shareOf, sumOf } from "./composition";

// The comparison of two versions or variants of a formula (FR-36; T-03 marks a different total,
// CR-005). Lines are matched by raw material: first in the same phase, then the remaining lines of
// the same raw material in another phase; the rest are on one side only. Shares compare in
// thousandths of a percent (BR-03); a q.s. line by its computed share.

export type ComparisonMarker = "only-left" | "only-right" | "share" | "phase";

export interface ComparedSide {
  phase: PhaseLetter;
  /** The share in thousandths; null for a q.s. line whose share cannot be computed. */
  share: number | null;
  qs: boolean;
}

export interface ComparisonRow {
  rawMaterial: Pick<LineRawMaterial, "id" | "rawMaterialCode" | "tradeName" | "inciName">;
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
  return composition.phases.flatMap((phase) =>
    phase.lines.map((line) => ({ rawMaterial: line.rawMaterial, side: { phase: phase.phaseLetterCode, share: shareOf(line), qs: line.qsFlag } })),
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
  const { id, rawMaterialCode, tradeName, inciName } = rawMaterial;
  return { rawMaterial: { id, rawMaterialCode, tradeName, inciName }, left, right, markers, difference };
}

const totalOfSide = (composition: Pick<Composition, "phases">) => sumOf(composition.phases.flatMap((p) => p.lines)).total;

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
      const match = rightLines.find((r) => !taken.has(r) && r.rawMaterial.id === line.rawMaterial.id && (r.side.phase === line.side.phase) === samePhase);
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
  const totals = { left: totalOfSide(left), right: totalOfSide(right) };
  const difference = totals.right === totals.left ? null : totals.right - totals.left;
  return { rows, totals: { ...totals, difference }, identical: difference === null && rows.every((row) => row.markers.length === 0) };
}
