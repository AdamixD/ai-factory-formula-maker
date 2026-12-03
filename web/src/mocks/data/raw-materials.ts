import { ingredientIdOf } from "@/domain/ingredient";
import { type RawMaterial, RawMaterialSchema } from "@/domain/raw-material";
import { INITIAL_LOAD } from "./ingredients";

// The raw material catalogue at the start (FR-03): S-001…S-016 of SRC-03@v1 §Surowce, with S-003
// "Glycerine" mapped to Glycerin (to be confirmed by regulatory). The sheet has no price date; the
// prices carry the sheet's verification date. S-017 is invented and used in no formula, so the
// prototype can show a deletion (specs/011-raw-material-catalogue/research.md R5).

const ROWS: Array<[code: string, tradeName: string, inci: string, fn: string, supplier: string, price: number]> = [
  ["S-001", "Woda demineralizowana", "Aqua", "rozpuszczalnik", "produkcja własna", 0.05],
  ["S-002", "Gliceryna 99,5%", "Glycerin", "humektant", "ChemPol", 7.8],
  ["S-003", "Glycerine Pharma", "Glycerin", "humektant", "Nordchem GmbH", 9.4],
  ["S-004", "Niacinamide PC", "Niacinamide", "składnik aktywny", "Nordchem GmbH", 112],
  ["S-005", "HyaluronLow", "Sodium Hyaluronate", "humektant", "BioActiva", 2150],
  ["S-006", "MCT Oil", "Caprylic/Capric Triglyceride", "emolient", "ChemPol", 24.5],
  ["S-007", "Lanette O", "Cetearyl Alcohol", "emulgator / zagęstnik", "ChemPol", 18.2],
  ["S-008", "GMS SE", "Glyceryl Stearate", "emulgator", "ChemPol", 21],
  ["S-009", "Masło shea rafinowane", "Butyrospermum Parkii Butter", "emolient", "AfriLipids", 38],
  ["S-010", "Vit E 70", "Tocopherol", "przeciwutleniacz", "Nordchem GmbH", 145],
  ["S-011", "PHENOXETOL-P", "Phenoxyethanol", "konserwant", "Nordchem GmbH", 31],
  ["S-012", "Sensiva SC 50", "Ethylhexylglycerin", "konserwant wspomagający", "Nordchem GmbH", 96],
  ["S-013", "Kwas salicylowy", "Salicylic Acid", "składnik aktywny", "ChemPol", 54],
  ["S-014", "Kompozycja Fresh Linen 22", "Parfum", "kompozycja zapachowa", "AromaLab", 310],
  ["S-015", "Keltrol CG", "Xanthan Gum", "zagęstnik", "ChemPol", 58],
  ["S-016", "Kwas cytrynowy 50%", "Citric Acid", "regulator pH", "ChemPol", 6.1],
  ["S-017", "D-Pantenol 75 L", "Panthenol", "składnik aktywny", "BioActiva", 85],
];

export function seedRawMaterials(): RawMaterial[] {
  return ROWS.map(([code, tradeName, inci, fn, supplier, price]) =>
    RawMaterialSchema.parse({
      code,
      tradeName,
      function: fn,
      supplier,
      price,
      priceDate: "2026-09-02",
      active: true,
      composition: [{ ingredientId: ingredientIdOf(inci), inci, share: 100 }],
      changed: INITIAL_LOAD,
    }),
  );
}
