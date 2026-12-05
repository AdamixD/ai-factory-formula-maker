import { z } from "zod";
import { AcknowledgementSchema, ApprovalEventSchema, DeviationSchema, pendingDeviations } from "./approval";
import { PersonRefSchema } from "./user";

// Formulas and their versions as the prototype shows them (FR-05, FR-21, FR-25, FR-27;
// docs/domain-model.md; specs/006-walking-skeleton/data-model.md). The composition of a version is
// in ./composition.ts (US-03).

export const PRODUCT_TYPES = ["leave-on", "rinse-off"] as const;
export const ProductTypeSchema = z.enum(PRODUCT_TYPES);
export type ProductType = z.infer<typeof ProductTypeSchema>;

/**
 * `not_selected`: a variant closed when another variant of its version was approved (BR-25; US-06).
 * `discarded`: a draft variant its author discarded; kept on record without composition (BR-26; US-09
 * research R1).
 */
export const VERSION_STATES = ["draft", "submitted", "approved", "superseded", "not_selected", "discarded"] as const;
export const VersionStateSchema = z.enum(VERSION_STATES);
export type VersionState = z.infer<typeof VersionStateSchema>;

/** A formula number such as KN-07 or ŻM-04: letters, a hyphen, digits (unique, never changed, BR-12). */
export const FormulaNumberSchema = z.string().regex(/^\p{Lu}{1,4}-\d{1,4}$/u);

/** A new formula: the number in capitals without surrounding spaces (FR-06, BR-12; specs/014-formula-editor/data-model.md). */
export const FormulaInputSchema = z.object({
  number: z
    .string()
    .transform((value) => value.trim().toUpperCase())
    .pipe(z.string().min(1, "Podaj numer receptury").regex(/^\p{Lu}{1,4}-\d{1,4}$/u, "Numer to litery, myślnik i cyfry, np. KN-08")),
  name: z.string().trim().min(1, "Podaj nazwę receptury").max(120, "Najwyżej 120 znaków"),
  productType: ProductTypeSchema,
});
export type FormulaInput = z.infer<typeof FormulaInputSchema>;

export const FormulaVersionSchema = z
  .object({
    version: z.number().int().min(1),
    /** A…Z for every variant (US-06); null only for versions approved before variants existed (specs/029-parallel-variants research R2). */
    letter: z.string().regex(/^[A-Z]$/).nullable(),
    state: VersionStateSchema,
    /** Selects the limits of the check; changed only on a draft by its author (FR-27, BR-11). */
    productType: ProductTypeSchema,
    author: PersonRefSchema,
    createdAt: z.iso.date(),
    changedAt: z.iso.date(),
    approver: PersonRefSchema.nullable(),
    approvedAt: z.iso.date().nullable(),
    /** Approved with an accepted deviation from an internal limit (FR-15). */
    deviationAccepted: z.boolean(),
    /** Compliance flag: exceeds a limit changed after approval; computed by the API on every read (FR-25, BR-16). */
    notCompliant: z.boolean(),
    /** Everyone who changed the composition or the product type, the author first (US-05 spec FR-011, BR-09). */
    editors: z.array(PersonRefSchema),
    /** The latest deviation request per ingredient and its decision (FR-15; US-05 research R2). */
    deviations: z.array(DeviationSchema),
    /** Submissions, withdrawals, returns, deviation requests and decisions, approval; oldest first (NFR-02). */
    history: z.array(ApprovalEventSchema),
    /** The approver's warning acknowledgements (FR-29). */
    acknowledgements: z.array(AcknowledgementSchema),
  })
  .refine((v) => (v.state === "approved" || v.state === "superseded") === (v.approver !== null && v.approvedAt !== null), {
    message: "An approved or superseded version has an approver and an approval date; others have neither",
  })
  .refine((v) => v.letter !== null || v.state === "approved" || v.state === "superseded", {
    message: "A draft, submitted, not-selected or discarded version is a variant with a letter (US-06)",
  });
export type FormulaVersion = z.infer<typeof FormulaVersionSchema>;

type Identified = Pick<FormulaVersion, "version" | "letter">;

