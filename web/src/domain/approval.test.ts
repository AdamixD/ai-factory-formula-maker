import { describe, expect, it } from "vitest";
import { PERSON_IDS } from "@/mocks/data/ids";
import {
  approvalBlocks,
  type Deviation,
  deviationRequestRefusal,
  deviationState,
  isEditor,
  mayAuthor,
  mayDecideDeviation,
  mayReview,
  pendingDeviations,
  returnComment,
  submissionRefusal,
  type VersionEvent,
  warningsToAcknowledge,
  withLapses,
} from "./approval";
import type { Total } from "./composition";
import type { IngredientCheck } from "./ingredient";
import { ROLES_OF_GROUP } from "./user";

// The rules of approval (FR-12…FR-15, FR-29; BR-01, BR-06…BR-09; specs/020-version-approval research R1–R3).

const total = (totalSharePct: string, status: Total["status"]): Total => ({ totalSharePct, status, differenceSharePct: "0", qsSharePct: null });

const person = (id: string, userName: string, group: keyof typeof ROLES_OF_GROUP) => ({ id, userName, roles: [...ROLES_OF_GROUP[group]] });
const anna = person(PERSON_IDS.anna, "Anna Kowal", "senior_technologist");
const piotr = person(PERSON_IDS.piotr, "dr Piotr Nowicki", "head_of_rd");
const tomasz = person(PERSON_IDS.tomasz, "Tomasz Wróbel", "technologist");
const ewa = person(PERSON_IDS.ewa, "Ewa Lis", "regulatory");
const ref = ({ id, userName }: { id: string; userName: string }) => ({ id, userName });

const version = (versionStatusCode: "draft" | "submitted" | "approved", editors = [ref(tomasz)]) => ({ versionStatusCode, author: ref(tomasz), editors });

const PHENOXYETHANOL = "00000007-0000-4000-8000-000000000010";
const check = (inciName: string, ingredientTotalSharePct: string, exceeded: IngredientCheck["exceeded"], limitWarningCode: IngredientCheck["limitWarningCode"] = null): IngredientCheck => ({
  ingredientId: PHENOXYETHANOL,
  inciName,
  ingredientTotalSharePct,
  limit: { appliedLimitStateCode: "number", maxSharePct: "0.8", limitKindCode: "internal", conditions: [] },
  exceeded,
  limitWarningCode,
});

type Decision = Pick<Deviation, "deviationStatusCode" | "decidedBy" | "decisionTs" | "decisionCommentDesc">;
const deviation = (decision: Decision, ingredientTotalSharePct = "0.9"): Deviation => ({
  id: "00000008-0000-4000-8000-000000000099",
  ingredientId: PHENOXYETHANOL,
  inciName: "Phenoxyethanol",
  ingredientTotalSharePct,
  justificationDesc: "Konserwacja.",
  requestedBy: ref(tomasz),
  requestTs: "2026-12-04T10:00:00Z",
  ...decision,
});
const requested: Decision = { deviationStatusCode: "requested", decidedBy: null, decisionTs: null, decisionCommentDesc: null };
const accepted: Decision = { deviationStatusCode: "accepted", decidedBy: ref(piotr), decisionTs: "2026-12-04T11:00:00Z", decisionCommentDesc: null };
const rejected: Decision = { deviationStatusCode: "rejected", decidedBy: ref(piotr), decisionTs: "2026-12-04T11:00:00Z", decisionCommentDesc: "Za wysoko." };
const internalOver = (total: string) => ({ limitKindCode: "internal" as const, maxSharePct: "0.8", excessSharePct: total });

describe("submissionRefusal (BR-01)", () => {
  it("accepts a total within the tolerance and names the total otherwise", () => {
    expect(submissionRefusal(total("99.99", "within"))).toBeNull();
    expect(submissionRefusal(total("99.989", "missing"))).toEqual({ totalSharePct: "99.989" });
    expect(submissionRefusal(total("100.011", "excess"))).toEqual({ totalSharePct: "100.011" });
  });
});

describe("who may act (FR-13, FR-15, BR-09)", () => {
  it("lets the author author and reviewers who did not edit review", () => {
    expect(mayAuthor(tomasz, version("draft"))).toBe(true);
    expect(mayAuthor(anna, version("draft"))).toBe(false);
    expect(mayReview(anna, version("submitted"))).toBe(true);
    expect(mayReview(piotr, version("submitted"))).toBe(true);
    expect(mayReview(anna, version("draft"))).toBe(false);
    expect(mayReview(tomasz, version("submitted"))).toBe(false);
    expect(mayReview(ewa, version("submitted"))).toBe(false);
  });

  it("refuses review and deviation decisions to anyone who edited the version", () => {
    const edited = version("submitted", [ref(tomasz), ref(anna), ref(piotr)]);
    expect(isEditor(anna, edited)).toBe(true);
    expect(mayReview(anna, edited)).toBe(false);
    expect(mayDecideDeviation(piotr, edited)).toBe(false);
    expect(mayDecideDeviation(piotr, version("draft"))).toBe(true);
    expect(mayDecideDeviation(anna, version("draft"))).toBe(false);
    expect(mayDecideDeviation(piotr, version("approved"))).toBe(false);
  });
});

