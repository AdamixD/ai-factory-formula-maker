import type { ReactNode } from "react";
import { type DataColumn, numberColumn, textColumn } from "@/components/blocks/data-table";
import { Link } from "@/components/blocks/navigation";
import type { EffectiveLimit, IngredientSummary } from "@/domain/ingredient";
import { Verified } from "./cells";
import { effectiveLimitPlain } from "./labels";
import { EffectiveLimitText } from "./LimitText";

// The columns of the ingredient list (US-02 grilling; spec FR-006, FR-007). "Data weryfikacji"
// carries the "to verify" value its filter compares and shows the oldest date in its cell.

export type VerifyState = "to-verify" | "verified";

export interface IngredientRow {
  id: string;
  inci: string;
  leaveOn: string;
  rinseOff: string;
  verify: VerifyState;
  rawMaterialCount: number;
  summary: IngredientSummary;
}

export function rowOf(summary: IngredientSummary): IngredientRow {
  return {
    id: summary.id,
    inci: summary.inci,
    leaveOn: effectiveLimitPlain(summary.leaveOn),
    rinseOff: effectiveLimitPlain(summary.rinseOff),
    verify: summary.toVerify ? "to-verify" : "verified",
    rawMaterialCount: summary.rawMaterialCount,
    summary,
  };
}

const withCell = (column: DataColumn<IngredientRow>, cell: (row: IngredientRow) => ReactNode): DataColumn<IngredientRow> =>
  ({ ...column, cell: ({ row }: { row: { original: IngredientRow } }) => cell(row.original) }) as DataColumn<IngredientRow>;

const limitCell = (limit: (row: IngredientRow) => EffectiveLimit) => (row: IngredientRow) => <EffectiveLimitText limit={limit(row)} />;

export const ingredientColumns: DataColumn<IngredientRow>[] = [
  withCell(textColumn<IngredientRow>("inci", "INCI", { variant: "strong", hideable: false }), (row) => (
    <Link to="/ingredients/$id" params={{ id: row.id }} className="font-medium text-foreground underline-offset-4 hover:underline">
      {row.inci}
    </Link>
  )),
  withCell(textColumn<IngredientRow>("leaveOn", "Leave-on", { sortable: false }), limitCell((row) => row.summary.leaveOn)),
  withCell(textColumn<IngredientRow>("rinseOff", "Rinse-off", { sortable: false }), limitCell((row) => row.summary.rinseOff)),
  withCell(textColumn<IngredientRow>("verify", "Data weryfikacji", { sortable: false }), (row) => <Verified row={row} />),
  numberColumn<IngredientRow>("rawMaterialCount", "Surowce", { style: "integer" }),
];
