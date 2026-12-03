import { z } from "zod";
import { tableSearch } from "@/components/blocks/data-table";
import type { UrlSearch } from "@/components/blocks/navigation";

/** The URL state of the formula list: search, the three filters, sorted by number (src/app/routes.tsx validates it). */
export const formulasSearch = tableSearch({ filters: ["current", "work", "productType"], sort: "number" });

/**
 * The URL state of a formula's page: the version whose composition "Skład" shows; 0 (left out of
 * the address) is the open version, otherwise the version in force (specs/014-formula-editor).
 */
export const formulaSearch: UrlSearch<{ version: number }> = {
  schema: z.object({ version: z.coerce.number().int().min(0).max(999).catch(0).default(0) }) as z.ZodType<{ version: number }>,
  defaults: { version: 0 },
};
