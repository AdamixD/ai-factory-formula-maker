import type { AppliedLimit } from "@/domain/ingredient";
import { ingredientId, versionId } from "./ids";

// Applied limits of the sample approved versions that differ from the dictionary of today
// (specs/017-limit-check, spec Clarifications). Every other approved or superseded version was
// approved at the dictionary's current limits. INVENTED for the prototype, not in the source
// materials: BL-05 v1 was approved on 2026-05-20 while the internal limit of Xanthan Gum was
// 2.000 % (leave-on); it was lowered to 1.500 % later, so BL-05 v1 now carries the compliance flag.

/** By version id. */
export const EARLIER_APPLIED_LIMITS: Record<string, readonly AppliedLimit[]> = {
  [versionId("BL-05", "1")]: [
    {
      ingredientId: ingredientId("Xanthan Gum"),
      inciName: "Xanthan Gum",
      limit: { appliedLimitStateCode: "number", maxSharePct: "2", limitKindCode: "internal", conditions: [] },
    },
  ],
};
