import { HttpResponse, http } from "msw";
import { z } from "zod";
import {
  approvalBlocks,
  CommentSchema,
  type Deviation,
  DeviationDecisionInputSchema,
  deviationRequestRefusal,
  mayAuthor,
  mayDecideDeviation,
  mayReview,
  pendingDeviations,
  submissionRefusal,
  type VersionEvent,
  warningsToAcknowledge,
} from "@/domain/approval";
import { type Formula, type FormulaVersion, isOpen, versionName } from "@/domain/formula";
import type { UserRef } from "@/domain/user";
import { closedByApproval } from "@/domain/variant";
import { appliedLimitsNow, changeVersions, checkOf, compositionOf, newId, store, versionById } from "../store";
import { authorise, forbidden, notFound, now, parse, provisional, refused } from "./http";

// The approval of a formula version as contracts/openapi.yaml has it (FR-12…FR-15, FR-29, FR-32;
// submitFormulaVersion, withdrawFormulaVersion, approveFormulaVersion, returnFormulaVersion,
// requestDeviation, decideDeviation). Each answers the version after the step with its flags; a
// step the version's current state does not allow answers 409, so nobody acts on a stale page.
// Approving one variant supersedes the version in force and closes the other variants of its
// version as not selected (BR-25). The 409 codes of these planned operations (x-planned: US-13)
// other than the vector's are provisional (`provisional`, ./http.ts): the prototype's proposal for
// US-13's grilling, never contract codes (specs/102-prototype-contract research R6).

const ApprovalInputSchema = z.object({ acknowledgedIngredientIds: z.array(z.uuid()) });
const CommentInputSchema = z.object({ commentDesc: CommentSchema });
const DeviationInputSchema = z.object({ ingredientId: z.uuid(), justificationDesc: CommentSchema });

const TOTAL_CODES = { missing: "total-missing", excess: "total-excess", overflow: "total-overflow" } as const;

const ref = (user: UserRef): UserRef => ({ id: user.id, userName: user.userName });

/** Changes one version (and, through `others`, the rest of its formula) and answers it with its flags. */
function answer(formula: Formula, version: FormulaVersion, change: (v: FormulaVersion) => FormulaVersion, others: (v: FormulaVersion) => FormulaVersion = (v) => v, status = 200): Response {
  const changed = changeVersions(formula.id, (versions) => versions.map((v) => (v.id === version.id ? change(v) : others(v))));
  return HttpResponse.json(changed?.versions.find((v) => v.id === version.id), { status });
}

const withEvent = (v: FormulaVersion, event: VersionEvent): FormulaVersion => ({ ...v, history: [...v.history, event] });

const found = (params: Record<string, unknown>) => versionById(String(params.formulaVersionId));

const notSubmitted = () => provisional("version-not-submitted", "The version is not submitted.");

