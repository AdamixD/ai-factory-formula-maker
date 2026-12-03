import { type Ingredient, IngredientSchema, ingredientIdOf, type Limit, type LimitForm, type LimitKind } from "@/domain/ingredient";

// The ingredient dictionary at the start (FR-03; specs/011-raw-material-catalogue/research.md R5):
// legal limits from the rows of SRC-03@v1 §Limity whose source is CosIng, Parfum's IFRA condition as
// legal, internal limits from the sheet overridden by the procedure SRC-02@v1 §5.1 (Niacinamide
// 5.000 % instead of the sheet's 10, still to be confirmed by regulatory). Five ingredients are not
// restricted by the product owner's decision of 2026-12-03 and wait for regulatory's verification.
// Panthenol (of the fictitious S-017) and Allantoin (used by no raw material) are invented.

export const INITIAL_LOAD = { by: null, at: "2026-12-03T08:00:00Z" } as const;

const PROCEDURE = { source: "PR-RD-04 pkt 5.1", verifiedAt: "2026-06-15" };
const SHEET_INTERNAL = { source: "wewnętrzny (arkusz limitów)", verifiedAt: "2026-09-02" };
const PO_DECISION = { source: "decyzja PO 2026-12-03", verifiedAt: null };

type Origin = { source: string; verifiedAt: string | null };

/** The same kind of limit for leave-on and rinse-off. */
function pair(kind: LimitKind, leaveOn: LimitForm, rinseOff: LimitForm, origin: Origin): Limit[] {
  return [
    { kind, productType: "leave-on", form: leaveOn, ...origin, changed: INITIAL_LOAD },
    { kind, productType: "rinse-off", form: rinseOff, ...origin, changed: INITIAL_LOAD },
  ];
}

const num = (value: number): LimitForm => ({ type: "number", value });
const text = (value: string): LimitForm => ({ type: "text", text: value });
const notRestricted: LimitForm = { type: "not-restricted" };

const ROWS: Array<[inci: string, limits: Limit[]]> = [
  ["Aqua", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Glycerin", pair("internal", num(15), num(20), SHEET_INTERNAL)],
  ["Niacinamide", pair("internal", num(5), num(5), PROCEDURE)],
  ["Sodium Hyaluronate", pair("internal", num(2), num(2), PROCEDURE)],
  ["Caprylic/Capric Triglyceride", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Cetearyl Alcohol", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Glyceryl Stearate", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Butyrospermum Parkii Butter", pair("legal", notRestricted, notRestricted, PO_DECISION)],
  ["Tocopherol", pair("internal", num(1), num(1), SHEET_INTERNAL)],
  [
    "Phenoxyethanol",
    [...pair("legal", num(1), num(1), { source: "CosIng – zał. V", verifiedAt: "2026-09-02" }), ...pair("internal", num(0.8), num(1), PROCEDURE)],
  ],
  ["Ethylhexylglycerin", []],
  [
    "Salicylic Acid",
    [...pair("legal", num(2), num(3), { source: "CosIng – zał. III", verifiedAt: "2026-09-02" }), ...pair("internal", num(2), num(3), PROCEDURE)],
  ],
  ["Parfum", pair("legal", text("wg IFRA"), text("wg IFRA"), { source: "certyfikat IFRA dostawcy", verifiedAt: "2026-10-15" })],
  ["Xanthan Gum", pair("internal", num(1.5), num(1.5), SHEET_INTERNAL)],
  ["Citric Acid", pair("internal", text("q.s. do pH 5,0–5,5"), text("q.s."), SHEET_INTERNAL)],
  ["Panthenol", []],
  ["Allantoin", []],
];

export function seedIngredients(): Ingredient[] {
  return ROWS.map(([inci, limits]) => IngredientSchema.parse({ id: ingredientIdOf(inci), inci, limits, changed: INITIAL_LOAD }));
}
