import type { ReactNode } from "react";
import type { DataColumn } from "@/components/blocks/data-table";

// Shared by the lists of the features: a column of the data table with its own cell content
// (a link, two lines, a badge), keeping the column's sorting and filtering.

export function withCell<TData extends object>(column: DataColumn<TData>, cell: (row: TData) => ReactNode): DataColumn<TData> {
  return { ...column, cell: ({ row }: { row: { original: TData } }) => cell(row.original) } as DataColumn<TData>;
}
