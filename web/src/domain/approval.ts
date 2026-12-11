import { z } from "zod";
import type { Total } from "./composition";
import { nonBlankText, SharePercentSchema, thousandthsOf } from "./decimal";
import type { FormulaVersion } from "./formula";
import { inciKey } from "./ingredient";
import type { IngredientCheck } from "./limit-check";
import { type CurrentUser, hasRole, UserRefSchema } from "./user";

// The approval of a formula version (FR-12…FR-15, FR-29; BR-01, BR-06…BR-09) in the shapes of
// contracts/openapi.yaml (Deviation, VersionEvent, Acknowledgement, DeviationDecisionInput). The
// mock refuses and the screens offer actions with the same rules. Totals compare in thousandths
// of a percent (BR-03).

const Timestamp = z.iso.datetime({ offset: true });

/** A return's comment or a deviation's justification: not blank, stored without outer whitespace, at most 500 characters (vector `approval-text`). */
export const CommentSchema = nonBlankText("approval-text-blank", "Wpisz komentarz", 500);

export const DEVIATION_STATES = ["requested", "accepted", "rejected", "lapsed", "expired"] as const;
export type DeviationStatus = (typeof DEVIATION_STATES)[number];

/** A deviation request of one ingredient of a version and its decision (contract Deviation). */
export const DeviationSchema = z.object({
  id: z.uuid(),
  ingredientId: z.uuid(),
  inciName: z.string().min(1),
  /**
   * `lapsed`: accepted, then the ingredient's total rose above `ingredientTotalSharePct`, for good;
   * `expired`: still waiting when its variant became not selected, never decided (BR-25).
   */
  deviationStatusCode: z.enum(DEVIATION_STATES),
  /** The ingredient's total in the version: when requested, then when accepted. */
  ingredientTotalSharePct: SharePercentSchema,
  justificationDesc: z.string().min(1).max(500),
  requestedBy: UserRefSchema,
  requestTs: Timestamp,
  decidedBy: UserRefSchema.nullable(),
  decisionTs: Timestamp.nullable(),
  decisionCommentDesc: z.string().min(1).max(500).nullable(),
});
export type Deviation = z.infer<typeof DeviationSchema>;

/** A decision on a deviation: a rejection needs a comment (FR-15; vector `decision-comment`). */
export const DeviationDecisionInputSchema = z
  .object({ accepted: z.boolean(), decisionCommentDesc: z.string().max(500, "Najwyżej 500 znaków").nullish() })
  .superRefine((input, ctx) => {
    if (!input.accepted && (input.decisionCommentDesc ?? "").trim() === "") {
      ctx.addIssue({ code: "custom", path: ["decisionCommentDesc"], message: "Wpisz komentarz", params: { code: "decision-comment-missing" } });
    }
  });
export type DeviationDecisionInput = z.infer<typeof DeviationDecisionInputSchema>;

export const VERSION_EVENT_TYPES = [
  "created",
  "copied",
  "submitted",
  "withdrawn",
  "returned",
  "deviation_requested",
  "deviation_accepted",
  "deviation_rejected",
  "deviation_expired",
  "approved",
  "superseded",
  "not_selected",
  "taken_over",
  "discarded",
] as const;
export type VersionEventType = (typeof VERSION_EVENT_TYPES)[number];

/** A version a history entry refers to, with its formula number and version name. */
export const RelatedFormulaVersionSchema = z.object({ id: z.uuid(), formulaNum: z.string(), versionName: z.string() });

/**
 * One step in the life of a version (contract VersionEvent; NFR-02). `commentDesc`: the return's
 * comment, a request's justification or a rejection's comment; `relatedFormulaVersion`: the version
 * a variant was started or copied from, or the variant approved instead; `previousAuthor`: the
 * author before a take-over, who stays among the editors (BR-26).
 */
export const VersionEventSchema = z.object({
  versionEventTypeCode: z.enum(VERSION_EVENT_TYPES),
  performedBy: UserRefSchema,
  eventTs: Timestamp,
  commentDesc: z.string().max(500).nullish(),
  ingredientId: z.uuid().nullish(),
  inciName: z.string().nullish(),
  ingredientTotalSharePct: SharePercentSchema.nullish(),
  relatedFormulaVersion: RelatedFormulaVersionSchema.nullish(),
  previousAuthor: UserRefSchema.nullish(),
  acknowledged: z.array(z.string()).optional(),
});
export type VersionEvent = z.infer<typeof VersionEventSchema>;

/** The approver's acknowledgement of one ingredient with a missing limit or a text condition (FR-29, BR-08). */
export const AcknowledgementSchema = z.object({ ingredientId: z.uuid(), inciName: z.string(), givenBy: UserRefSchema, acknowledgementTs: Timestamp });
export type Acknowledgement = z.infer<typeof AcknowledgementSchema>;

/** What a submission needs: the total within 100 % ±0.01 % (FR-12, BR-01); null when it may be submitted. */
export function submissionRefusal(total: Total): { totalSharePct: string } | null {
  return total.status === "within" ? null : { totalSharePct: total.totalSharePct };
}

type Person = Pick<CurrentUser, "id" | "roles">;
type Version = Pick<FormulaVersion, "versionStatusCode" | "author" | "editors">;

