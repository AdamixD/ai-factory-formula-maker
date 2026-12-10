import type { LimitForm } from "@/domain/ingredient";

// Texts of the ingredient dictionary, in the department's language (US-02 grilling, NFR-01). The
// terms of limits shared with the formula page are in @/lib/limit-terms.ts and @/lib/limit-text.tsx.

export const TO_VERIFY = "Do weryfikacji";

/** The kinds of limit form regulatory chooses from; "missing" removes the limit. */
export type FormType = LimitForm["limitFormCode"] | "missing";
export const FORM_TYPE: Record<FormType, { label: string; description: string }> = {
  number: { label: "Liczba", description: "Maksymalne stężenie w % w/w, do 3 miejsc po przecinku." },
  text: { label: "Warunek opisowy", description: "Np. „wg IFRA”; zatwierdzający musi go potwierdzić." },
  not_restricted: { label: "Bez ograniczeń", description: "Sprawdzone: składnik nie ma maksymalnego stężenia." },
  missing: { label: "Brak danych", description: "Usuwa limit; składnik czeka na ocenę." },
};
