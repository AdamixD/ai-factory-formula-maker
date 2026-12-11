import { z } from "zod";

// Fixed-precision decimals as strings, as contracts/openapi.yaml carries them (core ADR-0051,
// GR-API-001): shares, totals and limits in % w/w with up to three decimals (BR-03), masses and
// batch sizes in grams with one decimal (BR-17). Sums and comparisons never use floats: a share is
// an integer of thousandths of a percent, a mass an integer of decigrams. A value is written the
// way the backend answers it, without trailing zeros ("0.8", "92.5", "100").

/** 100 % in thousandths. */
export const HUNDRED = 100_000;

const PLAIN = /^(\d+)(?:\.(\d+))?$/;

/** The integer of a plain decimal string at a scale of `places` decimals; NaN for anything else or for more places. */
function scaled(text: string, places: number): number {
  const match = PLAIN.exec(text);
  if (!match) return Number.NaN;
  const fraction = match[2] ?? "";
  if (fraction.length > places) return Number.NaN;
  return Number(match[1]) * 10 ** places + Number(fraction.padEnd(places, "0") || "0");
}

/** A string of an integer at a scale of `places` decimals, without trailing zeros. */
function unscaled(value: number, places: number): string {
  const unit = 10 ** places;
  const sign = value < 0 ? "-" : "";
  const absolute = Math.abs(value);
  const fraction = String(absolute % unit)
    .padStart(places, "0")
    .replace(/0+$/, "");
  return `${sign}${Math.floor(absolute / unit)}${fraction ? `.${fraction}` : ""}`;
}

/** "12.345" → 12345 thousandths of a percent; NaN when it is not a share string. */
export const thousandthsOf = (percent: string): number => scaled(percent, 3);

/** 12345 thousandths → "12.345"; 12500 → "12.5"; 100000 → "100". */
export const percentOf = (thousandths: number): string => unscaled(thousandths, 3);

/** "5000.5" g → 50005 decigrams; NaN when it is not a gram string. */
export const decigramsOf = (grams: string): number => scaled(grams, 1);

/** 50005 decigrams → "5000.5" g; 50000 → "5000". */
export const gramsOf = (decigrams: number): string => unscaled(decigrams, 1);

/** What a person typed as a decimal ("2,5", " 2.5 ") as the string the API takes ("2.5"); "" stays "". */
export const decimalText = (typed: string): string => typed.trim().replace(",", ".");

/** A decimal string with at most three decimals; any other input is a format error. */
const DECIMAL_3 = /^\d+(\.\d{1,3})?$/;

/**
 * A share or limit in % w/w: greater than 0, at most 100, at most three decimals (BR-03; contract
 * PositiveSharePercent; vector `share`). A JSON number is refused like a malformed string.
 */
export const PositiveSharePercentSchema = z
  .string({ error: "Podaj udział, np. 2,5" })
  .regex(DECIMAL_3, "Najwyżej 3 miejsca po przecinku")
  .refine((value) => !DECIMAL_3.test(value) || thousandthsOf(value) > 0, {
    message: "Udział musi być większy od 0",
    params: { code: "share-not-positive" },
  })
  .refine((value) => !DECIMAL_3.test(value) || thousandthsOf(value) <= HUNDRED, {
    message: "Udział może wynosić najwyżej 100 %",
    params: { code: "share-above-hundred" },
  });

/** The error codes of the share vector for Zod's own issues (src/domain/invariants.ts). */
export const SHARE_CODES = { invalid_format: "share-format", invalid_type: "share-format" } as const;

/** A share, limit or ingredient total from 0 to 100 % (contract SharePercent). */
export const SharePercentSchema = z.string().regex(/^(100(\.0{1,3})?|[0-9]{1,2}(\.[0-9]{1,3})?)$/);

/** A sum or difference of shares, above 100 % while a draft overflows (contract ShareSum). */
export const ShareSumSchema = z.string().regex(/^[0-9]{1,4}(\.[0-9]{1,3})?$/);

/** A mass in grams with one decimal (contract GramQuantity). */
export const GramQuantitySchema = z.string().regex(/^[0-9]{1,7}(\.[0-9])?$/);

/** 1 g and 1 000 kg in decigrams (BR-17). */
export const MIN_BATCH = 10;
export const MAX_BATCH = 10_000_000;

/**
 * A batch size in grams with one decimal, from 1 g to 1 000 kg (BR-17; contract BatchSize; vector
 * `batch-size`).
 */
export const BatchSizeSchema = z
  .string({ error: "Podaj wielkość partii, np. 5" })
  .regex(/^\d+(\.\d)?$/, "Wielkość partii to liczba gramów z najwyżej 1 miejscem po przecinku")
  .refine((value) => !(decigramsOf(value) < MIN_BATCH), { message: "Partia musi mieć co najmniej 1 g", params: { code: "batch-size-below-minimum" } })
  .refine((value) => !(decigramsOf(value) > MAX_BATCH), { message: "Partia może mieć najwyżej 1 000 kg", params: { code: "batch-size-above-maximum" } });

/**
 * A text that is not blank, stored without outer whitespace: a text of whitespace only counts as
 * missing and refuses with the vector's `code` (vectors formula-name, inci-name, limit-source,
 * raw-material-text).
 */
export const nonBlankText = (code: string, missing: string, max: number) =>
  z
    .string({ error: missing })
    .trim()
    .refine((value) => value.length > 0, { message: missing, params: { code } })
    .refine((value) => value.length <= max, { message: `Najwyżej ${max} znaków`, params: { code: "text-too-long" } });

/** The error codes of the batch size vector for Zod's own issues. */
export const BATCH_SIZE_CODES = { invalid_format: "batch-size-format", invalid_type: "batch-size-format" } as const;

/**
 * The batch size of a formula sheet export in whole grams, from 1 g to 1 000 kg (#79 P5; BR-17;
 * contract WholeGramBatchSize; vector `export-batch-size`). The prototype prints the sheet through
 * the browser; T-12 sends this size to the backend's export.
 */
export const WholeGramBatchSizeSchema = z
  .string({ error: "Podaj wielkość partii w gramach, np. 5000" })
  .regex(/^(0|[1-9][0-9]*)$/, "Wielkość partii to liczba całych gramów")
  .refine((value) => !(decigramsOf(value) < MIN_BATCH), { message: "Partia musi mieć co najmniej 1 g", params: { code: "batch-size-below-minimum" } })
  .refine((value) => !(decigramsOf(value) > MAX_BATCH), { message: "Partia może mieć najwyżej 1 000 kg", params: { code: "batch-size-above-maximum" } });

/** The error codes of the export batch size vector for Zod's own issues. */
export const WHOLE_GRAM_BATCH_SIZE_CODES = { invalid_format: "export-batch-size-format", invalid_type: "export-batch-size-format" } as const;
