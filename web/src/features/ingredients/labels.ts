import type { ProductType } from "@/domain/formula";
import type { EffectiveLimit, LimitForm, LimitKind } from "@/domain/ingredient";

// Texts of the ingredient dictionary, in the department's language (US-02 grilling, NFR-01).

export const KIND: Record<LimitKind, { label: string; short: string }> = {
  legal: { label: "Prawny", short: "prawny" },
  internal: { label: "Wewnętrzny", short: "wewn." },
};

export const PRODUCT_TYPE: Record<ProductType, string> = { "leave-on": "Leave-on", "rinse-off": "Rinse-off" };

export const MISSING = "brak danych";
export const NOT_RESTRICTED = "bez ograniczeń";
export const WITH_CONDITION = "+ warunek do potwierdzenia";
export const TO_VERIFY = "Do weryfikacji";

/** The kinds of limit form regulatory chooses from; "missing" removes the limit. */
export type FormType = LimitForm["type"] | "missing";
export const FORM_TYPE: Record<FormType, { label: string; description: string }> = {
  number: { label: "Liczba", description: "Maksymalne stężenie w % w/w, do 3 miejsc po przecinku." },
  text: { label: "Warunek opisowy", description: "Np. „wg IFRA”; zatwierdzający musi go potwierdzić." },
  "not-restricted": { label: "Bez ograniczeń", description: "Sprawdzone: składnik nie ma maksymalnego stężenia." },
  missing: { label: "Brak danych", description: "Usuwa limit; składnik czeka na ocenę." },
};

/** A limit in % w/w as the department writes it: "0,800 %". */
export const percentText = (format: { number(value: number, options?: Intl.NumberFormatOptions): string }, value: number) =>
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
