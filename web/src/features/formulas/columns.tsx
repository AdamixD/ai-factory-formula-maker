import { Fragment } from "react";
import { type DataColumn, dateColumn, statusColumn, textColumn } from "@/components/blocks/data-table";
import { Link } from "@/components/blocks/navigation";
import { withCell, withValuesFilter } from "@/lib/table";
import type { FormulaSummary } from "@/domain/formula";
import { Current, Work } from "./cells";
import { CURRENT_STATUS, type CurrentStatus, PRODUCT_TYPE_TERM, WORK_STATUS, type WorkStatus } from "./labels";

// The columns of the formula list (FR-05, FR-21, FR-25; specs/006-walking-skeleton research R5).
// A filter of the data table compares one value per row, so the version in force and the version
// in progress have a status value each (`current`, `work`) and show the version in their cell; the
// "W toku" filter matches a formula by any of its open variants (US-06, research R6).

export interface FormulaRow {
  id: string;
  number: string;
  name: string;
  /** The term the list shows and filters by: "leave-on", "rinse-off". */
  productType: string;
  current: CurrentStatus;
  work: WorkStatus;
  author: string;
  changedAt: string | null;
  summary: FormulaSummary;
}

export function rowOf(summary: FormulaSummary): FormulaRow {
  return {
    id: summary.id,
    number: summary.formulaNum,
    name: summary.formulaName,
    productType: PRODUCT_TYPE_TERM[summary.productTypeCode],
    current: summary.current ? (summary.current.notCompliantFlag ? "not-compliant" : "compliant") : "none",
    // The furthest work value of the variants (deviation > submitted > draft; research R6).
    work: summary.inProgress?.workStates[0] ?? "none",
    author: summary.author ?? "–",
    changedAt: summary.lastChangeTs,
    summary,
  };
}

/** The columns for a role: marketing sees neither the work in progress nor its author (FR-21). */
export function formulaColumns(options: { withWork: boolean }): DataColumn<FormulaRow>[] {
  const columns: DataColumn<FormulaRow>[] = [
    withCell(textColumn<FormulaRow>("number", "Numer", { variant: "mono", hideable: false }), (row) => (
      <Link to="/formulas/$formulaId" params={{ formulaId: row.id }} className="font-mono font-medium text-foreground underline-offset-4 hover:underline">
        {row.number}
      </Link>
    )),
    textColumn<FormulaRow>("name", "Nazwa", { variant: "strong", hideable: false }),
    textColumn<FormulaRow>("productType", "Typ produktu"),
    withCell(statusColumn<FormulaRow, CurrentStatus>("current", "Wersja obowiązująca", { options: CURRENT_STATUS }), (row) => <Current row={row} />),
  ];
  if (options.withWork) {
    columns.push(
      // A formula matches when any of its variants does (Clarification 6).
      withValuesFilter(
        withCell(statusColumn<FormulaRow, WorkStatus>("work", "W toku", { options: WORK_STATUS }), (row) => <Work row={row} />),
        (row) => row.summary.inProgress?.workStates ?? ["none"],
      ),
      // The authors of several variants wrap within the column, so the list keeps to the page width (US-06).
      withCell(textColumn<FormulaRow>("author", "Autor", { variant: "muted" }), (row) => (
        <span className="whitespace-normal text-muted-foreground">
          {row.author.split(", ").map((name, index) => (
            // A line breaks only between two authors, never inside a name.
            <Fragment key={name}>
              {index > 0 ? ", " : null}
              <span className="whitespace-nowrap">{name}</span>
            </Fragment>
          ))}
        </span>
      )),
    );
  }
  columns.push(dateColumn<FormulaRow>("changedAt", options.withWork ? "Ostatnia zmiana" : "Data zatwierdzenia"));
  return columns;
}
