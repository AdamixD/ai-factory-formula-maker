import { z } from "zod";
import type { Total } from "./composition";
import type { FormulaVersion } from "./formula";
import type { IngredientCheck } from "./limit-check";
import { can, PersonRefSchema, type User } from "./user";

// The approval of a formula version (FR-12…FR-15, FR-29; BR-01, BR-06…BR-09;
// specs/020-version-approval/data-model.md and research.md R1–R3). The mock refuses and the
// screens offer actions with the same rules. Totals are thousandths of a percent (BR-03).

const DateSchema = z.iso.date();

/** One ingredient however its INCI name is cased or spaced, as `inciKey` of ./limit-check (not imported: formula.ts imports this module). */
const inciKey = (inci: string) => inci.trim().toLowerCase();
export const CommentSchema = z.string().trim().min(1, "Wpisz komentarz").max(500, "Najwyżej 500 znaków");

export const DeviationDecisionSchema = z
  .object({ accepted: z.boolean(), by: PersonRefSchema, at: DateSchema, comment: z.string().nullable() })
  .refine((d) => d.accepted || (d.comment ?? "").trim().length > 0, { message: "A rejection has a comment" });

/** The latest deviation request of one ingredient of a version and its decision (research.md R2). */
export const DeviationSchema = z.object({
  inci: z.string().min(1),
  /** The ingredient's total in the version: when requested, then when accepted (spec Clarifications 2). */
  total: z.number().int().min(0),
  justification: CommentSchema,
  requestedBy: PersonRefSchema,
  requestedAt: DateSchema,
  decision: DeviationDecisionSchema.nullable(),
  /** An accepted deviation whose ingredient's total rose above `total`; it stays lapsed (spec FR-010). */
  lapsed: z.boolean(),
  /** A request still waiting when its variant became not selected: never decided (BR-25; glossary "expired deviation request"). */
  expired: z.literal(true).optional(),
});
export type Deviation = z.infer<typeof DeviationSchema>;

const event = <T extends string, S extends z.ZodRawShape>(type: T, shape: S) =>
  z.object({ type: z.literal(type), by: PersonRefSchema, at: DateSchema, ...shape });

/** One step of a version's approval or of its life as a variant, kept for the audit trail (NFR-02). */
export const ApprovalEventSchema = z.discriminatedUnion("type", [
  event("submitted", {}),
  event("withdrawn", {}),
  event("returned", { comment: z.string().min(1) }),
  event("deviation-requested", { inci: z.string(), total: z.number().int(), justification: z.string().min(1) }),
  event("deviation-accepted", { inci: z.string(), total: z.number().int() }),
  event("deviation-rejected", { inci: z.string(), comment: z.string().min(1) }),
  event("approved", { acknowledged: z.array(z.string()) }),
  // US-06 (specs/029-parallel-variants research R3): a variant's start, its closure when another
  // variant of its version is approved, and the expiry of its pending deviation requests then.
  /** `from`: the key of the version the variant was started from (FR-32; research R3). */
  event("created", { from: z.string().min(1) }),
  event("not-selected", { selected: z.string().min(1) }),
  event("deviation-expired", { inci: z.string() }),
  // US-09 (specs/034-copy-take-over-discard research R3): a take-over, a discard and the start of a copy.
  /** `from`: the author before the take-over, who stays among the editors (BR-26). */
  event("taken-over", { from: PersonRefSchema }),
  event("discarded", {}),
  /** The source of a copy: its formula's number and its name when it was copied ("v3 B"; FR-22). */
  event("copied", { formula: z.string().min(1), version: z.string().min(1) }),
]);
export type ApprovalEvent = z.infer<typeof ApprovalEventSchema>;
export type ApprovalEventType = ApprovalEvent["type"];

/** The approver's acknowledgement of one ingredient with a missing limit or a text condition (FR-29, BR-08). */
export const AcknowledgementSchema = z.object({ inci: z.string(), by: PersonRefSchema, at: DateSchema });
export type Acknowledgement = z.infer<typeof AcknowledgementSchema>;

/** What a submission needs: the total within 100,00 % ±0,01 % (FR-12, BR-01); null when it may be submitted. */
export function submissionRefusal(total: Total): { total: number } | null {
  return total.status === "within" ? null : { total: total.total };
}

type Person = Pick<User, "id" | "role">;
type Version = Pick<FormulaVersion, "state" | "author" | "editors">;

/** The author and everyone who changed the composition or the product type (spec FR-011). */
export const isEditor = (user: Pick<User, "id">, version: Pick<FormulaVersion, "author" | "editors">) =>
  version.author.id === user.id || version.editors.some((e) => e.id === user.id);

