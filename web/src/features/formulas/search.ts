import { z } from "zod";
import { tableSearch } from "@/components/blocks/data-table";
import type { UrlSearch } from "@/components/blocks/navigation";
import { batchOfParam, batchParam, DEFAULT_BATCH } from "@/domain/batch";

const DEFAULT_PARAM = batchParam(DEFAULT_BATCH.text, DEFAULT_BATCH.unit);

/** The URL state of the formula list: search, the three filters, sorted by number (src/app/routes.tsx validates it). */
export const formulasSearch = tableSearch({ filters: ["current", "work", "productType"], sort: "number" });

/**
 * The URL state of a formula's page: the key of the version whose composition "Skład" shows, such
 * as "3A"; empty (left out of the address) is the default of `defaultVersion` (specs/014-formula-editor;
 * specs/029-parallel-variants research R1, R7);
 * and the batch size of "Partia", such as "5kg" or "1500g" (specs/018-batch-scaling research R4).
 * An invalid value falls back to the default.
 */
export const formulaSearch: UrlSearch<{ version: string; batch: string }> = {
  schema: z.object({
    version: z.coerce.string().regex(/^\d{1,3}[A-Z]?$/).catch("").default(""),
    batch: z
      .string()
      .refine((value) => batchOfParam(value) !== null)
      .catch(DEFAULT_PARAM)
      .default(DEFAULT_PARAM),
  }) as z.ZodType<{ version: string; batch: string }>,
  defaults: { version: "", batch: DEFAULT_PARAM },
};

/** The URL state of "Porównanie": the keys of the left and right versions (FR-33; specs/029-parallel-variants research R8). */
export const comparisonSearch: UrlSearch<{ left: string; right: string }> = {
  schema: z.object({
    left: z.coerce.string().regex(/^\d{1,3}[A-Z]?$/).catch("").default(""),
    right: z.coerce.string().regex(/^\d{1,3}[A-Z]?$/).catch("").default(""),
  }) as z.ZodType<{ left: string; right: string }>,
  defaults: { left: "", right: "" },
};
