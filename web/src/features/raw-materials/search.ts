import { tableSearch } from "@/components/blocks/data-table";

/** The URL state of the raw material list: search, state and supplier, sorted by code (src/app/routes.tsx validates it). */
export const rawMaterialsSearch = tableSearch({ filters: ["state", "supplier"], sort: "code" });
