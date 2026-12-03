import type { ProductType } from "@/domain/formula";
import type { EffectiveLimit, LimitKind } from "@/domain/ingredient";

// The terms of limits, shared by the ingredient dictionary (US-02) and the limit check of a
// formula (US-04): one term per concept in the whole application (specs/017-limit-check
// research R6; NFR-01).

/** `label` heads a column, `word` names a limit in a sentence or a row, `short` fits a dense list. */
export const KIND: Record<LimitKind, { label: string; word: string; short: string }> = {
  legal: { label: "Prawny", word: "prawny", short: "prawny" },
  internal: { label: "Wewnętrzny", word: "wewnętrzny", short: "wewn." },
};

export const PRODUCT_TYPE: Record<ProductType, string> = { "leave-on": "Leave-on", "rinse-off": "Rinse-off" };

export const MISSING = "brak danych";
export const NOT_RESTRICTED = "bez ograniczeń";
export const WITH_CONDITION = "+ warunek do potwierdzenia";

/** "brak danych" → "Brak danych": a term at the start of a cell or a badge. */
export const capitalised = (text: string) => text.charAt(0).toUpperCase() + text.slice(1);

type NumberFormat = { number(value: number, options?: Intl.NumberFormatOptions): string };

/** A limit in % w/w as the department writes it: "0,800 %". */
export const percentText = (format: NumberFormat, value: number) =>
  `${format.number(value, { minimumFractionDigits: 3, maximumFractionDigits: 3 })} %`;

/** Plain text of an effective limit: the value of its column in a list row. */
export function effectiveLimitPlain(limit: EffectiveLimit): string {
  switch (limit.state) {
    case "missing":
      return MISSING;
    case "not-restricted":
      return NOT_RESTRICTED;
    case "number":
      return String(limit.value);
    case "text":
      return limit.texts.map((t) => t.text).join(" ");
  }
}
