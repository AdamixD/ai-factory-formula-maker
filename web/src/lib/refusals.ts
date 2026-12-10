import { refusalOf } from "@/api/client";

// What the screens say when the API refuses a step (NFR-01): the API answers a stable code
// (contracts/openapi.yaml, section Invariants: the vector's error code, or the code an operation
// names), never a message; each screen words it here, with what it knows of the step. A code a
// screen does not expect reads as its fallback.

/** The words of the codes that read the same wherever they come. */
const COMMON: Record<string, string> = {
  "formula-name-blank": "Podaj nazwę receptury",
  "phase-limit-reached": "Receptura ma już fazy A–E.",
  "phase-last": "Receptura musi mieć co najmniej jedną fazę.",
  "phase-unknown": "Wybierz fazę receptury",
  "raw-material-unknown": "Wybierz surowiec z katalogu",
  "raw-material-inactive": "Surowiec jest nieaktywny, więc nie można go dodać do składu. Wybierz aktywny surowiec.",
  "qs-line-not-water": "Tylko woda (Aqua) może być q.s.",
  "qs-line-second": "Tylko jedna linia może być q.s. Najpierw odznacz q.s. w drugiej linii wody.",
  "line-share-missing": "Podaj udział, np. 2,5",
  "qs-line-share-given": "Linia q.s. nie ma wpisanego udziału",
  "share-format": "Udział to liczba z najwyżej 3 miejscami po przecinku, np. 2,5",
  "share-not-positive": "Udział musi być większy od 0",
  "share-above-hundred": "Udział może wynosić najwyżej 100 %",
  "variant-source-invalid": "Nowy wariant powstaje z wersji obowiązującej, a bez niej – z otwartego wariantu. Odśwież stronę.",
  "variant-letters-used": "Wersja ma już warianty A–Z.",
  "version-own": "To już Twój wariant.",
  "version-discarded": "Odrzuconego wariantu nie można skopiować.",
  "version-not-open": "O odstępstwo można prosić tylko dla szkicu lub przesłanej wersji.",
  "deviation-not-requested": "Brak prośby o odstępstwo do decyzji.",
  "decision-comment-missing": "Wpisz komentarz",
  "ingredient-unknown": "Wybierz składnik ze słownika INCI",
  "ingredient-name-taken": "Ten składnik jest już w słowniku",
  "inci-name-blank": "Podaj nazwę INCI",
  "raw-material-composition-locked": "Surowiec jest użyty w recepturach, więc jego składu nie można zmienić. Dodaj nowy surowiec.",
  "raw-material-in-use": "Surowiec jest użyty w recepturach, więc nie można go usunąć. Oznacz go jako nieaktywny.",
  "raw-material-text-blank": "To pole nie może być puste",
  "limit-source-blank": "Podaj źródło limitu, np. CosIng – zał. V",
  "limit-value-missing": "Podaj liczbę większą od 0 i nie większą niż 100, do 3 miejsc po przecinku, np. 0,800",
  "limit-condition-missing": "Wpisz treść warunku, np. wg IFRA",
  "verification-date-in-future": "Data weryfikacji nie może być z przyszłości",
};

/** A number a formula holds, a discarded one included (BR-12): the API says only that it is taken. */
export const numberTaken = (formulaNum: string) => `Numer ${formulaNum} jest już zajęty – numeru odrzuconej receptury też nie można użyć ponownie. Podaj inny numer.`;

/** A version changed under a stale page (US-05 spec FR-014). */
export const STALE = "Wersja zmieniła się – odśwież stronę.";

/** The words of one code: the step's own first, then the common ones. */
export const codeText = (code: string, own: Record<string, string> = {}): string | undefined => own[code] ?? COMMON[code];

/**
 * The words of the API's refusal (403, 409, 422) of a step: the step's own words for its code
 * first, then the common ones; `forbidden` words a 403 (a rule about who acted, BR-09). Undefined
 * for any other error, or a code without words.
 */
export function refusalText(error: unknown, own: Record<string, string> = {}, forbidden?: string): string | undefined {
  const refusal = refusalOf(error);
  if (!refusal) return undefined;
  if (refusal.status === 403) return forbidden;
  return refusal.code ? codeText(refusal.code, own) : undefined;
}

/** The API's invalid fields (422) by the name of the field in a form ("/lineSharePct" → "lineSharePct"), each with its words. */
export function fieldTexts(error: unknown, own: Record<string, string> = {}): Record<string, string> {
  const refusal = refusalOf(error);
  if (!refusal || refusal.status !== 422) return {};
  return Object.fromEntries(
    Object.entries(refusal.fields).flatMap(([pointer, code]) => {
      const text = codeText(code, own);
      return text ? [[pointer.replace(/^\//, "").split("/")[0] ?? "", text]] : [];
    }),
  );
}
