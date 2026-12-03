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
