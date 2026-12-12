import { z } from "zod";
import { AcknowledgementSchema, DeviationSchema, pendingDeviations, VersionEventSchema } from "./approval";
import { nonBlankText } from "./decimal";
import { ProductTypeSchema } from "./product-type";
import { UserRefSchema } from "./user";

export { PRODUCT_TYPES, type ProductType, ProductTypeSchema } from "./product-type";

// Formulas and their versions (FR-05, FR-06, FR-27, FR-31, FR-32, FR-37; docs/domain-model.md) in
// the shapes of contracts/openapi.yaml (Formula, FormulaVersion, FormulaSummary, FormulaInput).
// The composition of a version is in ./composition.ts.

/**
 * `not_selected`: a variant closed when another variant of its version was approved (BR-25).
 * `discarded`: a draft variant its author discarded; kept on record without composition (BR-26).
 */
export const VERSION_STATES = ["draft", "submitted", "approved", "superseded", "not_selected", "discarded"] as const;
export const VersionStatusSchema = z.enum(VERSION_STATES);
export type VersionStatus = z.infer<typeof VersionStatusSchema>;

const FORMULA_NUMBER = /^[A-ZĄĆĘŁŃÓŚŹŻ]{1,4}-[0-9]{1,4}$/;

/** A formula number such as KN-07 or ŻM-04: letters, a hyphen, digits (unique, never reused, BR-12). */
export const FormulaNumberSchema = z.string().regex(FORMULA_NUMBER);

/** A formula's name: not blank, stored without outer whitespace (FR-06; vector `formula-name`). */
export const FormulaNameSchema = nonBlankText("formula-name-blank", "Podaj nazwę receptury", 120);

/** A new formula or a copy: the number in capitals without surrounding spaces (FR-06, FR-22, BR-12). */
export const FormulaInputSchema = z.object({
  formulaNum: z
    .string()
    .transform((value) => value.trim().toUpperCase())
    .pipe(z.string().min(1, "Podaj numer receptury").regex(FORMULA_NUMBER, "Numer to litery, myślnik i cyfry, np. KN-08")),
  formulaName: FormulaNameSchema,
  productTypeCode: ProductTypeSchema,
});
export type FormulaInput = z.infer<typeof FormulaInputSchema>;

const Timestamp = z.iso.datetime({ offset: true });

export const FormulaVersionSchema = z
  .object({
    id: z.uuid(),
    versionSeqNum: z.number().int().min(1),
    /** A…Z for every variant; null for versions approved before variants existed and for a marketing viewer (BR-19). */
    variantLetterCode: z.string().regex(/^[A-Z]$/).nullable(),
    versionStatusCode: VersionStatusSchema,
    /** Selects the limits of the check; changed only on a draft by its author (FR-27, BR-11). */
    productTypeCode: ProductTypeSchema,
    author: UserRefSchema,
    auditCreateTs: Timestamp,
    lastChangeTs: Timestamp,
    approvedBy: UserRefSchema.nullable(),
    approvalTs: Timestamp.nullable(),
    discardedBy: UserRefSchema.nullish(),
    discardTs: Timestamp.nullish(),
    /** The version the variant was started from (FR-32). */
    sourceFormulaVersionId: z.uuid().nullish(),
    /** The compliance flag of a version in force: it exceeds a limit lowered after its approval (FR-37, BR-16). */
    notCompliantFlag: z.boolean(),
    /** The author and everyone who changed the composition or the product type (BR-09). */
    editors: z.array(UserRefSchema),
    /** The deviation requests, latest first (FR-15). */
    deviations: z.array(DeviationSchema),
    /** The approver's warning acknowledgements (FR-29). */
    acknowledgements: z.array(AcknowledgementSchema),
    /** Oldest first (NFR-02). */
    history: z.array(VersionEventSchema),
  })
  .refine((v) => mayHaveSheet(v) === (v.approvedBy !== null && v.approvalTs !== null), {
    message: "An approved or superseded version has an approver and an approval time; others have neither",
  });
export type FormulaVersion = z.infer<typeof FormulaVersionSchema>;

/** A version that was approved: the one in force or a superseded one (BR-20). */
export function mayHaveSheet(version: { versionStatusCode: VersionStatus } | undefined): boolean {
  return version?.versionStatusCode === "approved" || version?.versionStatusCode === "superseded";
}

