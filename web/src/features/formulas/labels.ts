import type { StatusOptions } from "@/components/blocks/data-table";
import type { BatchUnit } from "@/domain/batch";
import type { DeviationState, VersionEventType } from "@/domain/approval";
import { type PhaseLetter, phaseLabel } from "@/domain/composition";
import { findVersion, type FormulaVersion, type ProductType, type VersionStatus, variantNote, versionName } from "@/domain/formula";

// Texts of the formulas feature, in the department's language (US-01 grilling, NFR-01).
export const VERSION_STATE: StatusOptions<VersionStatus> = {
  draft: { label: "Szkic", tone: "neutral" },
  submitted: { label: "Przesłana", tone: "info" },
  approved: { label: "Zatwierdzona", tone: "success" },
  superseded: { label: "Zastąpiona", tone: "neutral" },
  // A variant (masculine "wariant") closed when another variant was approved (US-06, Clarification 1).
  not_selected: { label: "Niewybrany", tone: "neutral" },
  // A draft variant its author discarded (US-09, BR-26): kept on record without composition.
  discarded: { label: "Odrzucony", tone: "neutral" },
};

/** The product type as the formula pages write it (the dictionary's term is in @/lib/limit-terms; #15 R2-1 waits in T-04). */
export const PRODUCT_TYPE_TERM: Record<ProductType, string> = { leave_on: "leave-on", rinse_off: "rinse-off" };

/** The version in force, for its filter. */
export type CurrentStatus = "compliant" | "not-compliant" | "none";
export const CURRENT_STATUS: StatusOptions<CurrentStatus> = {
  compliant: { label: "Zgodna", tone: "success" },
  "not-compliant": { label: "Niezgodna z aktualnym limitem", tone: "destructive" },
  none: { label: "Brak", tone: "neutral" },
};

/** The version in progress, for its filter. */
// A version whose deviation request waits for the head of R&D has the value "deviation", so the
// head of R&D filters by it (US-05 spec FR-013, research.md R8); its cell still shows its state.
export type WorkStatus = "draft" | "submitted" | "deviation" | "none";
export const WORK_STATUS: StatusOptions<WorkStatus> = {
  draft: VERSION_STATE.draft,
  submitted: VERSION_STATE.submitted,
  deviation: { label: "Odstępstwo do decyzji", tone: "warning" },
  none: { label: "Brak", tone: "neutral" },
};

/** The flag of FR-25, next to the version in force. */
export const NOT_COMPLIANT = CURRENT_STATUS["not-compliant"].label;

export const options = <T extends string>(labels: StatusOptions<T>) =>
  (Object.entries(labels) as Array<[T, { label: string }]>).map(([value, { label }]) => ({ value, label }));

/** A share or a total in thousandths of % w/w with 3 decimals, in Polish format (NFR-01): 72230 → "72,230". */
export const thousandthsText = (format: { number: (value: number, options?: Intl.NumberFormatOptions) => string }, thousandths: number) =>
  format.number(thousandths / 1000, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** "Faza A · wodna"; a phase without a description says so. */
export const phaseName = (phase: { phaseLetterCode: PhaseLetter; phaseDesc: string }) => `Faza ${phaseLabel(phase.phaseLetterCode)} · ${phase.phaseDesc || "bez opisu"}`;

// The limit check of a version (US-04; spec Clarifications): the same terms as the ingredient
// dictionary (@/lib/limit-terms), one term per concept.
export const LIMIT_STATE = {
  within: "W limicie",
  exceeded: { legal: "Przekroczony limit prawny", internal: "Przekroczony limit wewnętrzny" },
  notCompliant: "niezgodny z aktualnym limitem",
} as const;

export const LIMIT_HINT = {
  legal: "zatwierdzenie niemożliwe",
  internal: "zatwierdzenie tylko z odstępstwem",
  warning: "do potwierdzenia przez zatwierdzającego",
  deviation: "zatwierdzono z odstępstwem",
} as const;

export const FIX_IS_NEW_VERSION = "Zatwierdzona wersja pozostaje bez zmian; poprawka to nowa wersja receptury.";

// The approval of a version (US-05; specs/020-version-approval): the terms of the spec, one term per concept.
export const DEVIATION_STATE: StatusOptions<DeviationState> = {
  pending: { label: "Odstępstwo do decyzji", tone: "warning" },
  accepted: { label: "Odstępstwo przyjęte", tone: "success" },
  rejected: { label: "Odstępstwo odrzucone", tone: "destructive" },
  lapsed: { label: "Odstępstwo wygasło", tone: "warning" },
  // A request still waiting when its variant was not selected (US-06, BR-25): never decided.
  expired: { label: "Prośba wygasła", tone: "neutral" },
};

export const EVENT_LABEL: Record<VersionEventType, string> = {
  submitted: "Przesłana do zatwierdzenia",
  withdrawn: "Wycofana do szkicu",
  returned: "Zwrócona do poprawy",
  deviation_requested: "Prośba o odstępstwo",
  deviation_accepted: "Odstępstwo przyjęte",
  deviation_rejected: "Odstępstwo odrzucone",
  approved: "Zatwierdzona",
  superseded: "Zastąpiona",
  created: "Utworzony",
  not_selected: "Wariant niewybrany",
  deviation_expired: "Prośba o odstępstwo wygasła",
  taken_over: "Przejęty",
  discarded: "Odrzucony",
  copied: "Skopiowana",
};

/** "2 warianty", "5 wariantów": the Polish plural of "wariant" (NFR-01). */
export function variantsText(count: number): string {
  const form = new Intl.PluralRules("pl").select(count);
  return `${count} ${form === "one" ? "wariant" : form === "few" ? "warianty" : "wariantów"}`;
}

/** The state of an open variant in words about variants (masculine "wariant"): "v3 A (szkic)". */
export const VARIANT_STATE: Record<"draft" | "submitted", string> = { draft: "szkic", submitted: "przesłany" };

type Named = Pick<FormulaVersion, "id" | "versionSeqNum" | "variantLetterCode" | "versionStatusCode">;

/** "v3 (wariant B)": the approved variant named in a not-selected variant's history and notice (US-06), by the version a history entry refers to. */
export function selectedName(related: { id: string; versionName: string }, formula: { versions: readonly Named[] }): string {
  const approved = findVersion(formula, related.id);
  if (!approved) return related.versionName;
  const note = variantNote(approved);
  return `${versionName(approved)}${note ? ` (${note})` : ""}`;
}

/**
 * "v2", "v1 A": the version a variant was started from (its `created` event; US-06), named as it is
 * now; "v3 C (odrzucony)" when it was discarded since (US-09 spec FR-005).
 */
export function sourceName(related: { id: string; versionName: string }, formula: { versions: readonly Named[] }): string {
  const source = findVersion(formula, related.id);
  if (!source) return related.versionName;
  return source.versionStatusCode === "discarded" ? `${versionName(source)} (odrzucony)` : versionName(source);
}

/** The formatting of the page's locale (useFormat). */
export type Format = { number: (value: number, options?: Intl.NumberFormatOptions) => string };

/** A mass in decigrams: "3 611,5 g" up to 10 kg, "180,575 kg" above (spec Clarifications). */
export function massText(format: Format, mass: number, unit: BatchUnit): string {
  return unit === "g"
    ? `${format.number(mass / 10, { minimumFractionDigits: 1, maximumFractionDigits: 1 })} g`
    : `${format.number(mass / 10_000, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} kg`;
}
