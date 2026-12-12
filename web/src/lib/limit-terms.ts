import { thousandthsOf } from "@/domain/decimal";
import type { ProductType } from "@/domain/formula";
import type { EffectiveLimit, LimitKind } from "@/domain/ingredient";

// The terms of limits, shared by the ingredient dictionary (US-02) and the limit check of a
// formula (US-04): one term per concept in the whole application (specs/017-limit-check
// research R6; NFR-01).

/** "0,900" from thousandths: a share, limit or total with 3 decimals and a decimal comma (also the approval's words, US-05). */
export const decimalOfThousandths = (thousandths: number) => `${Math.floor(thousandths / 1000)},${String(thousandths % 1000).padStart(3, "0")}`;

/** "0,900" from a share string ("0.9"), as the limit form shows it – values stay below 1 000 %, so no thousands separator is needed. */
export const decimalOfShare = (share: string) => decimalOfThousandths(thousandthsOf(share));

/** `label` heads a column, `word` names a limit in a sentence or a row, `short` fits a dense list. */
export const KIND: Record<LimitKind, { label: string; word: string; short: string }> = {
  legal: { label: "Prawny", word: "prawny", short: "prawny" },
  internal: { label: "Wewnętrzny", word: "wewnętrzny", short: "wewn." },
};

export const PRODUCT_TYPE: Record<ProductType, string> = { leave_on: "Leave-on", rinse_off: "Rinse-off" };

export const MISSING = "brak danych";
export const NOT_RESTRICTED = "bez ograniczeń";
export const WITH_CONDITION = "+ warunek do potwierdzenia";

/** "brak danych" → "Brak danych": a term at the start of a cell or a badge. */
export const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type NumberFormat = { number(value: number, options?: Intl.NumberFormatOptions): string };

/** A limit in % w/w as the department writes it: "0,800 %" (the decimal string read only for display). */
export const percentText = (format: NumberFormat, value: string) =>
  `${format.number(Number(value), { minimumFractionDigits: 3, maximumFractionDigits: 3 })} %`;

/** Plain text of an effective limit: the value of its column in a list row. */
export function effectiveLimitPlain(limit: EffectiveLimit): string {
  switch (limit.appliedLimitStateCode) {
    case "missing":
      return MISSING;
    case "not_restricted":
      return NOT_RESTRICTED;
    case "number":
      return limit.maxSharePct ?? "";
    case "text":
      return (limit.conditions ?? []).map((t) => t.conditionDesc).join(" ");
  }
}