/** A version key: the number and, for a variant, its letter ("3B", "2"; research R1). */
export const VERSION_KEY = /^(\d{1,3})([A-Z]?)$/;

/** The number and letter of a version key; null for anything else. */
export function parseVersionKey(key: string): Identified | null {
  const match = VERSION_KEY.exec(key);
  return match ? { version: Number(match[1]), letter: match[2] || null } : null;
}

/** A draft or submitted version: an open variant (FR-32). */
export function isOpen(v: Pick<FormulaVersion, "state">): v is Pick<FormulaVersion, "state"> & { state: "draft" | "submitted" } {
  return v.state === "draft" || v.state === "submitted";
}

/** The key of a version in addresses and paths: "3B", or "2" for a version without a letter (research R1). */
export function versionKey(v: Identified): string {
  return `${v.version}${v.letter ?? ""}`;
}

/** The name of a version: "v3" once approved or superseded, otherwise "v3 A" (spec Clarification 1). */
export function versionName(v: Identified & Pick<FormulaVersion, "state">): string {
  return v.letter && v.state !== "approved" && v.state !== "superseded" ? `v${v.version} ${v.letter}` : `v${v.version}`;
}

/** The variant an approved or superseded version was, for "Wersje" and "Historia": "wariant B"; null otherwise. */
export function variantNote(v: Identified & Pick<FormulaVersion, "state">): string | null {
  return v.letter && (v.state === "approved" || v.state === "superseded") ? `wariant ${v.letter}` : null;
}

/** The version of a formula with a key; undefined when it has none. */
export function findVersion<V extends Identified>(formula: { versions: readonly V[] }, key: string): V | undefined {
  return formula.versions.find((v) => versionKey(v) === key);
}

/** A discarded variant: on record in "Wersje", never shown, chosen or compared (BR-26; US-09 research R6). */
export const isDiscarded = (v: Pick<FormulaVersion, "state">): boolean => v.state === "discarded";

/** The versions that can be shown: every version but the discarded ones. */
export function shownVersions<V extends Pick<FormulaVersion, "state">>(versions: readonly V[]): V[] {
  return versions.filter((v) => !isDiscarded(v));
}

/** The version with a key that can be shown; undefined for an unknown or discarded one (US-09 research R6). */
export function findShownVersion<V extends Identified & Pick<FormulaVersion, "state">>(formula: { versions: readonly V[] }, key: string): V | undefined {
  const version = findVersion(formula, key);
  return version && !isDiscarded(version) ? version : undefined;
}

export const FormulaSchema = z
  .object({
    number: FormulaNumberSchema,
    name: z.string().trim().min(1),
    /** Newest first. */
    versions: z.array(FormulaVersionSchema).min(1),
  })
  .refine((f) => new Set(f.versions.filter(isOpen).map((v) => v.version)).size <= 1, {
    message: "A formula has open variants of one version number at a time (BR-10)",
  })
  .refine(
    (f) => {
      const approved = f.versions.filter((v) => v.state === "approved" || v.state === "superseded").map((v) => v.version);
      return f.versions.filter(isOpen).every((o) => o.version === Math.max(0, ...approved) + 1);
    },
    { message: "Open variants belong to the version number after the latest approved one (BR-10, BR-25)" },
  )
  .refine((f) => new Set(f.versions.map(versionKey)).size === f.versions.length, {
    message: "Each version of a formula has its own number and letter (BR-10)",
  })
  .refine((f) => f.versions.filter((v) => v.state === "approved").length <= 1, {
    message: "A formula has at most one approved current version",
  })
  .refine((f) => f.versions.some((v) => v.state !== "discarded"), {
    message: "A formula whose versions are all discarded is itself discarded (BR-26)",
  });
export type Formula = z.infer<typeof FormulaSchema>;

/** What a variant waits for on the list (US-05 research R8): a deviation decision, a reviewer, or its author. */
export const WORK_STATES = ["deviation", "submitted", "draft"] as const;
export type WorkState = (typeof WORK_STATES)[number];

