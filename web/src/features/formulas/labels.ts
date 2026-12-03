import type { StatusOptions } from "@/components/blocks/data-table";
import type { VersionState } from "@/domain/formula";

// Texts of the formulas feature, in the department's language (US-01 grilling, NFR-01).
export const VERSION_STATE: StatusOptions<VersionState> = {
  draft: { label: "Szkic", tone: "neutral" },
  submitted: { label: "Przesłana", tone: "info" },
  approved: { label: "Zatwierdzona", tone: "success" },
  superseded: { label: "Zastąpiona", tone: "neutral" },
};

/** The version in force, for its filter. */
export type CurrentStatus = "compliant" | "not-compliant" | "none";
export const CURRENT_STATUS: StatusOptions<CurrentStatus> = {
  compliant: { label: "Zgodna", tone: "success" },
  "not-compliant": { label: "Niezgodna z aktualnym limitem", tone: "destructive" },
  none: { label: "Brak", tone: "neutral" },
};

/** The version in progress, for its filter. */
export type WorkStatus = "draft" | "submitted" | "none";
export const WORK_STATUS: StatusOptions<WorkStatus> = {
  draft: VERSION_STATE.draft,
  submitted: VERSION_STATE.submitted,
  none: { label: "Brak", tone: "neutral" },
};

/** The flag of FR-25, next to the version in force. */
export const NOT_COMPLIANT = CURRENT_STATUS["not-compliant"].label;

export const options = <T extends string>(labels: StatusOptions<T>) =>
  (Object.entries(labels) as Array<[T, { label: string }]>).map(([value, { label }]) => ({ value, label }));

/** A share or a total in % w/w with 3 decimals, in Polish format (NFR-01): "72,230". */
export const shareText = (format: { number: (value: number, options?: Intl.NumberFormatOptions) => string }, value: number) =>
  format.number(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 });

/** "Faza A · wodna"; a phase without a description says so. */
export const phaseName = (phase: { letter: string; description: string }) => `Faza ${phase.letter} · ${phase.description || "bez opisu"}`;
