import { createContext } from "react";
import type { Locale } from "@/components/blocks/i18n";

// The catalogue showcase keeps the template's English shell (specs/006-walking-skeleton research
// R4); every other address is the product, in Polish (NFR-01). The locale follows the address.

export function isShowcase(path: string): boolean {
  return path === "/catalogue" || path.startsWith("/catalogue/");
}

export function localeFor(path: string): Locale {
  return isShowcase(path) ? "en" : "pl";
}

/** Sets the locale of the providers (App.tsx) when the address changes (routes.tsx). */
export const SetLocale = createContext<(locale: Locale) => void>(() => undefined);
