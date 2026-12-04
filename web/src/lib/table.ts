import type { ReactNode } from "react";
import type { DataColumn } from "@/components/blocks/data-table";

// Shared by the lists of the features: a column of the data table with its own cell content
// (a link, two lines, a badge), keeping the column's sorting and filtering.

export function withCell<TData extends object>(column: DataColumn<TData>, cell: (row: TData) => ReactNode): DataColumn<TData> {
  return { ...column, cell: ({ row }: { row: { original: TData } }) => cell(row.original) } as DataColumn<TData>;
}

/**
 * A status column whose filter matches a row by several values at once (a formula with variants in
 * several states, specs/029-parallel-variants research R6): the row matches when any of
 * `values(row)` is chosen. An empty choice matches every row, as in the catalogue's filter.
 */
export function withValuesFilter<TData extends object>(column: DataColumn<TData>, values: (row: TData) => readonly string[]): DataColumn<TData> {
  const filterFn = (row: { original: TData }, _columnId: string, chosen: unknown): boolean =>
    !Array.isArray(chosen) || chosen.length === 0 || values(row.original).some((value) => chosen.includes(value));
  filterFn.autoRemove = (chosen: unknown) => !Array.isArray(chosen) || chosen.length === 0;
  return { ...column, filterFn } as DataColumn<TData>;
}
