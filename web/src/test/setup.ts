import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterAll, afterEach, beforeAll } from "vitest";
import { resetCatalogue } from "@/mocks/handlers/catalogue";
import { resetFormulas } from "@/mocks/handlers/formulas";
import { resetSession } from "@/mocks/handlers/session";
import { server } from "@/mocks/node";

// jsdom has no media queries; the app shell asks whether the screen is narrow.
if (typeof window !== "undefined" && !window.matchMedia) {
  window.matchMedia = (query: string) =>
    ({
      matches: false,
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    }) as MediaQueryList;
}

beforeAll(() => server.listen({ onUnhandledFrame: "error" }));
afterEach(() => {
  cleanup();
  server.resetHandlers();
  resetSession();
  resetFormulas();
  resetCatalogue();
});
afterAll(() => server.close());
