import { ingredientIdOf } from "@/domain/ingredient";
import { type RawMaterial, RawMaterialSchema } from "@/domain/raw-material";
import { INITIAL_LOAD } from "./ingredients";

// The raw material catalogue at the start (FR-03): S-001…S-016 of SRC-03@v1 §Surowce, with S-003
// "Glycerine" mapped to Glycerin (to be confirmed by regulatory), without the sheet's prices
// (CR-002). S-017 is invented and used in no formula, so the prototype can show a deletion
// (specs/011-raw-material-catalogue/research.md R5).

const ROWS: Array<[code: string, tradeName: string, inci: string, fn: string, supplier: string]> = [
  ["S-001", "Woda demineralizowana", "Aqua", "rozpuszczalnik", "produkcja własna"],
  ["S-002", "Gliceryna 99,5%", "Glycerin", "humektant", "ChemPol"],
  ["S-003", "Glycerine Pharma", "Glycerin", "humektant", "Nordchem GmbH"],
  ["S-004", "Niacinamide PC", "Niacinamide", "składnik aktywny", "Nordchem GmbH"],
  ["S-005", "HyaluronLow", "Sodium Hyaluronate", "humektant", "BioActiva"],
  ["S-006", "MCT Oil", "Caprylic/Capric Triglyceride", "emolient", "ChemPol"],
  ["S-007", "Lanette O", "Cetearyl Alcohol", "emulgator / zagęstnik", "ChemPol"],
  ["S-008", "GMS SE", "Glyceryl Stearate", "emulgator", "ChemPol"],
  ["S-009", "Masło shea rafinowane", "Butyrospermum Parkii Butter", "emolient", "AfriLipids"],
  ["S-010", "Vit E 70", "Tocopherol", "przeciwutleniacz", "Nordchem GmbH"],
  ["S-011", "PHENOXETOL-P", "Phenoxyethanol", "konserwant", "Nordchem GmbH"],
  ["S-012", "Sensiva SC 50", "Ethylhexylglycerin", "konserwant wspomagający", "Nordchem GmbH"],
  ["S-013", "Kwas salicylowy", "Salicylic Acid", "składnik aktywny", "ChemPol"],
  ["S-014", "Kompozycja Fresh Linen 22", "Parfum", "kompozycja zapachowa", "AromaLab"],
  ["S-015", "Keltrol CG", "Xanthan Gum", "zagęstnik", "ChemPol"],
  ["S-016", "Kwas cytrynowy 50%", "Citric Acid", "regulator pH", "ChemPol"],
  ["S-017", "D-Pantenol 75 L", "Panthenol", "składnik aktywny", "BioActiva"],
];

export function seedRawMaterials(): RawMaterial[] {
  return ROWS.map(([code, tradeName, inci, fn, supplier]) =>
    RawMaterialSchema.parse({
      code,
      tradeName,
      function: fn,
      supplier,
      active: true,
      composition: [{ ingredientId: ingredientIdOf(inci), inci, share: 100 }],
      changed: INITIAL_LOAD,
    }),
  );
}
