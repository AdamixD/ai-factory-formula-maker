import { type Batch, batchOf, type BatchUnit } from "./batch";
import { type Composition, type PhaseLetter, toThousandths, totalOf } from "./composition";
import { findShownVersion, type Formula, type FormulaVersion, parseVersionKey, type ProductType } from "./formula";
import type { PersonRef } from "./user";

// The formula sheet of an approved version for a batch size (FR-19; BR-17, BR-20;
// specs/037-formula-sheet-marketing-view data-model.md › Formula sheet, research R2, R3). The
// prototype previews it; report-service produces it after P3 (E3).

type Approved = FormulaVersion & { state: "approved" | "superseded"; approver: PersonRef; approvedAt: string };

/** A sheet exists only for a version that was approved: the one in force or a superseded one (BR-20). */
export function mayHaveSheet(version: Pick<FormulaVersion, "state"> | undefined): boolean {
  return version?.state === "approved" || version?.state === "superseded";
}

const isApproved = (v: FormulaVersion): v is Approved => mayHaveSheet(v) && v.approver !== null && v.approvedAt !== null;

/**
 * The version a sheet's address names: the key of a version ("2", "3B"); a key whose number has an
 * approved version under another letter is that version (an approved version has no letter on
 * the sheet); no key is the version in force. Undefined when none is found.
 */
export function sheetVersion(formula: Formula, key: string): FormulaVersion | undefined {
  if (!key) return formula.versions.find((v) => v.state === "approved");
  const found = findShownVersion(formula, key);
  if (found) return found;
  const number = parseVersionKey(key)?.version;
  return formula.versions.find((v) => v.version === number && mayHaveSheet(v));
}

/** The approved version that replaced a superseded one, and when (research R3); null for any other version. */
export function supersededBy(formula: Formula, version: FormulaVersion): { version: number; approvedAt: string } | null {
  if (version.state !== "superseded") return null;
  const next = formula.versions
    .filter(isApproved)
    .filter((v) => v.version > version.version)
    .sort((a, b) => a.version - b.version)[0];
  return next ? { version: next.version, approvedAt: next.approvedAt } : null;
}

export interface SheetLine {
  id: string;
  inci: string;
  /** Thousandths of %; a q.s. line with its computed share. */
  share: number;
  qs: boolean;
  /** Decigrams, rounded as in "Partia" (BR-17). */
  mass: number;
}

export interface Sheet {
  number: string;
  name: string;
  /** The version number: "v2", never a letter. */
  version: number;
  productType: ProductType;
  batch: { size: number; unit: BatchUnit };
  supersededBy: { version: number; approvedAt: string } | null;
  phases: Array<{ letter: PhaseLetter; description: string; lines: SheetLine[] }>;
  /** The total share in thousandths and the sum of the masses in decigrams. */
  total: { share: number; mass: number };
  /** The accepted deviations from an internal limit (spec FR-007). */
  deviations: Array<{ inci: string; total: number; by: PersonRef; at: string }>;
  approval: { by: PersonRef; at: string };
}

/** The sheet of an approved version of a formula for a batch size in decigrams; null for any other version. */
export function sheetOf(formula: Formula, version: FormulaVersion, composition: Pick<Composition, "phases">, size: number): Sheet | null {
  if (!isApproved(version)) return null;
  const total = totalOf(composition);
  const batch: Batch = batchOf(composition.phases, size, total);
  const massOf = (id: string) => batch.lines.find((l) => l.lineId === id)?.mass ?? 0;
  return {
    number: formula.number,
    name: formula.name,
    version: version.version,
    productType: version.productType,
    batch: { size: batch.size, unit: batch.unit },
    supersededBy: supersededBy(formula, version),
    phases: composition.phases.map((phase) => ({
      letter: phase.letter,
      description: phase.description,
      lines: phase.lines.map((line) => ({
        id: line.id,
        inci: line.rawMaterial.inci,
        share: line.qs ? (total.qs?.share ?? 0) : toThousandths(line.share ?? 0),
        qs: line.qs,
        mass: massOf(line.id),
      })),
    })),
    total: { share: total.total, mass: batch.total },
    deviations: version.deviations.flatMap((d) => (d.decision?.accepted ? [{ inci: d.inci, total: d.total, by: d.decision.by, at: d.decision.at }] : [])),
    approval: { by: version.approver, at: version.approvedAt },
  };
}
