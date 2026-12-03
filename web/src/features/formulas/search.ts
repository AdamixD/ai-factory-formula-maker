import { tableSearch } from "@/components/blocks/data-table";

/** The URL state of the formula list: search, the three filters, sorted by number (src/app/routes.tsx validates it). */
export const formulasSearch = tableSearch({ filters: ["current", "work", "productType"], sort: "number" });