export const approvalHandlers = [
  // submit and withdraw (FR-12, BR-01)
  http.post("/v1/formula-versions/:formulaVersionId/submit", ({ params }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const target = found(params);
    if (!target) return notFound("formula version");
    if (!mayAuthor(user, target.version)) return forbidden("Only the author submits a version.");
    if (target.version.versionStatusCode !== "draft") return provisional("version-not-draft", "The version is not a draft.");
    const composition = compositionOf(target.version);
    if (!composition) return notFound("formula version");
    const refusal = submissionRefusal(composition.total);
    if (refusal && composition.total.status !== "within") return refused(TOTAL_CODES[composition.total.status], `The total is ${refusal.totalSharePct} %.`);
    return answer(target.formula, target.version, (v) => withEvent({ ...v, versionStatusCode: "submitted" }, { versionEventTypeCode: "submitted", performedBy: ref(user), eventTs: now() }));
  }),
  http.post("/v1/formula-versions/:formulaVersionId/withdraw", ({ params }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const target = found(params);
    if (!target) return notFound("formula version");
    if (!mayAuthor(user, target.version)) return forbidden("Only the author withdraws a version.");
    if (target.version.versionStatusCode !== "submitted") return notSubmitted();
    return answer(target.formula, target.version, (v) => withEvent({ ...v, versionStatusCode: "draft" }, { versionEventTypeCode: "withdrawn", performedBy: ref(user), eventTs: now() }));
  }),

  // approve or return (FR-13, FR-14, FR-29, FR-32; BR-06…BR-09, BR-16, BR-25)
  http.post("/v1/formula-versions/:formulaVersionId/approve", async ({ params, request }) => {
    const user = authorise("Formula.Reviewer");
    if (user instanceof Response) return user;
    const target = found(params);
    if (!target) return notFound("formula version");
    const input = await parse(request, ApprovalInputSchema);
    if (input instanceof Response) return input;
    if (target.version.versionStatusCode !== "submitted") return notSubmitted();
    if (!mayReview(user, target.version)) return forbidden("A reviewer who edited the version does not approve it.");
    const checks = checkOf(target.version);
    if (approvalBlocks(checks, target.version.deviations).length > 0) return provisional("limit-exceeded", "A limit is exceeded without an accepted deviation.");
    const warnings = warningsToAcknowledge(checks);
    if (warnings.some((w) => !input.acknowledgedIngredientIds.includes(w.ingredientId))) {
      return provisional("warning-not-acknowledged", "Every warning of the version is acknowledged.");
    }
    const at = now();
    const by = ref(user);
    store.appliedLimits.set(target.version.id, appliedLimitsNow(target.version));
    // The other variants of the version close as not selected; their pending requests expire (BR-25).
    const closed = new Set(closedByApproval(target.formula, target.version).map((v) => v.id));
    const selected = { id: target.version.id, formulaNum: target.formula.formulaNum, versionName: versionName({ ...target.version, versionStatusCode: "approved" }) };
    const close = (v: FormulaVersion): FormulaVersion => {
      const expired: VersionEvent[] = pendingDeviations(v).map((d) => ({ versionEventTypeCode: "deviation_expired", performedBy: by, eventTs: at, ingredientId: d.ingredientId, inciName: d.inciName }));
      const deviations = v.deviations.map((d): Deviation => (d.deviationStatusCode === "requested" ? { ...d, deviationStatusCode: "expired" } : d));
      return {
        ...v,
        versionStatusCode: "not_selected",
        deviations,
        history: [...v.history, ...expired, { versionEventTypeCode: "not_selected", performedBy: by, eventTs: at, relatedFormulaVersion: selected }],
      };
    };
    return answer(
      target.formula,
      target.version,
      (v) =>
        withEvent(
          {
            ...v,
            versionStatusCode: "approved",
            approvedBy: by,
            approvalTs: at,
            acknowledgements: warnings.map((w) => ({ ingredientId: w.ingredientId, inciName: w.inciName, givenBy: by, acknowledgementTs: at })),
          },
          { versionEventTypeCode: "approved", performedBy: by, eventTs: at, acknowledged: warnings.map((w) => w.inciName) },
        ),
      (v) => (v.versionStatusCode === "approved" ? { ...v, versionStatusCode: "superseded" } : closed.has(v.id) ? close(v) : v),
    );
  }),
  http.post("/v1/formula-versions/:formulaVersionId/return", async ({ params, request }) => {
    const user = authorise("Formula.Reviewer");
    if (user instanceof Response) return user;
    const target = found(params);
    if (!target) return notFound("formula version");
    const input = await parse(request, CommentInputSchema);
    if (input instanceof Response) return input;
    if (target.version.versionStatusCode !== "submitted") return notSubmitted();
    if (!mayReview(user, target.version)) return forbidden("A reviewer who edited the version does not return it.");
    return answer(target.formula, target.version, (v) =>
      withEvent({ ...v, versionStatusCode: "draft" }, { versionEventTypeCode: "returned", performedBy: ref(user), eventTs: now(), commentDesc: input.commentDesc }),
    );
  }),

  // deviations from internal limits (FR-15; BR-06, BR-07)
  http.post("/v1/formula-versions/:formulaVersionId/deviations", async ({ params, request }) => {
    const user = authorise("Formula.Author");
    if (user instanceof Response) return user;
    const target = found(params);
    if (!target) return notFound("formula version");
    const input = await parse(request, DeviationInputSchema);
    if (input instanceof Response) return input;
    if (!mayAuthor(user, target.version)) return forbidden("Only the author requests a deviation.");
    if (!isOpen(target.version)) return provisional("version-not-open", "The version is neither a draft nor submitted.");
    const check = checkOf(target.version).find((c) => c.ingredientId === input.ingredientId);
    if (!check) return provisional("ingredient-not-in-version", "The version holds no such ingredient.");
    const refusal = deviationRequestRefusal(check, target.version.deviations);
    if (refusal === "legal") return provisional("deviation-legal-limit", "A legal limit has no deviation.");
    if (refusal === "not-over") return provisional("deviation-not-needed", "The ingredient is within its internal limit.");
    if (refusal === "pending") return provisional("deviation-pending", "A request for the ingredient waits for a decision.");
    const at = now();
    const deviation: Deviation = {
      id: newId(),
      ingredientId: check.ingredientId,
      inciName: check.inciName,
      deviationStatusCode: "requested",
      ingredientTotalSharePct: check.ingredientTotalSharePct,
      justificationDesc: input.justificationDesc,
      requestedBy: ref(user),
      requestTs: at,
      decidedBy: null,
      decisionTs: null,
      decisionCommentDesc: null,
    };
    return answer(
      target.formula,
      target.version,
      (v) =>
        withEvent(
          { ...v, deviations: [deviation, ...v.deviations.filter((d) => d.ingredientId !== check.ingredientId)] },
          {
            versionEventTypeCode: "deviation_requested",
            performedBy: ref(user),
            eventTs: at,
            ingredientId: check.ingredientId,
            inciName: check.inciName,
            ingredientTotalSharePct: check.ingredientTotalSharePct,
            commentDesc: input.justificationDesc,
          },
        ),
      undefined,
      201,
    );
  }),
  http.post("/v1/deviations/:deviationId/decision", async ({ params, request }) => {
    const user = authorise("Deviation.Decider");
    if (user instanceof Response) return user;
    const target = store.formulas
      .flatMap((formula) => formula.versions.map((version) => ({ formula, version, deviation: version.deviations.find((d) => d.id === params.deviationId) })))
      .find((t) => t.deviation);
    if (!target?.deviation || target.formula.formulaStatusCode !== "in_use") return notFound("deviation");
    const input = await parse(request, DeviationDecisionInputSchema);
    if (input instanceof Response) return input;
    if (!isOpen(target.version)) return provisional("version-not-open", "The version is neither a draft nor submitted.");
    if (!mayDecideDeviation(user, target.version)) return forbidden("A head of R&D who edited the version does not decide its deviations.");
    if (target.deviation.deviationStatusCode !== "requested") return provisional("deviation-not-requested", "The deviation waits for no decision.");
    const comment = input.decisionCommentDesc?.trim() || null;
    const at = now();
    const by = ref(user);
    const { deviation } = target;
    // An accepted deviation covers the ingredient's total at the time of acceptance.
    const check = checkOf(target.version).find((c) => c.ingredientId === deviation.ingredientId);
    const total = input.accepted && check ? check.ingredientTotalSharePct : deviation.ingredientTotalSharePct;
    const event: VersionEvent = input.accepted
      ? { versionEventTypeCode: "deviation_accepted", performedBy: by, eventTs: at, ingredientId: deviation.ingredientId, inciName: deviation.inciName, ingredientTotalSharePct: total }
      : { versionEventTypeCode: "deviation_rejected", performedBy: by, eventTs: at, ingredientId: deviation.ingredientId, inciName: deviation.inciName, commentDesc: comment };
    const decided: Deviation = {
      ...deviation,
      deviationStatusCode: input.accepted ? "accepted" : "rejected",
      ingredientTotalSharePct: total,
      decidedBy: by,
      decisionTs: at,
      decisionCommentDesc: comment,
    };
    return answer(target.formula, target.version, (v) => withEvent({ ...v, deviations: v.deviations.map((d) => (d.id === deviation.id ? decided : d)) }, event));
  }),
];