/** The author submits and withdraws, and requests deviations (FR-12, FR-15). */
export const mayAuthor = (user: Person | null, version: Pick<FormulaVersion, "author"> | undefined): boolean =>
  Boolean(user && version && version.author.id === user.id && can(user.role, "formulas.edit"));

/** A reviewer who has not edited the version approves or returns it (FR-13, BR-09). */
export const mayReview = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(user && version && version.state === "submitted" && can(user.role, "formulas.review") && !isEditor(user, version));

/** A head of R&D who has not edited the version decides its deviations (FR-15; spec Clarifications 2). */
export const mayDecideDeviation = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(user && version && (version.state === "draft" || version.state === "submitted") && can(user.role, "deviations.decide") && !isEditor(user, version));

export type DeviationState = "pending" | "rejected" | "accepted" | "lapsed" | "expired";

/** A deviation's state: an accepted one lapses for good when the ingredient's total rises above it (spec FR-010). */
export function deviationState(deviation: Deviation, currentTotal: number | undefined): DeviationState {
  if (deviation.expired) return "expired";
  if (!deviation.decision) return "pending";
  if (!deviation.decision.accepted) return "rejected";
  return deviation.lapsed || (currentTotal !== undefined && currentTotal > deviation.total) ? "lapsed" : "accepted";
}

/** The deviations after a change of the composition: an accepted one whose total rose lapses (spec FR-010). */
export function withLapses(deviations: readonly Deviation[], totalOf: (inci: string) => number | undefined): Deviation[] {
  return deviations.map((d) => (d.decision?.accepted && !d.lapsed && (totalOf(d.inci) ?? 0) > d.total ? { ...d, lapsed: true } : d));
}

export const deviationOf = (deviations: readonly Deviation[], inci: string): Deviation | undefined =>
  deviations.find((d) => inciKey(d.inci) === inciKey(inci));

export type ApprovalBlock =
  | { kind: "legal"; inci: string; limit: number }
  | { kind: "internal"; inci: string; limit: number; deviation: Exclude<DeviationState, "accepted"> | null };

/** What refuses approval: a legal excess always, an internal one without a valid accepted deviation (FR-14; BR-06, BR-07). */
export function approvalBlocks(checks: readonly IngredientCheck[], deviations: readonly Deviation[]): ApprovalBlock[] {
  return checks.flatMap((check): ApprovalBlock[] => {
    if (!check.exceeded) return [];
    if (check.exceeded.kind === "legal") return [{ kind: "legal", inci: check.inci, limit: check.exceeded.value }];
    const deviation = deviationOf(deviations, check.inci);
    const state = deviation ? deviationState(deviation, check.total) : null;
    return state === "accepted" ? [] : [{ kind: "internal", inci: check.inci, limit: check.exceeded.value, deviation: state }];
  });
}

/** The ingredients whose missing limit or text condition the approver acknowledges one by one (FR-29). */
export const warningsToAcknowledge = (checks: readonly IngredientCheck[]): string[] => checks.filter((c) => c.warning).map((c) => c.inci);

/** Whether approval leans on an accepted deviation (the mark "Z odstępstwem" of US-04). */
export const approvedWithDeviation = (checks: readonly IngredientCheck[], deviations: readonly Deviation[]): boolean =>
  checks.some((c) => c.exceeded?.kind === "internal" && deviationOf(deviations, c.inci)?.decision?.accepted === true);

export type DeviationRequestRefusal = "not-over" | "legal" | "pending";

/** Why no deviation can be requested for an ingredient; null when it can (FR-15; spec FR-008). */
export function deviationRequestRefusal(check: IngredientCheck, deviations: readonly Deviation[]): DeviationRequestRefusal | null {
  if (check.exceeded?.kind === "legal") return "legal";
  if (check.exceeded?.kind !== "internal") return "not-over";
  const deviation = deviationOf(deviations, check.inci);
  if (!deviation) return null;
  const state = deviationState(deviation, check.total);
  return state === "pending" ? "pending" : state === "accepted" ? "not-over" : null;
}

/** The comment of the last return of a draft, shown until the next submission (spec FR-007). */
export function returnComment(version: Pick<FormulaVersion, "state" | "history">): Extract<ApprovalEvent, { type: "returned" }> | null {
  if (version.state !== "draft") return null;
  const last = [...version.history].reverse().find((e) => e.type === "submitted" || e.type === "returned");
  return last?.type === "returned" ? last : null;
}

/** The requests waiting for the head of R&D: undecided and not expired with their variant (BR-25). */
export const pendingDeviations = (version: Pick<FormulaVersion, "deviations">): Deviation[] => version.deviations.filter((d) => !d.decision && !d.expired);
