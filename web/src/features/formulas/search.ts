import { z } from "zod";
import { tableSearch } from "@/components/blocks/data-table";
import type { UrlSearch } from "@/components/blocks/navigation";
import { batchOfParam, batchParam, DEFAULT_BATCH } from "@/domain/batch";

const DEFAULT_PARAM = batchParam(DEFAULT_BATCH.text, DEFAULT_BATCH.unit);

/** The URL state of the formula list: search, the four filters, sorted by number (src/app/routes.tsx validates it). */
export const formulasSearch = tableSearch({ filters: ["current", "work", "deviation", "productType"], sort: "number" });

/**
 * The URL state of a formula's page: the version whose composition "Skład" shows; 0 (left out of
 * the address) is the open version, otherwise the version in force (specs/014-formula-editor);
 * and the batch size of "Partia", such as "5kg" or "1500g" (specs/018-batch-scaling research R4).
 * An invalid value falls back to the default.
 */
export const formulaSearch: UrlSearch<{ version: number; batch: string }> = {
  schema: z.object({
    version: z.coerce.number().int().min(0).max(999).catch(0).default(0),
    batch: z
      .string()
      .refine((value) => batchOfParam(value) !== null)
      .catch(DEFAULT_PARAM)
      .default(DEFAULT_PARAM),
  }) as z.ZodType<{ version: number; batch: string }>,
  defaults: { version: 0, batch: DEFAULT_PARAM },
};