type Named = Pick<FormulaVersion, "versionSeqNum" | "variantLetterCode" | "versionStatusCode">;

/** A draft or submitted version: an open variant (FR-32). */
export function isOpen<V extends Pick<FormulaVersion, "versionStatusCode">>(v: V): v is V & { versionStatusCode: "draft" | "submitted" } {
  return v.versionStatusCode === "draft" || v.versionStatusCode === "submitted";
}

/** The name of a version: "v3" once approved or superseded, otherwise "v3 A". */
export function versionName(v: Named): string {
  return v.variantLetterCode && !mayHaveSheet(v) ? `v${v.versionSeqNum} ${v.variantLetterCode}` : `v${v.versionSeqNum}`;
}

/** The variant an approved or superseded version was, for "Wersje" and "Historia": "wariant B"; null otherwise. */
export function variantNote(v: Named): string | null {
  return v.variantLetterCode && mayHaveSheet(v) ? `wariant ${v.variantLetterCode}` : null;
}

/** Approved with an accepted deviation from an internal limit (the mark "Z odstępstwem", FR-15). */
export const approvedWithDeviation = (v: Pick<FormulaVersion, "versionStatusCode" | "deviations">): boolean =>
  mayHaveSheet(v) && v.deviations.some((d) => d.deviationStatusCode === "accepted");

/** A formula with one of its versions as an operation answered it. */
export function withVersion<F extends { versions: readonly FormulaVersion[] }>(formula: F, version: FormulaVersion): F {
  return { ...formula, versions: formula.versions.map((v) => (v.id === version.id ? version : v)) };
}

/** The version of a formula with an id; undefined when it has none. */
export function findVersion<V extends { id: string }>(formula: { versions: readonly V[] }, id: string): V | undefined {
  return formula.versions.find((v) => v.id === id);
}

/** A discarded variant: on record in "Wersje", never shown, chosen or compared (BR-26). */
export const isDiscarded = (v: Pick<FormulaVersion, "versionStatusCode">): boolean => v.versionStatusCode === "discarded";

/** The versions that can be shown: every version but the discarded ones. */
export function shownVersions<V extends Pick<FormulaVersion, "versionStatusCode">>(versions: readonly V[]): V[] {
  return versions.filter((v) => !isDiscarded(v));
}

/** The version with an id that can be shown; undefined for an unknown or discarded one. */
export function findShownVersion<V extends { id: string } & Pick<FormulaVersion, "versionStatusCode">>(formula: { versions: readonly V[] }, id: string): V | undefined {
  const version = findVersion(formula, id);
  return version && !isDiscarded(version) ? version : undefined;
}

export const FormulaCopySourceSchema = z.object({ formulaNum: FormulaNumberSchema, versionName: z.string().min(1) });

export const FormulaSchema = z
  .object({
    id: z.uuid(),
    formulaNum: FormulaNumberSchema,
    formulaName: z.string().min(1).max(120),
    formulaStatusCode: z.enum(["in_use", "discarded"]),
    /** The formula number and version name of a copy's source (FR-22, BR-26); null for a formula created new. */
    copiedFrom: FormulaCopySourceSchema.nullable(),
    /** Newest first. */
    versions: z.array(FormulaVersionSchema).min(1),
  })
  .refine((f) => new Set(f.versions.filter(isOpen).map((v) => v.versionSeqNum)).size <= 1, {
    message: "A formula has open variants of one version number at a time (BR-10)",
  })
  .refine((f) => new Set(f.versions.map((v) => `${v.versionSeqNum}${v.variantLetterCode ?? ""}`)).size === f.versions.length, {
    message: "Each version of a formula has its own number and letter (BR-10)",
  })
  .refine((f) => f.versions.filter((v) => v.versionStatusCode === "approved").length <= 1, {
    message: "A formula has at most one approved current version",
  });
export type Formula = z.infer<typeof FormulaSchema>;

/** What a variant waits for on the list: a deviation decision, a reviewer, or its author. */
export const WORK_STATES = ["deviation", "submitted", "draft"] as const;
export type WorkState = (typeof WORK_STATES)[number];

