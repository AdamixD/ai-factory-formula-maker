import { type DataColumn, statusColumn, textColumn } from "@/components/blocks/data-table";
import { Link } from "@/components/blocks/navigation";
import { withCell } from "@/lib/table";
import type { RawMaterialSummary } from "@/domain/raw-material";
import { type RawMaterialState, STATE } from "./labels";

// The columns of the raw material list (US-02 grilling; spec FR-001): the function shares the
// trade name's cell.

export interface RawMaterialRow {
  id: string;
  code: string;
  tradeName: string;
  inci: string;
  function: string;
  supplier: string;
  state: RawMaterialState;
}

export function rowOf(summary: RawMaterialSummary): RawMaterialRow {
  return {
    id: summary.id,
    code: summary.rawMaterialCode,
    tradeName: summary.tradeName,
    inci: summary.inciName,
    function: summary.functionDesc,
    supplier: summary.supplierName,
    state: summary.rawMaterialStatusCode,
  };
}

export const rawMaterialColumns: DataColumn<RawMaterialRow>[] = [
  withCell(textColumn<RawMaterialRow>("code", "Kod", { variant: "mono", hideable: false }), (row) => (
    <Link to="/raw-materials/$rawMaterialId" params={{ rawMaterialId: row.id }} className="font-mono font-medium text-foreground underline-offset-4 hover:underline">
      {row.code}
    </Link>
  )),
  // The function reads under the trade name, so a raw material's name and role read as one (US-02 grilling).
  withCell(textColumn<RawMaterialRow>("tradeName", "Nazwa handlowa / funkcja", { hideable: false }), (row) => (
    <span className="grid">
      <span className="font-medium">{row.tradeName}</span>
      <span className="text-muted-foreground">{row.function}</span>
    </span>
  )),
  textColumn<RawMaterialRow>("inci", "INCI"),
  textColumn<RawMaterialRow>("supplier", "Dostawca"),
  statusColumn<RawMaterialRow, RawMaterialState>("state", "Stan", { options: STATE }),
];
