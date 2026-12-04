import { describe, expect, it } from "vitest";
import {
  approvalBlocks,
  type Deviation,
  deviationRequestRefusal,
  deviationState,
  pendingDeviations,
  isEditor,
  mayAuthor,
  mayDecideDeviation,
  mayReview,
  returnComment,
  submissionRefusal,
  warningsToAcknowledge,
  withLapses,
} from "./approval";
import type { Total } from "./composition";
import type { IngredientCheck } from "./limit-check";

// The rules of approval (FR-12…FR-15, FR-29; BR-01, BR-06…BR-09; specs/020-version-approval research R1–R3).

const total = (value: number, status: Total["status"]): Total => ({ total: value, qs: null, status, difference: Math.abs(value - 100_000) });

const anna = { id: "u-anna-kowal", name: "Anna Kowal", role: "senior-technologist" as const };
const piotr = { id: "u-piotr-nowicki", name: "dr Piotr Nowicki", role: "head-of-rd" as const };
const tomasz = { id: "u-tomasz-wrobel", name: "Tomasz Wróbel", role: "technologist" as const };
const ewa = { id: "u-ewa-lis", name: "Ewa Lis", role: "regulatory" as const };

const version = (state: "draft" | "submitted" | "approved", editors: Array<{ id: string; name: string }> = [tomasz]) => ({ state, author: tomasz, editors });

const check = (inci: string, totalValue: number, exceeded: IngredientCheck["exceeded"], warning: IngredientCheck["warning"] = null): IngredientCheck => ({
  inci,
  total: totalValue,
  limit: { state: "number", value: 0.8, kind: "internal", withCondition: false },
  exceeded,
  warning,
});

const deviation = (decision: Deviation["decision"], totalValue = 900): Deviation => ({
  inci: "Phenoxyethanol",
  total: totalValue,
  justification: "Konserwacja.",
  requestedBy: tomasz,
  requestedAt: "2026-12-04",
  decision,
  lapsed: false,
});
const accepted = { accepted: true, by: piotr, at: "2026-12-04", comment: null };
const rejected = { accepted: false, by: piotr, at: "2026-12-04", comment: "Za wysoko." };

describe("submissionRefusal (BR-01)", () => {
  it("accepts a total within the tolerance and names the total otherwise", () => {
    expect(submissionRefusal(total(99_990, "within"))).toBeNull();
    expect(submissionRefusal(total(100_010, "within"))).toBeNull();
    expect(submissionRefusal(total(99_989, "missing"))).toEqual({ total: 99_989 });
    expect(submissionRefusal(total(100_011, "excess"))).toEqual({ total: 100_011 });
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
    const edited = version("submitted", [tomasz, { ...anna }, { ...piotr }]);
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
    expect(deviationState(deviation(null), 900)).toBe("pending");
    expect(deviationState(deviation(rejected), 900)).toBe("rejected");
    expect(deviationState(deviation(accepted), 900)).toBe("accepted");
    expect(deviationState(deviation(accepted), 850)).toBe("accepted");
    expect(deviationState(deviation(accepted), 901)).toBe("lapsed");
  });

  it("expires a request still waiting when its variant is not selected (US-06, BR-25)", () => {
    const expired = { ...deviation(null), expired: true as const };
    expect(deviationState(expired, 900)).toBe("expired");
    expect(pendingDeviations({ deviations: [expired, deviation(null)] })).toHaveLength(1);
  });

  it("keeps a lapse once the total rose, even when it falls back", () => {
    const lapsed = withLapses([deviation(accepted)], () => 950);
    expect(lapsed[0]?.lapsed).toBe(true);
    expect(deviationState(lapsed[0]!, 900)).toBe("lapsed");
    expect(withLapses([deviation(accepted)], () => 850)[0]?.lapsed).toBe(false);
    expect(withLapses([deviation(null)], () => 950)[0]?.lapsed).toBe(false);
  });

  it("is requested only over an internal and within the legal limit, once at a time", () => {
    const internal = check("Phenoxyethanol", 900, { kind: "internal", value: 800, excess: 100 });
    expect(deviationRequestRefusal(internal, [])).toBeNull();
    expect(deviationRequestRefusal(internal, [deviation(null)])).toBe("pending");
    expect(deviationRequestRefusal(internal, [deviation(rejected)])).toBeNull();
    expect(deviationRequestRefusal(internal, [deviation(accepted)])).toBe("not-over");
    expect(deviationRequestRefusal(check("Phenoxyethanol", 950, { kind: "internal", value: 800, excess: 150 }), [deviation(accepted)])).toBeNull();
    expect(deviationRequestRefusal(check("Phenoxyethanol", 1200, { kind: "legal", value: 1000, excess: 200 }), [])).toBe("legal");
    expect(deviationRequestRefusal(check("Glycerin", 5000, null), [])).toBe("not-over");
  });
});

describe("approvalBlocks (FR-14; BR-06, BR-07)", () => {
  it("blocks a legal excess always and an internal one without a valid accepted deviation", () => {
    const legal = check("Salicylic Acid", 2500, { kind: "legal", value: 2000, excess: 500 });
    const internal = check("Phenoxyethanol", 900, { kind: "internal", value: 800, excess: 100 });
    expect(approvalBlocks([legal], [])).toEqual([{ kind: "legal", inci: "Salicylic Acid", limit: 2000 }]);
    expect(approvalBlocks([internal], [])).toEqual([{ kind: "internal", inci: "Phenoxyethanol", limit: 800, deviation: null }]);
    expect(approvalBlocks([internal], [deviation(null)])[0]).toMatchObject({ deviation: "pending" });
    expect(approvalBlocks([internal], [deviation(rejected)])[0]).toMatchObject({ deviation: "rejected" });
    expect(approvalBlocks([internal], [deviation(accepted, 850)])[0]).toMatchObject({ deviation: "lapsed" });
    expect(approvalBlocks([internal], [deviation(accepted)])).toEqual([]);
    expect(approvalBlocks([check("Glycerin", 5000, null)], [])).toEqual([]);
  });
});

describe("warnings and the return comment (FR-13, FR-29)", () => {
  it("lists the ingredients with a missing limit or a text condition", () => {
    const checks = [
      check("Ethylhexylglycerin", 500, null, { kind: "missing" }),
      check("Parfum", 200, null, { kind: "text", texts: [{ kind: "legal", text: "wg IFRA" }] }),
      check("Glycerin", 5000, null),
    ];
    expect(warningsToAcknowledge(checks)).toEqual(["Ethylhexylglycerin", "Parfum"]);
  });

  it("shows the last return of a draft until the next submission", () => {
    const returned = { type: "returned" as const, by: anna, at: "2026-11-26", comment: "Popraw lepkość." };
    const submitted = { type: "submitted" as const, by: tomasz, at: "2026-11-25" };
    expect(returnComment({ state: "draft", history: [submitted, returned] })).toEqual(returned);
    expect(returnComment({ state: "submitted", history: [submitted, returned, { ...submitted, at: "2026-11-27" }] })).toBeNull();
    expect(returnComment({ state: "draft", history: [submitted, returned, { ...submitted, at: "2026-11-27" }, { type: "withdrawn", by: tomasz, at: "2026-11-27" }] })).toBeNull();
    expect(returnComment({ state: "draft", history: [] })).toBeNull();
  });
});