export const FormulaSummarySchema = z.object({
  number: FormulaNumberSchema,
  name: z.string(),
  /** The product type of the version in force, otherwise of the open variant changed last (FR-27). */
  productType: ProductTypeSchema,
  /** The version in force (the approved one). */
  current: z.object({ version: z.number().int().min(1), approvedAt: z.iso.date(), notCompliant: z.boolean() }).nullable(),
  /**
   * The open variants (specs/029-parallel-variants research R6): their number, the letter of a single
   * variant, how many there are, the furthest state and every work value; null without one, and
   * always for marketing.
   */
  inProgress: z
    .object({
      version: z.number().int().min(1),
      letter: z.string().nullable(),
      count: z.number().int().min(1),
      state: z.enum(["draft", "submitted"]),
      states: z.array(z.enum(WORK_STATES)).min(1),
    })
    .nullable(),
  /** Authors of the open variants, comma-separated, otherwise of the version in force; null for marketing. */
  author: z.string().nullable(),
  /** Last change of an open variant, otherwise the approval date of the version in force. */
  changedAt: z.iso.date().nullable(),
  /** An open variant has a deviation request waiting for the head of R&D; false for marketing (US-05 spec FR-013). */
  deviationPending: z.boolean(),
});
export const FormulaSummaryListSchema = z.array(FormulaSummarySchema);
export type FormulaSummary = z.infer<typeof FormulaSummarySchema>;

/** The open variants, changed last first (then the highest letter). */
export function openVariants<V extends Pick<FormulaVersion, "state" | "changedAt" | "letter">>(versions: readonly V[]): V[] {
  return versions.filter(isOpen).sort((a, b) => b.changedAt.localeCompare(a.changedAt) || (b.letter ?? "").localeCompare(a.letter ?? ""));
}

/**
 * What a variant waits for (US-05 research R8): its state, and a deviation decision while a request
 * waits – the variant matches both filter values (T-03, #27 R3-3).
 */
export const workStatesOf = (v: FormulaVersion): WorkState[] => [
  ...(pendingDeviations(v).length > 0 ? (["deviation"] as const) : []),
  v.state === "submitted" ? "submitted" : "draft",
];

/** What the formula list shows for a formula (specs/006-walking-skeleton/data-model.md; specs/029-parallel-variants research R6). */
export function summaryOf(formula: Formula, options: { withWork: boolean }): FormulaSummary {
  const approved = formula.versions.find((v) => v.state === "approved");
  const allOpen = openVariants(formula.versions);
  const open = options.withWork ? allOpen : [];
  const current = approved?.approvedAt ? { version: approved.version, approvedAt: approved.approvedAt, notCompliant: approved.notCompliant } : null;
  const first = open[0];
  const states = WORK_STATES.filter((state) => open.some((v) => workStatesOf(v).includes(state)));
  const inProgress = first
    ? {
        version: first.version,
        letter: open.length === 1 ? first.letter : null,
        count: open.length,
        state: open.some((v) => v.state === "submitted") ? ("submitted" as const) : ("draft" as const),
        states,
      }
    : null;
  const authors = [...new Set(open.map((v) => v.author.name))].join(", ");
  return {
    number: formula.number,
    name: formula.name,
    productType: (approved ?? allOpen[0] ?? shownVersions(formula.versions)[0] ?? formula.versions[0])!.productType,
    current,
    inProgress,
    author: options.withWork ? authors || (approved?.author.name ?? null) : null,
    changedAt: first?.changedAt ?? current?.approvedAt ?? null,
    deviationPending: states.includes("deviation"),
  };
}

/** The versions a viewer may see: marketing sees only versions that were approved (FR-21). */
export function visibleVersions(formula: Formula, options: { withWork: boolean }): FormulaVersion[] {
  if (options.withWork) return formula.versions;
  // Marketing sees no work in progress: no editors, deviations or acknowledgements, only the approval (US-05 research R4).
  return formula.versions
    .filter((v) => v.state === "approved" || v.state === "superseded")
    // Nor the variants: an approved version is "v3" without "wariant B" (spec US-4 scenario 5).
    .map((v) => ({ ...v, letter: null, editors: [], deviations: [], acknowledgements: [], history: v.history.filter((e) => e.type === "approved").map((e) => ({ ...e, acknowledged: [] })) }));
}
