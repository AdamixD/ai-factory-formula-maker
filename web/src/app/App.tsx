import { useState } from "react";
import { AppProviders } from "@/components/blocks/app-shell";
import { SessionProvider } from "@/lib/session";
import { AppRouter } from "./routes";
import { localeFor, SetLocale } from "./showcase";

// Composition only: the providers of the catalogue (colour mode, locale, motion, tooltips,
// toasts), the session and the router, once. Features never import from `app/`.
//
// The product speaks Polish (NFR-01); the catalogue showcase at /catalogue keeps the template's
// English shell (showcase.ts). The first locale comes from the first address, so the showcase
// renders in English from its first frame; routes.tsx updates it as the address changes.
export function App({ initialPath }: { initialPath?: string }) {
  const [locale, setLocale] = useState(() => localeFor(initialPath ?? window.location.pathname));
  return (
    <AppProviders locale={locale}>
      <SetLocale.Provider value={setLocale}>
        <SessionProvider>
          <AppRouter initialPath={initialPath} />
        </SessionProvider>
      </SetLocale.Provider>
    </AppProviders>
  );
}