describe("deviations (FR-15; spec FR-010)", () => {
  it("is pending, rejected, accepted, or lapsed when the total rises but not when it falls", () => {
    expect(deviationState(deviation(requested), 900)).toBe("pending");
    expect(deviationState(deviation(rejected), 900)).toBe("rejected");
    expect(deviationState(deviation(accepted), 900)).toBe("accepted");
    expect(deviationState(deviation(accepted), 850)).toBe("accepted");
    expect(deviationState(deviation(accepted), 901)).toBe("lapsed");
  });

  it("expires a request still waiting when its variant is not selected (US-06, BR-25)", () => {
    const expired = deviation({ ...requested, deviationStatusCode: "expired" });
    expect(deviationState(expired, 900)).toBe("expired");
    expect(pendingDeviations({ deviations: [expired, deviation(requested)] })).toHaveLength(1);
  });

  it("keeps a lapse once the total rose, even when it falls back", () => {
    const lapsed = withLapses([deviation(accepted)], () => 950);
    expect(lapsed[0]?.deviationStatusCode).toBe("lapsed");
    expect(deviationState(lapsed[0]!, 900)).toBe("lapsed");
    expect(withLapses([deviation(accepted)], () => 850)[0]?.deviationStatusCode).toBe("accepted");
    expect(withLapses([deviation(requested)], () => 950)[0]?.deviationStatusCode).toBe("requested");
  });

  it("is requested only over an internal and within the legal limit, once at a time", () => {
    const internal = check("Phenoxyethanol", "0.9", internalOver("0.1"));
    expect(deviationRequestRefusal(internal, [])).toBeNull();
    expect(deviationRequestRefusal(internal, [deviation(requested)])).toBe("pending");
    expect(deviationRequestRefusal(internal, [deviation(rejected)])).toBeNull();
    expect(deviationRequestRefusal(internal, [deviation(accepted)])).toBe("not-over");
    expect(deviationRequestRefusal(check("Phenoxyethanol", "0.95", internalOver("0.15")), [deviation(accepted)])).toBeNull();
    expect(deviationRequestRefusal(check("Phenoxyethanol", "1.2", { limitKindCode: "legal", maxSharePct: "1", excessSharePct: "0.2" }), [])).toBe("legal");
    expect(deviationRequestRefusal(check("Glycerin", "5", null), [])).toBe("not-over");
  });
});

describe("approvalBlocks (FR-14; BR-06, BR-07)", () => {
  it("blocks a legal excess always and an internal one without a valid accepted deviation", () => {
    const legal = check("Salicylic Acid", "2.5", { limitKindCode: "legal", maxSharePct: "2", excessSharePct: "0.5" });
    const internal = check("Phenoxyethanol", "0.9", internalOver("0.1"));
    expect(approvalBlocks([legal], [])).toEqual([{ kind: "legal", inciName: "Salicylic Acid", maxSharePct: "2" }]);
    expect(approvalBlocks([internal], [])).toEqual([{ kind: "internal", inciName: "Phenoxyethanol", maxSharePct: "0.8", deviation: null }]);
    expect(approvalBlocks([internal], [deviation(requested)])[0]).toMatchObject({ deviation: "pending" });
    expect(approvalBlocks([internal], [deviation(rejected)])[0]).toMatchObject({ deviation: "rejected" });
    expect(approvalBlocks([internal], [deviation(accepted, "0.85")])[0]).toMatchObject({ deviation: "lapsed" });
    expect(approvalBlocks([internal], [deviation(accepted)])).toEqual([]);
    expect(approvalBlocks([check("Glycerin", "5", null)], [])).toEqual([]);
  });
});

describe("warnings and the return comment (FR-13, FR-29)", () => {
  it("lists the ingredients with a missing limit or a text condition", () => {
    const checks = [check("Ethylhexylglycerin", "0.5", null, "missing"), check("Parfum", "0.2", null, "text"), check("Glycerin", "5", null)];
    expect(warningsToAcknowledge(checks).map((c) => c.inciName)).toEqual(["Ethylhexylglycerin", "Parfum"]);
  });

  it("shows the last return of a draft until the next submission", () => {
    const event = (versionEventTypeCode: VersionEvent["versionEventTypeCode"], eventTs: string, commentDesc?: string): VersionEvent => ({
      versionEventTypeCode,
      performedBy: ref(anna),
      eventTs,
      commentDesc,
    });
    const returned = event("returned", "2026-11-26T10:00:00Z", "Popraw lepkość.");
    const submitted = event("submitted", "2026-11-25T10:00:00Z");
    const again = event("submitted", "2026-11-27T10:00:00Z");
    expect(returnComment({ versionStatusCode: "draft", history: [submitted, returned] })).toEqual(returned);
    expect(returnComment({ versionStatusCode: "submitted", history: [submitted, returned, again] })).toBeNull();
    expect(returnComment({ versionStatusCode: "draft", history: [submitted, returned, again, event("withdrawn", "2026-11-27T11:00:00Z")] })).toBeNull();
    expect(returnComment({ versionStatusCode: "draft", history: [] })).toBeNull();
  });
});
