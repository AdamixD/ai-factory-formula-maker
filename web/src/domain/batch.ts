import { type Phase, type Total, toThousandths, totalOf } from "./composition";

// Batch scaling and batch cost (FR-17, FR-18; BR-17; specs/018-batch-scaling/data-model.md and
// research.md R1, R2). Sizes and masses are integer decigrams (0.1 g), prices and costs integer
// grosze; every division is rounded half up with exact integer arithmetic.

export const BATCH_UNITS = ["g", "kg"] as const;
export type BatchUnit = (typeof BATCH_UNITS)[number];

/** 1 g and 1 000 kg in decigrams (spec FR-002). */
export const MIN_BATCH = 10;
export const MAX_BATCH = 10_000_000;
/** Up to 10 kg masses are rounded to 0.1 g and shown in g; above, to 1 g and shown in kg (BR-17). */
export const GRAM_LIMIT = 100_000;
/** The pilot batch (SRC-04@v1 §Ustalenia): the size "Partia" opens with. */
export const DEFAULT_BATCH: { text: string; unit: BatchUnit; size: number } = { text: "5", unit: "kg", size: 50_000 };

/** a / b rounded half up, for non-negative integers. */
function divideHalfUp(a: number, b: number): number {
  const quotient = Math.floor(a / b);
  const remainder = a - quotient * b;
  return 2 * remainder >= b ? quotient + 1 : quotient;
}

export type BatchSizeResult = { ok: true; size: number } | { ok: false; message: string };

/** The batch size a person typed (spec FR-002): a number with a comma or a dot, in g or kg. */
export function parseBatchSize(text: string, unit: BatchUnit): BatchSizeResult {
  const trimmed = text.trim().replace(",", ".");
  if (trimmed === "") return { ok: false, message: "Podaj wielkość partii, np. 5" };
  const decimals = unit === "kg" ? 3 : 1;
  const match = /^(\d+)(?:\.(\d+))?$/.exec(trimmed);
  if (!match) return { ok: false, message: "Wielkość partii to liczba, np. 5 albo 2,5" };
  if ((match[2]?.length ?? 0) > decimals) return { ok: false, message: unit === "kg" ? "Najwyżej 3 miejsca po przecinku w kg" : "Najwyżej 1 miejsce po przecinku w g" };
  const whole = match[1] ?? "0";
  const fraction = match[2] ?? "";
  // in decigrams: kg × 10 000, g × 10
  const scale = unit === "kg" ? 10_000 : 10;
  const size = Number(whole) * scale + Number(fraction.padEnd(decimals, "0") || "0") * (scale / 10 ** decimals);
  if (size < MIN_BATCH) return { ok: false, message: "Partia musi mieć co najmniej 1 g" };
  if (size > MAX_BATCH) return { ok: false, message: "Partia może mieć najwyżej 1 000 kg" };
  return { ok: true, size };
}

/** The address form of a batch size: "5kg", "1500g" (research R4). */
export function batchParam(text: string, unit: BatchUnit): string {
  return `${text.trim().replace(",", ".")}${unit}`;
}

/** The batch size of an address value, or null when it is not a valid one. */
export function batchOfParam(value: string): { text: string; unit: BatchUnit; size: number } | null {
  const match = /^(\d+(?:\.\d+)?)(g|kg)$/.exec(value);
  if (!match) return null;
  const unit = match[2] as BatchUnit;
  const parsed = parseBatchSize(match[1] ?? "", unit);
  return parsed.ok ? { text: (match[1] ?? "").replace(".", ","), unit, size: parsed.size } : null;
}

export interface BatchLine {
  lineId: string;
  /** Decigrams, rounded to 1 dg (≤ 10 kg) or 10 dg (above); null for a q.s. line without a share. */
  mass: number | null;
  /** Grosze; null when the mass is. */
  cost: number | null;
}

export interface Batch {
  size: number;
  unit: BatchUnit;
  lines: BatchLine[];
  /** The sum of the masses, in decigrams. */
  total: number;
  /** total − size, in decigrams. */
  difference: number;
  /** The sum of the line costs, in grosze. */
  cost: number;
  /** The cost of 1 kg, in grosze. */
  costPerKg: number;
  /** False when a line has no mass (q.s. overflow). */
  complete: boolean;
  /** The oldest price date of the lines' raw materials. */
  oldestPriceDate: string | null;
}

/** The masses and costs of a composition scaled to a batch size in decigrams (FR-17, FR-18; BR-17). */
export function batchOf(phases: readonly Phase[], size: number, total: Total = totalOf({ phases: [...phases] })): Batch {
  const unit: BatchUnit = size <= GRAM_LIMIT ? "g" : "kg";
  const step = unit === "g" ? 1 : 10;
  const lines = phases.flatMap((phase) =>
    phase.lines.map((line): BatchLine => {
      const share = line.qs ? (total.qs?.share ?? null) : line.share === null ? null : toThousandths(line.share);
      if (share === null) return { lineId: line.id, mass: null, cost: null };
      // share is in thousandths of a percent: mass = share / 100 000 × size, rounded to the step
      const mass = divideHalfUp(share * size, 100_000 * step) * step;
      const price = Math.round(line.rawMaterial.price * 100);
      return { lineId: line.id, mass, cost: divideHalfUp(mass * price, 10_000) };
    }),
  );
  const mass = lines.reduce((sum, l) => sum + (l.mass ?? 0), 0);
  const cost = lines.reduce((sum, l) => sum + (l.cost ?? 0), 0);
  const dates = phases.flatMap((p) => p.lines.map((l) => l.rawMaterial.priceDate)).sort();
  return {
    size,
    unit,
    lines,
    total: mass,
    difference: mass - size,
    cost,
    costPerKg: divideHalfUp(cost * 10_000, size),
    complete: lines.every((l) => l.mass !== null),
    oldestPriceDate: dates[0] ?? null,
  };
}