/** The author and everyone who changed the composition or the product type (BR-09). */
export const isEditor = (user: Pick<CurrentUser, "id">, version: Pick<FormulaVersion, "author" | "editors">) =>
  version.author.id === user.id || version.editors.some((e) => e.id === user.id);

/** The author submits and withdraws, and requests deviations (FR-12, FR-15). */
export const mayAuthor = (user: Person | null, version: Pick<FormulaVersion, "author"> | undefined): boolean =>
  Boolean(user && version && version.author.id === user.id && hasRole(user, "Formula.Author"));

/** A reviewer who has not edited the version approves or returns it (FR-13, BR-09). */
export const mayReview = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(user && version && version.versionStatusCode === "submitted" && hasRole(user, "Formula.Reviewer") && !isEditor(user, version));

/** A head of R&D who has not edited the version decides its deviations (FR-15). */
export const mayDecideDeviation = (user: Person | null, version: Version | undefined): boolean =>
  Boolean(
    user &&
      version &&
      (version.versionStatusCode === "draft" || version.versionStatusCode === "submitted") &&
      hasRole(user, "Deviation.Decider") &&
      !isEditor(user, version),
  );

export type DeviationState = "pending" | "rejected" | "accepted" | "lapsed" | "expired";

/** A deviation's state now: an accepted one lapses for good when the ingredient's total rises above it. */
export function deviationState(deviation: Deviation, currentTotal: number | undefined): DeviationState {
  switch (deviation.deviationStatusCode) {
    case "requested":
      return "pending";
    case "accepted":
      return currentTotal !== undefined && currentTotal > thousandthsOf(deviation.ingredientTotalSharePct) ? "lapsed" : "accepted";
    default:
      return deviation.deviationStatusCode;
  }
}

/** The deviations after a change of the composition: an accepted one whose total rose lapses. */
export function withLapses(deviations: readonly Deviation[], totalOf: (ingredientId: string) => number | undefined): Deviation[] {
  return deviations.map((d) =>
    d.deviationStatusCode === "accepted" && (totalOf(d.ingredientId) ?? 0) > thousandthsOf(d.ingredientTotalSharePct) ? { ...d, deviationStatusCode: "lapsed" as const } : d,
  );
}

/** The latest deviation request of an ingredient (the list is latest first). */
export const deviationOf = (deviations: readonly Deviation[], inciName: string): Deviation | undefined =>
  deviations.find((d) => inciKey(d.inciName) === inciKey(inciName));

export type ApprovalBlock =
  | { kind: "legal"; inciName: string; maxSharePct: string }
  | { kind: "internal"; inciName: string; maxSharePct: string; deviation: Exclude<DeviationState, "accepted"> | null };

/** What refuses approval: a legal excess always, an internal one without a valid accepted deviation (FR-14; BR-06, BR-07). */
export function approvalBlocks(checks: readonly IngredientCheck[], deviations: readonly Deviation[]): ApprovalBlock[] {
  return checks.flatMap((check): ApprovalBlock[] => {
    if (!check.exceeded) return [];
    if (check.exceeded.limitKindCode === "legal") return [{ kind: "legal", inciName: check.inciName, maxSharePct: check.exceeded.maxSharePct }];
    const deviation = deviationOf(deviations, check.inciName);
    const state = deviation ? deviationState(deviation, thousandthsOf(check.ingredientTotalSharePct)) : null;
    return state === "accepted" ? [] : [{ kind: "internal", inciName: check.inciName, maxSharePct: check.exceeded.maxSharePct, deviation: state }];
  });
}

/** The ingredients whose missing limit or text condition the approver acknowledges one by one (FR-29). */
export const warningsToAcknowledge = (checks: readonly IngredientCheck[]): IngredientCheck[] => checks.filter((c) => c.limitWarningCode !== null);

export type DeviationRequestRefusal = "not-over" | "legal" | "pending";

/** Why no deviation can be requested for an ingredient; null when it can (FR-15). */
export function deviationRequestRefusal(check: IngredientCheck, deviations: readonly Deviation[]): DeviationRequestRefusal | null {
  if (check.exceeded?.limitKindCode === "legal") return "legal";
  if (check.exceeded?.limitKindCode !== "internal") return "not-over";
  const deviation = deviationOf(deviations, check.inciName);
  if (!deviation) return null;
  const state = deviationState(deviation, thousandthsOf(check.ingredientTotalSharePct));
  return state === "pending" ? "pending" : state === "accepted" ? "not-over" : null;
}

/** The last return of a draft, whose comment is shown until the next submission. */
export function returnComment(version: Pick<FormulaVersion, "versionStatusCode" | "history">): VersionEvent | null {
  if (version.versionStatusCode !== "draft") return null;
  const last = [...version.history].reverse().find((e) => e.versionEventTypeCode === "submitted" || e.versionEventTypeCode === "returned");
  return last?.versionEventTypeCode === "returned" ? last : null;
}

/** The requests waiting for the head of R&D: undecided and not expired with their variant (BR-25). */
export const pendingDeviations = (version: Pick<FormulaVersion, "deviations">): Deviation[] => version.deviations.filter((d) => d.deviationStatusCode === "requested");
