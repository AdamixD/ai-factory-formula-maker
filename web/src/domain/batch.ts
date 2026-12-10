import { shareOf } from "./composition";
import { MAX_BATCH, MIN_BATCH } from "./decimal";

export { MAX_BATCH, MIN_BATCH } from "./decimal";

// Batch scaling (FR-17; BR-17). Sizes and masses are integer decigrams (0.1 g); every division is
// rounded half up with exact integer arithmetic. The API carries a batch size and masses as gram
// strings (contract BatchSize, GramQuantity; ./decimal.ts). The batch cost left with FR-18 (CR-002).

export const BATCH_UNITS = ["g", "kg"] as const;
export type BatchUnit = (typeof BATCH_UNITS)[number];

/** Up to 10 kg masses are rounded to 0.1 g and shown in g; above, to 1 g and shown in kg (BR-17). */
export const GRAM_LIMIT = 100_000;

/** a / b rounded half up, for non-negative integers. */
function divideHalfUp(a: number, b: number): number {
  const quotient = Math.floor(a / b);
  const remainder = a - quotient * b;
  return 2 * remainder >= b ? quotient + 1 : quotient;
}

export type BatchSizeResult = { ok: true; size: number } | { ok: false; message: string };

/** The batch size a person typed: a number with a comma or a dot, in g or kg; the size in decigrams. */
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

/** The address form of a batch size: "5kg", "1500g". */
export function batchParam(text: string, unit: BatchUnit): string {
  return `${text.trim().replace(",", ".")}${unit}`;
}

export type ChosenBatch = { text: string; unit: BatchUnit; size: number };

/** The batch size of an address value, or null when it is not a valid one. */
export function batchOfParam(value: string): ChosenBatch | null {
  const match = /^(\d+(?:\.\d+)?)(g|kg)$/.exec(value);
  if (!match) return null;
  const unit = match[2] as BatchUnit;
  const parsed = parseBatchSize(match[1] ?? "", unit);
  return parsed.ok ? { text: (match[1] ?? "").replace(".", ","), unit, size: parsed.size } : null;
}

/** The pilot batch (SRC-04@v1 §Ustalenia): the size "Partia" opens with, 5 kg written once (#21 R2-3). */
export const DEFAULT_BATCH: ChosenBatch = pilotBatch();

function pilotBatch(): ChosenBatch {
  const batch = batchOfParam("5kg");
  if (!batch) throw new Error("The pilot batch 5kg is not a valid batch size.");
  return batch;
}

/** The unit a batch of a size shows its masses in (BR-17). */
export const unitOf = (size: number): BatchUnit => (size <= GRAM_LIMIT ? "g" : "kg");

export interface BatchLine {
  lineId: string;
  /** Decigrams, rounded to 1 dg (≤ 10 kg) or 10 dg (above); null for a q.s. line without a share. */
  mass: number | null;
}

export interface Batch {
  size: number;
  unit: BatchUnit;
  lines: BatchLine[];
  /** The sum of the masses, in decigrams. */
  total: number;
  /** total − size, in decigrams. */
  difference: number;
  /** False when a line has no mass (q.s. overflow). */
  complete: boolean;
}

/** The masses of a composition's lines scaled to a batch size in decigrams (FR-17; BR-17); a q.s. line has its computed share. */
export function batchOf(phases: ReadonlyArray<{ lines: ReadonlyArray<{ id: string; lineSharePct: string | null }> }>, size: number): Batch {
  const unit = unitOf(size);
  const step = unit === "g" ? 1 : 10;
  const lines = phases.flatMap((phase) =>
    phase.lines.map((line): BatchLine => {
      const share = shareOf(line);
      if (share === null) return { lineId: line.id, mass: null };
      // share is in thousandths of a percent: mass = share / 100 000 × size, rounded to the step
      return { lineId: line.id, mass: divideHalfUp(share * size, 100_000 * step) * step };
    }),
  );
  const mass = lines.reduce((sum, l) => sum + (l.mass ?? 0), 0);
  return { size, unit, lines, total: mass, difference: mass - size, complete: lines.every((l) => l.mass !== null) };
}
