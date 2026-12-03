import { tableSearch } from "@/components/blocks/data-table";

/** The URL state of the ingredient list: search and "Do weryfikacji", sorted by name (src/app/routes.tsx validates it). */
export const ingredientsSearch = tableSearch({ filters: ["verify"], sort: "inci" });
