import type { StatusOptions } from "@/components/blocks/data-table";
import type { ApprovalEventType, DeviationState } from "@/domain/approval";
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

/** A deviation request of the open version waiting for the head of R&D, for its filter (US-05, spec FR-013). */
export type DeviationStatus = "pending" | "none";
export const DEVIATION_STATUS: StatusOptions<DeviationStatus> = {
  pending: { label: "Odstępstwo do decyzji", tone: "warning" },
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
};

export const EVENT_LABEL: Record<ApprovalEventType, string> = {
  submitted: "Przesłana do zatwierdzenia",
  withdrawn: "Wycofana do szkicu",
  returned: "Zwrócona do poprawy",
  "deviation-requested": "Prośba o odstępstwo",
  "deviation-accepted": "Odstępstwo przyjęte",
  "deviation-rejected": "Odstępstwo odrzucone",
  approved: "Zatwierdzona",
};

/** Why a reviewer who edited the version sees no approval actions (BR-09). */
export const FOUR_EYES = "Wersję zatwierdza recenzent, który jej nie edytował.";
export const FOUR_EYES_DEVIATION = "Odstępstwo przyjmuje kierownik R&D, który nie edytował wersji.";
