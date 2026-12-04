import { z } from "zod";
import { tableSearch } from "@/components/blocks/data-table";
import type { UrlSearch } from "@/components/blocks/navigation";
import { batchOfParam, batchParam, DEFAULT_BATCH } from "@/domain/batch";
import { VERSION_KEY } from "@/domain/formula";

const DEFAULT_PARAM = batchParam(DEFAULT_BATCH.text, DEFAULT_BATCH.unit);

/**
 * A version in the address: "v3A", or "v2" for a version without a letter (research R1). The "v"
 * keeps the router from writing a number-like key as a quoted string (`%222%22`); a bare key such
 * as "3A" or 2 is read too and kept as "v3A". `paramKey` gives the version key back.
 */
const VersionParam = z.coerce
  .string()
  .transform((value) => value.replace(/^v/, ""))
  .pipe(z.string().regex(VERSION_KEY))
  .transform((key) => `v${key}`)
  .catch("")
  .default("");

/** The address form of a version key: "3A" → "v3A". */
export const versionParam = (key: string) => `v${key}`;

/** The version key of an address value: "v3A" → "3A"; empty stays empty. */
export const paramKey = (param: string) => param.replace(/^v/, "");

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
    version: VersionParam,
    batch: z
      .string()
      .refine((value) => batchOfParam(value) !== null)
      .catch(DEFAULT_PARAM)
      .default(DEFAULT_PARAM),
  }) as z.ZodType<{ version: string; batch: string }>,
  defaults: { version: "", batch: DEFAULT_PARAM },
};

/** The URL state of "Karta receptury": the version ("v2"; empty is the version in force) and the batch size, as on the formula's page (US-08). */
export const sheetSearch = formulaSearch;

/** The URL state of "Porównanie": the keys of the left and right versions (FR-33; specs/029-parallel-variants research R8). */
export const comparisonSearch: UrlSearch<{ left: string; right: string }> = {
  schema: z.object({
    left: VersionParam,
    right: VersionParam,
  }) as z.ZodType<{ left: string; right: string }>,
  defaults: { left: "", right: "" },
};
