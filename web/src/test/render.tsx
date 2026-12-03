import { render } from "@testing-library/react";
import { App } from "@/app/App";

/**
 * Renders the whole application (shell, router, providers) at `path`, with the mock API;
 * `as` signs a sample person in first (a user id of src/mocks/data/users.ts).
 */
export function renderApp(path: string, options: { as?: string } = {}) {
  if (options.as) window.sessionStorage.setItem("mock-session", options.as);
  return render(<App initialPath={path} />);
}
