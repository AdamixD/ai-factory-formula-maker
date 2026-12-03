import { AppProviders } from "@/components/blocks/app-shell";
import type { Locale } from "@/components/blocks/i18n";
import { SessionProvider } from "@/lib/session";
import { AppRouter } from "./routes";

// Composition only: the providers of the catalogue (colour mode, locale, motion, tooltips,
// toasts), the session and the router, once. Features never import from `app/`.
//
// The product speaks Polish (NFR-01). Only the catalogue showcase at /catalogue keeps the
// template's English shell, because core's showcase baselines capture it
// (specs/006-walking-skeleton/research.md R4); it is opened by its address, never from the menu.
function localeFor(path: string): Locale {
  return path === "/catalogue" || path.startsWith("/catalogue/") ? "en" : "pl";
}

export function App({ initialPath }: { initialPath?: string }) {
  return (
    <AppProviders locale={localeFor(initialPath ?? window.location.pathname)}>
      <SessionProvider>
        <AppRouter initialPath={initialPath} />
      </SessionProvider>
    </AppProviders>
  );
}
