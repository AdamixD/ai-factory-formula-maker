import { type Ingredient, IngredientSchema, type Limit, type LimitKind } from "@/domain/ingredient";
import { ingredientId, type INCI_NAMES } from "./ids";
import { SYSTEM } from "./users";

// The ingredient dictionary at the start (FR-03; specs/011-raw-material-catalogue/research.md R5):
// legal limits from the rows of SRC-03@v1 §Limity whose source is CosIng, Parfum's IFRA condition as
// legal, internal limits from the sheet overridden by the procedure SRC-02@v1 §5.1 (Niacinamide
// 5.000 % instead of the sheet's 10, still to be confirmed by regulatory). Five ingredients are not
// restricted by the product owner's decision of 2026-12-03 and wait for regulatory's verification.
// Panthenol (of the fictitious S-017) and Allantoin (used by no raw material) are invented. The
// System user made the initial load (FR-03).

/** Who loaded the catalogue and when. */
export const INITIAL_LOAD = { changedBy: SYSTEM, lastChangeTs: "2026-12-03T08:00:00Z" } as const;

const PROCEDURE = { sourceDesc: "PR-RD-04 pkt 5.1", verificationDate: "2026-06-15" };
const SHEET_INTERNAL = { sourceDesc: "wewnętrzny (arkusz limitów)", verificationDate: "2026-09-02" };
const PO_DECISION = { sourceDesc: "decyzja PO 2026-12-03", verificationDate: null };

type Origin = Pick<Limit, "sourceDesc" | "verificationDate">;
type Form = Pick<Limit, "limitFormCode" | "maxSharePct" | "conditionDesc">;

/** The same kind of limit for leave-on and rinse-off. */
function pair(kind: LimitKind, leaveOn: Form, rinseOff: Form, origin: Origin): Limit[] {
  return [
    { limitKindCode: kind, productTypeCode: "leave_on", ...leaveOn, ...origin, ...INITIAL_LOAD },
    { limitKindCode: kind, productTypeCode: "rinse_off", ...rinseOff, ...origin, ...INITIAL_LOAD },
  ];
}

const num = (maxSharePct: string): Form => ({ limitFormCode: "number", maxSharePct, conditionDesc: null });
const text = (conditionDesc: string): Form => ({ limitFormCode: "text", maxSharePct: null, conditionDesc });
const notRestricted: Form = { limitFormCode: "not_restricted", maxSharePct: null, conditionDesc: null };

const ROWS: Array<[inciName: (typeof INCI_NAMES)[number], limits: Limit[]]> = [
  ["Aqua", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Glycerin", pair("internal", num("15"), num("20"), SHEET_INTERNAL)],
  ["Niacinamide", pair("internal", num("5"), num("5"), PROCEDURE)],
  ["Sodium Hyaluronate", pair("internal", num("2"), num("2"), PROCEDURE)],
  ["Caprylic/Capric Triglyceride", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Cetearyl Alcohol", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Glyceryl Stearate", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Butyrospermum Parkii Butter", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Tocopherol", pair("internal", num("1"), num("1"), SHEET_INTERNAL)],
  [
    "Phenoxyethanol",
    [...pair("legal", num("1"), num("1"), { sourceDesc: "CosIng – zał. V", verificationDate: "2026-09-02" }), ...pair("internal", num("0.8"), num("1"), PROCEDURE)],
  ],
  ["Ethylhexylglycerin", []],
  [
    "Salicylic Acid",
    [...pair("legal", num("2"), num("3"), { sourceDesc: "CosIng – zał. III", verificationDate: "2026-09-02" }), ...pair("internal", num("2"), num("3"), PROCEDURE)],
  ],
  ["Parfum", pair("legal", text("wg IFRA"), text("wg IFRA"), { sourceDesc: "certyfikat IFRA dostawcy", verificationDate: "2026-10-15" })],
  ["Xanthan Gum", pair("internal", num("1.5"), num("1.5"), SHEET_INTERNAL)],
  ["Citric Acid", pair("internal", text("q.s. do pH 5,0–5,5"), text("q.s."), SHEET_INTERNAL)],
  ["Panthenol", []],
  ["Allantoin", []],
];

/** An ingredient as the mock keeps it: its raw materials are read from the catalogue. */
export type StoredIngredient = Omit<Ingredient, "rawMaterials">;

export function seedIngredients(): StoredIngredient[] {
  return ROWS.map(([inciName, limits]) => {
    const parsed = IngredientSchema.parse({ id: ingredientId(inciName), inciName, limits, ...INITIAL_LOAD, rawMaterials: [] });
    return { id: parsed.id, inciName: parsed.inciName, limits: parsed.limits, changedBy: parsed.changedBy, lastChangeTs: parsed.lastChangeTs };
  });
}