export const FormulaSummarySchema = z.object({
  id: z.uuid(),
  formulaNum: FormulaNumberSchema,
  formulaName: z.string(),
  /** The product type of the version in force, otherwise of the open variant changed last (FR-27). */
  productTypeCode: ProductTypeSchema,
  /** The version in force. */
  current: z.object({ versionSeqNum: z.number().int().min(1), approvalTs: Timestamp, notCompliantFlag: z.boolean() }).nullable(),
  /** The open variants: their number, the letter of a single one, how many, the furthest state and every work value; null for a marketing viewer. */
  inProgress: z
    .object({
      versionSeqNum: z.number().int().min(1),
      variantLetterCode: z.string().regex(/^[A-Z]$/).nullable(),
      count: z.number().int().min(1),
      versionStatusCode: z.enum(["draft", "submitted"]),
      workStates: z.array(z.enum(WORK_STATES)).min(1),
    })
    .nullable(),
  /** Authors of the open variants, otherwise of the version in force; null for a marketing viewer. */
  author: z.string().nullable(),
  /** Last change of an open variant, otherwise the approval of the version in force. */
  lastChangeTs: Timestamp.nullable(),
  /** An open variant has a deviation request waiting for the head of R&D; false for a marketing viewer. */
  deviationPending: z.boolean(),
});
export const FormulaSummaryListSchema = z.array(FormulaSummarySchema);
export type FormulaSummary = z.infer<typeof FormulaSummarySchema>;

/** The open variants, changed last first (then the highest letter). */
export function openVariants<V extends Pick<FormulaVersion, "versionStatusCode" | "lastChangeTs" | "variantLetterCode">>(versions: readonly V[]): V[] {
  return versions.filter(isOpen).sort((a, b) => b.lastChangeTs.localeCompare(a.lastChangeTs) || (b.variantLetterCode ?? "").localeCompare(a.variantLetterCode ?? ""));
}

/** What a variant waits for: its state, and a deviation decision while a request waits (T-03, #27 R3-3). */
export const workStatesOf = (v: FormulaVersion): WorkState[] => [
  ...(pendingDeviations(v).length > 0 ? (["deviation"] as const) : []),
  v.versionStatusCode === "submitted" ? "submitted" : "draft",
];

/** What the formula list shows for a formula; `withWork` is false for a marketing viewer (BR-19). */
export function summaryOf(formula: Formula, options: { withWork: boolean }): FormulaSummary {
  const approved = formula.versions.find((v) => v.versionStatusCode === "approved");
  const allOpen = openVariants(formula.versions);
  const open = options.withWork ? allOpen : [];
  const current = approved?.approvalTs ? { versionSeqNum: approved.versionSeqNum, approvalTs: approved.approvalTs, notCompliantFlag: approved.notCompliantFlag } : null;
  const first = open[0];
  const workStates = WORK_STATES.filter((state) => open.some((v) => workStatesOf(v).includes(state)));
  const inProgress = first
    ? {
        versionSeqNum: first.versionSeqNum,
        variantLetterCode: open.length === 1 ? first.variantLetterCode : null,
        count: open.length,
        versionStatusCode: open.some((v) => v.versionStatusCode === "submitted") ? ("submitted" as const) : ("draft" as const),
        workStates,
      }
    : null;
  const authors = [...new Set(open.map((v) => v.author.userName))].join(", ");
  return {
    id: formula.id,
    formulaNum: formula.formulaNum,
    formulaName: formula.formulaName,
    productTypeCode: (approved ?? allOpen[0] ?? shownVersions(formula.versions)[0] ?? formula.versions[0])!.productTypeCode,
    current,
    inProgress,
    author: options.withWork ? authors || (approved?.author.userName ?? null) : null,
    lastChangeTs: first?.lastChangeTs ?? current?.approvalTs ?? null,
    deviationPending: workStates.includes("deviation"),
  };
}

/** The versions a viewer may see: a marketing viewer sees only approved versions, without variants or work (FR-31, BR-19). */
export function visibleVersions(formula: Formula, options: { withWork: boolean }): FormulaVersion[] {
  if (options.withWork) return formula.versions;
  return formula.versions
    .filter(mayHaveSheet)
    .map((v) => ({
      ...v,
      variantLetterCode: null,
      editors: [],
      deviations: [],
      acknowledgements: [],
      history: v.history.filter((e) => e.versionEventTypeCode === "approved").map((e) => ({ ...e, acknowledged: [] })),
    }));
}
