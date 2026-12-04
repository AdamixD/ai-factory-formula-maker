import { z } from "zod";
import { AcknowledgementSchema, ApprovalEventSchema, DeviationSchema, pendingDeviations } from "./approval";
import { PersonRefSchema } from "./user";

// Formulas and their versions as the prototype shows them (FR-05, FR-21, FR-25, FR-27;
// docs/domain-model.md; specs/006-walking-skeleton/data-model.md). The composition of a version is
// in ./composition.ts (US-03).

export const PRODUCT_TYPES = ["leave-on", "rinse-off"] as const;
export const ProductTypeSchema = z.enum(PRODUCT_TYPES);
export type ProductType = z.infer<typeof ProductTypeSchema>;

export const VERSION_STATES = ["draft", "submitted", "approved", "superseded"] as const;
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
  });
export type FormulaVersion = z.infer<typeof FormulaVersionSchema>;

export const FormulaSchema = z
  .object({
    number: FormulaNumberSchema,
    name: z.string().trim().min(1),
    /** Newest first. */
    versions: z.array(FormulaVersionSchema).min(1),
  })
  .refine((f) => f.versions.filter((v) => v.state === "draft" || v.state === "submitted").length <= 1, {
    message: "A formula has at most one open version (BR-10)",
  })
  .refine((f) => f.versions.filter((v) => v.state === "approved").length <= 1, {
    message: "A formula has at most one approved current version",
  });
export type Formula = z.infer<typeof FormulaSchema>;

export const FormulaSummarySchema = z.object({
  number: FormulaNumberSchema,
  name: z.string(),
  /** The product type of the version in force, otherwise of the open version (FR-27). */
  productType: ProductTypeSchema,
  /** The version in force (the approved one). */
  current: z.object({ version: z.number().int().min(1), approvedAt: z.iso.date(), notCompliant: z.boolean() }).nullable(),
  /** The open version; null without one, and always for marketing. */
  inProgress: z.object({ version: z.number().int().min(1), state: z.enum(["draft", "submitted"]) }).nullable(),
  /** Author of the open version, otherwise of the version in force; null for marketing. */
  author: z.string().nullable(),
  /** Last change of the open version, otherwise the approval date of the version in force. */
  changedAt: z.iso.date().nullable(),
  /** The open version has a deviation request waiting for the head of R&D; false for marketing (US-05 spec FR-013). */
  deviationPending: z.boolean(),
});
export const FormulaSummaryListSchema = z.array(FormulaSummarySchema);
export type FormulaSummary = z.infer<typeof FormulaSummarySchema>;

/** What the formula list shows for a formula (specs/006-walking-skeleton/data-model.md). */
export function summaryOf(formula: Formula, options: { withWork: boolean }): FormulaSummary {
  const approved = formula.versions.find((v) => v.state === "approved");
  const openVersion = formula.versions.find((v) => v.state === "draft" || v.state === "submitted");
  const open = options.withWork ? openVersion : undefined;
  const current = approved?.approvedAt ? { version: approved.version, approvedAt: approved.approvedAt, notCompliant: approved.notCompliant } : null;
  const inProgress = open && (open.state === "draft" || open.state === "submitted") ? { version: open.version, state: open.state } : null;
  return {
    number: formula.number,
    name: formula.name,
    productType: (approved ?? openVersion ?? formula.versions[0])!.productType,
    current,
    inProgress,
    author: options.withWork ? ((open ?? approved)?.author.name ?? null) : null,
    changedAt: open?.changedAt ?? current?.approvedAt ?? null,
    deviationPending: open ? pendingDeviations(open).length > 0 : false,
  };
}

/** The versions a viewer may see: marketing sees only versions that were approved (FR-21). */
export function visibleVersions(formula: Formula, options: { withWork: boolean }): FormulaVersion[] {
  if (options.withWork) return formula.versions;
  // Marketing sees no work in progress: no editors, deviations or acknowledgements, only the approval (US-05 research R4).
  return formula.versions
    .filter((v) => v.state === "approved" || v.state === "superseded")
    .map((v) => ({ ...v, editors: [], deviations: [], acknowledgements: [], history: v.history.filter((e) => e.type === "approved").map((e) => ({ ...e, acknowledged: [] })) }));
}
